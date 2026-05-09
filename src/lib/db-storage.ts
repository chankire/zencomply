/**
 * Database-backed storage layer for ZenComplyAI.
 * Drop-in replacement for src/lib/storage.ts — same function signatures,
 * Prisma + PostgreSQL backend instead of encrypted localStorage.
 *
 * All functions are scoped to orgId — data never crosses tenant boundaries.
 */

import { prisma } from './db';
import { Prisma } from '@prisma/client';
import { ExtractedDocument, Carer, CorrectiveAction, DocumentType, HSETier, DEFAULT_CARER_CONDITIONS } from '@/types';
import { groupDocumentsByPerson, generateCorrectiveActions, calculateCarerCompliance, calculateCarerHSECompliance } from './compliance-rules';
import { getDemoCarerConditions } from './demo-data';

// ---------------------------------------------------------------------------
// Helpers — map between Prisma rows and app types
// ---------------------------------------------------------------------------

function calcStatus(expiryDate: string | null): 'compliant' | 'expiring_soon' | 'expired' | 'missing' {
  if (!expiryDate) return 'compliant';
  const expiry = new Date(expiryDate);
  const now = new Date();
  const daysLeft = Math.floor((expiry.getTime() - now.getTime()) / 86_400_000);
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 60) return 'expiring_soon';
  return 'compliant';
}

function calcDaysUntilExpiry(expiryDate: string | null): number | null {
  if (!expiryDate) return null;
  const expiry = new Date(expiryDate);
  return Math.floor((expiry.getTime() - Date.now()) / 86_400_000);
}

function dbDocToExtracted(row: {
  id: string;
  fileName: string;
  fileType: string;
  uploadedAt: Date;
  documentType: string;
  documentTypeDisplay: string;
  personName: string;
  carerNameHint: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  certificateNumber: string | null;
  courseName: string | null;
  issuingOrganization: string | null;
  additionalNotes: string | null;
  confidence: number;
  fraudRiskLevel: string;
  fraudRiskFlags: string[];
  rawExtraction: unknown;
}): ExtractedDocument {
  return {
    id: row.id,
    fileName: row.fileName,
    fileType: row.fileType as ExtractedDocument['fileType'],
    uploadedAt: row.uploadedAt.toISOString(),
    documentType: row.documentType as DocumentType,
    documentTypeDisplay: row.documentTypeDisplay,
    personName: row.personName,
    carerNameHint: row.carerNameHint ?? undefined,
    issueDate: row.issueDate,
    expiryDate: row.expiryDate,
    certificateNumber: row.certificateNumber,
    courseName: row.courseName,
    issuingOrganization: row.issuingOrganization,
    additionalNotes: row.additionalNotes,
    status: calcStatus(row.expiryDate),
    daysUntilExpiry: calcDaysUntilExpiry(row.expiryDate),
    confidence: row.confidence,
    fraudRiskLevel: row.fraudRiskLevel as 'none' | 'high',
    fraudRiskFlags: row.fraudRiskFlags,
    rawExtraction: (row.rawExtraction ?? {}) as Record<string, unknown>,
  };
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export async function getDocumentsFromDb(orgId: string): Promise<ExtractedDocument[]> {
  const rows = await prisma.document.findMany({
    where: { orgId },
    orderBy: { uploadedAt: 'desc' },
  });
  return rows.map(dbDocToExtracted);
}

export async function addDocumentsToDb(orgId: string, documents: ExtractedDocument[], uploadedBy?: string): Promise<void> {
  // Resolve learned merges: if AI extracted a known variant, apply the canonical name
  const merges = await prisma.learnedMerge.findMany({ where: { orgId } });
  const variantMap = new Map<string, string>();
  for (const m of merges) {
    for (const v of m.variants) {
      variantMap.set(v.toLowerCase(), m.canonical);
    }
  }

  for (const doc of documents) {
    // Determine which carer this belongs to
    const groupName = doc.carerNameHint ?? doc.personName;
    const canonical = variantMap.get(groupName.toLowerCase()) ?? groupName;

    // Find or create the Carer row
    let carer = await prisma.carer.findFirst({
      where: { orgId, canonicalName: { equals: canonical, mode: 'insensitive' } },
    });

    if (!carer) {
      carer = await prisma.carer.create({
        data: { orgId, canonicalName: canonical },
      });
    }

    // Upsert the Document row (idempotent on re-upload)
    await prisma.document.upsert({
      where: { id: doc.id },
      create: {
        id: doc.id,
        carerId: carer.id,
        orgId,
        fileName: doc.fileName,
        fileType: doc.fileType,
        uploadedAt: new Date(doc.uploadedAt),
        uploadedBy: uploadedBy ?? null,
        documentType: doc.documentType,
        documentTypeDisplay: doc.documentTypeDisplay,
        personName: doc.personName,
        carerNameHint: doc.carerNameHint ?? null,
        issueDate: doc.issueDate,
        expiryDate: doc.expiryDate,
        certificateNumber: doc.certificateNumber,
        courseName: doc.courseName,
        issuingOrganization: doc.issuingOrganization,
        additionalNotes: doc.additionalNotes,
        confidence: doc.confidence,
        fraudRiskLevel: doc.fraudRiskLevel ?? 'none',
        fraudRiskFlags: doc.fraudRiskFlags ?? [],
        rawExtraction: (doc.rawExtraction ?? {}) as Prisma.InputJsonValue,
      },
      update: {
        carerId: carer.id,
        documentType: doc.documentType,
        documentTypeDisplay: doc.documentTypeDisplay,
        personName: doc.personName,
        carerNameHint: doc.carerNameHint ?? null,
        issueDate: doc.issueDate,
        expiryDate: doc.expiryDate,
        certificateNumber: doc.certificateNumber,
        courseName: doc.courseName,
        issuingOrganization: doc.issuingOrganization,
        additionalNotes: doc.additionalNotes,
        confidence: doc.confidence,
        fraudRiskLevel: doc.fraudRiskLevel ?? 'none',
        fraudRiskFlags: doc.fraudRiskFlags ?? [],
        rawExtraction: (doc.rawExtraction ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  // Regenerate scores for affected carers
  await recomputeCarerScores(orgId);
}

// ---------------------------------------------------------------------------
// Carers
// ---------------------------------------------------------------------------

export async function getCarersFromDb(orgId: string): Promise<Carer[]> {
  const dbCarers = await prisma.carer.findMany({
    where: { orgId },
    include: { documents: true },
  });

  const conditionsMap = getDemoCarerConditions();

  const carers: Carer[] = dbCarers.map(c => {
    const docs = c.documents.map(dbDocToExtracted);
    const normalizedKey = c.canonicalName.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const conditions = conditionsMap.get(normalizedKey) ?? { ...DEFAULT_CARER_CONDITIONS };

    // Compute full compliance — same logic as localStorage version
    const compliance = calculateCarerCompliance(docs);
    const hse = calculateCarerHSECompliance(docs, conditions);

    const carer: Carer = {
      id: c.id,
      name: c.canonicalName,
      normalizedName: c.canonicalName.toLowerCase().replace(/[^a-z\s]/g, '').trim(),
      documents: docs,
      overallStatus: compliance.overallStatus,
      compliantCount: compliance.compliantCount,
      expiringCount: compliance.expiringCount,
      expiredCount: compliance.expiredCount,
      missingCount: compliance.requiredDocuments.filter(r => !r.present).length,
      requiredDocuments: compliance.requiredDocuments,
      conditions,
      sectionScores: hse.sectionScores,
      hsePercentage: hse.hsePercentage,
      hseTier: hse.hseTier,
    };
    return carer;
  });

  // Sort worst-first (same as localStorage version)
  const tierOrder: Record<HSETier, number> = { black: 0, purple: 1, orange: 2, yellow: 3, green: 4 };
  return carers.sort((a, b) => tierOrder[a.hseTier] - tierOrder[b.hseTier]);
}

export async function deleteCarerFromDb(orgId: string, carerId: string): Promise<void> {
  // Cascade deletes documents and corrective actions via FK
  await prisma.carer.deleteMany({ where: { id: carerId, orgId } });
}

// ---------------------------------------------------------------------------
// Corrective Actions
// ---------------------------------------------------------------------------

export async function getCorrectiveActionsFromDb(orgId: string): Promise<CorrectiveAction[]> {
  const rows = await prisma.correctiveAction.findMany({
    where: { orgId },
    orderBy: { createdAt: 'desc' },
  });

  return rows.map(r => ({
    id: r.id,
    carerId: r.carerId,
    carerName: r.carerName,
    sectionNumber: r.sectionNumber as CorrectiveAction['sectionNumber'],
    sectionName: r.sectionName,
    questionRef: r.questionRef,
    gap: r.gap,
    status: r.status as CorrectiveAction['status'],
    priority: r.priority as CorrectiveAction['priority'],
    assignedTo: r.assignedTo,
    deadline: r.deadline,
    notes: r.notes,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    resolvedAt: r.resolvedAt ?? null,
  }));
}

export async function updateCorrectiveActionInDb(
  orgId: string,
  actionId: string,
  updates: Partial<Pick<CorrectiveAction, 'status' | 'notes' | 'assignedTo' | 'deadline' | 'resolvedAt'>>
): Promise<void> {
  await prisma.correctiveAction.updateMany({
    where: { id: actionId, orgId },
    data: {
      ...updates,
      updatedAt: new Date(),
    },
  });
}

// ---------------------------------------------------------------------------
// Merge carers
// ---------------------------------------------------------------------------

export async function mergeCarersInDb(orgId: string, canonicalName: string, carerIds: string[]): Promise<void> {
  // Find or create the canonical carer row
  let canonical = await prisma.carer.findFirst({
    where: { orgId, canonicalName: { equals: canonicalName, mode: 'insensitive' } },
  });

  if (!canonical) {
    canonical = await prisma.carer.create({
      data: { orgId, canonicalName },
    });
  }

  // Get all variant names before merging (for learned merges)
  const mergingCarers = await prisma.carer.findMany({
    where: { id: { in: carerIds }, orgId },
    include: { documents: { select: { personName: true, carerNameHint: true } } },
  });

  const variantNames = new Set<string>();
  for (const c of mergingCarers) {
    if (c.id !== canonical.id) variantNames.add(c.canonicalName);
    for (const d of c.documents) {
      if (d.personName) variantNames.add(d.personName);
      if (d.carerNameHint) variantNames.add(d.carerNameHint);
    }
  }

  // Re-assign all documents to canonical carer
  const mergingIds = carerIds.filter(id => id !== canonical!.id);
  await prisma.document.updateMany({
    where: { carerId: { in: mergingIds }, orgId },
    data: { carerId: canonical.id, carerNameHint: canonicalName },
  });

  // Re-assign corrective actions
  await prisma.correctiveAction.updateMany({
    where: { carerId: { in: mergingIds }, orgId },
    data: { carerId: canonical.id, carerName: canonicalName },
  });

  // Delete merged carer shells
  await prisma.carer.deleteMany({ where: { id: { in: mergingIds }, orgId } });

  // Store learned merge
  if (variantNames.size > 0) {
    const variants = Array.from(variantNames).filter(v => v.toLowerCase() !== canonicalName.toLowerCase());
    if (variants.length > 0) {
      await prisma.learnedMerge.upsert({
        where: { orgId_canonical: { orgId, canonical: canonicalName } },
        create: { orgId, canonical: canonicalName, variants },
        update: { variants, confirmedAt: new Date() },
      });
    }
  }

  await recomputeCarerScores(orgId);
}

// ---------------------------------------------------------------------------
// Staff list
// ---------------------------------------------------------------------------

export async function getStaffListFromDb(orgId: string): Promise<Array<{ id: string; name: string }>> {
  return prisma.staffMember.findMany({
    where: { orgId },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}

export async function upsertStaffListInDb(
  orgId: string,
  members: Array<{ id: string; name: string }>
): Promise<void> {
  await prisma.$transaction(
    members.map(m =>
      prisma.staffMember.upsert({
        where: { id: m.id },
        create: { id: m.id, name: m.name, orgId },
        update: { name: m.name },
      })
    )
  );
}

// ---------------------------------------------------------------------------
// Clear all data (for testing / demo reset)
// ---------------------------------------------------------------------------

export async function clearOrgData(orgId: string): Promise<void> {
  await prisma.correctiveAction.deleteMany({ where: { orgId } });
  await prisma.document.deleteMany({ where: { orgId } });
  await prisma.carer.deleteMany({ where: { orgId } });
  await prisma.learnedMerge.deleteMany({ where: { orgId } });
}

// ---------------------------------------------------------------------------
// Internal: recompute HSE scores for all carers in an org
// ---------------------------------------------------------------------------

async function recomputeCarerScores(orgId: string): Promise<void> {
  const dbCarers = await prisma.carer.findMany({
    where: { orgId },
    include: { documents: true },
  });

  const conditionsMap = getDemoCarerConditions();

  for (const c of dbCarers) {
    const docs = c.documents.map(dbDocToExtracted);
    const normalizedKey = c.canonicalName.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const conditions = conditionsMap.get(normalizedKey) ?? { ...DEFAULT_CARER_CONDITIONS };
    const hseResult = calculateCarerHSECompliance(docs, conditions);
    const hsePercentage = hseResult.hsePercentage;
    const hseTier = hseResult.hseTier;

    // Recompute corrective actions — build a temporary Carer object to pass in
    const tempCarer: Carer = {
      id: c.id,
      name: c.canonicalName,
      normalizedName: normalizedKey,
      documents: docs,
      overallStatus: calculateCarerCompliance(docs).overallStatus,
      compliantCount: calculateCarerCompliance(docs).compliantCount,
      expiringCount: calculateCarerCompliance(docs).expiringCount,
      expiredCount: calculateCarerCompliance(docs).expiredCount,
      missingCount: calculateCarerCompliance(docs).requiredDocuments.filter(r => !r.present).length,
      requiredDocuments: calculateCarerCompliance(docs).requiredDocuments,
      conditions,
      sectionScores: calculateCarerHSECompliance(docs, conditions).sectionScores,
      hsePercentage: calculateCarerHSECompliance(docs, conditions).hsePercentage,
      hseTier: calculateCarerHSECompliance(docs, conditions).hseTier,
    };
    const carerActions = generateCorrectiveActions(tempCarer);

    // Delete old actions and insert fresh ones
    await prisma.correctiveAction.deleteMany({ where: { carerId: c.id, orgId } });
    if (carerActions.length > 0) {
      await prisma.correctiveAction.createMany({
        data: carerActions.map(a => ({
          id: a.id,
          orgId,
          carerId: c.id,
          carerName: c.canonicalName,
          sectionNumber: a.sectionNumber,
          sectionName: a.sectionName,
          questionRef: a.questionRef,
          gap: a.gap,
          status: a.status,
          priority: a.priority,
          assignedTo: a.assignedTo,
          deadline: a.deadline,
          notes: a.notes,
          resolvedAt: a.resolvedAt ?? null,
        })),
        skipDuplicates: true,
      });
    }

    await prisma.carer.update({
      where: { id: c.id },
      data: { hsePercentage, hseTier },
    });
  }
}
