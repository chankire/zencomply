/**
 * Data Retention Policy
 *
 * Irish employment law recommends retaining staff records for 7 years after
 * employment ends. This module implements retention policy enforcement.
 *
 * GDPR Article 5(1)(e): Storage limitation principle
 * "kept in a form which permits identification of data subjects for no longer
 * than is necessary for the purposes for which the personal data are processed"
 */

import { ExtractedDocument, Carer } from '@/types';
import { getStorageData, saveStorageData } from './storage';
import { logAuditEvent } from './audit-log';
import { differenceInDays, parseISO, addYears } from 'date-fns';

// Irish employment law recommendation: 7 years
export const RETENTION_PERIOD_YEARS = 7;
export const RETENTION_PERIOD_DAYS = RETENTION_PERIOD_YEARS * 365;

/**
 * Document retention metadata
 */
interface RetentionMetadata {
  documentId: string;
  uploadedAt: string;
  retentionUntil: string;
  daysRemaining: number;
  shouldRetain: boolean;
  reason?: string;
}

/**
 * Retention policy report
 */
export interface RetentionReport {
  totalDocuments: number;
  documentsToRetain: number;
  documentsToDelete: number;
  retentionMetadata: RetentionMetadata[];
  policyAppliedAt: string;
}

/**
 * Calculate retention status for a document
 */
export function calculateRetentionStatus(
  uploadedAt: string,
  retentionYears: number = RETENTION_PERIOD_YEARS
): RetentionMetadata {
  const uploadDate = parseISO(uploadedAt);
  const retentionUntil = addYears(uploadDate, retentionYears);
  const today = new Date();
  const daysRemaining = differenceInDays(retentionUntil, today);
  const shouldRetain = daysRemaining > 0;

  return {
    documentId: '', // Will be set by caller
    uploadedAt,
    retentionUntil: retentionUntil.toISOString(),
    daysRemaining,
    shouldRetain,
    reason: shouldRetain
      ? `Retention period (${retentionYears} years) not yet expired`
      : `Retention period expired ${Math.abs(daysRemaining)} days ago`,
  };
}

/**
 * Check if a document should be retained
 */
export function shouldRetainDocument(
  document: ExtractedDocument,
  retentionYears: number = RETENTION_PERIOD_YEARS
): boolean {
  const status = calculateRetentionStatus(document.uploadedAt, retentionYears);
  return status.shouldRetain;
}

/**
 * Generate retention policy report
 */
export async function generateRetentionReport(): Promise<RetentionReport> {
  const data = await getStorageData();

  const retentionMetadata: RetentionMetadata[] = data.documents.map(doc => {
    const status = calculateRetentionStatus(doc.uploadedAt);
    return {
      ...status,
      documentId: doc.id,
    };
  });

  const documentsToRetain = retentionMetadata.filter(m => m.shouldRetain).length;
  const documentsToDelete = retentionMetadata.filter(m => !m.shouldRetain).length;

  return {
    totalDocuments: data.documents.length,
    documentsToRetain,
    documentsToDelete,
    retentionMetadata,
    policyAppliedAt: new Date().toISOString(),
  };
}

/**
 * Apply retention policy and delete expired documents
 *
 * WARNING: This permanently deletes documents past their retention period.
 * Ensure you have appropriate backups before calling this function.
 */
export async function applyRetentionPolicy(options?: {
  dryRun?: boolean;
  retentionYears?: number;
}): Promise<{
  documentsDeleted: number;
  deletedDocumentIds: string[];
  report: RetentionReport;
}> {
  const dryRun = options?.dryRun ?? false;
  const retentionYears = options?.retentionYears ?? RETENTION_PERIOD_YEARS;

  const data = await getStorageData();
  const report = await generateRetentionReport();

  const documentsToDelete = data.documents.filter(
    doc => !shouldRetainDocument(doc, retentionYears)
  );

  const deletedDocumentIds = documentsToDelete.map(doc => doc.id);
  const deletedPersonNames = new Set(documentsToDelete.map(doc => doc.personName));

  if (!dryRun && documentsToDelete.length > 0) {
    // Filter out expired documents
    const retainedDocuments = data.documents.filter(
      doc => shouldRetainDocument(doc, retentionYears)
    );

    // Recalculate carers based on retained documents
    const { groupDocumentsByPerson } = await import('./compliance-rules');
    const carers = groupDocumentsByPerson(retainedDocuments);

    // Save updated data
    await saveStorageData({
      ...data,
      documents: retainedDocuments,
      carers,
      lastUpdated: new Date().toISOString(),
    });

    // Log retention policy application
    await logAuditEvent(
      'RETENTION_POLICY_APPLIED',
      `Data retention policy applied: ${documentsToDelete.length} documents deleted (${retentionYears}-year policy)`,
      {
        details: {
          documentsDeleted: documentsToDelete.length,
          retentionYears,
          affectedPersons: Array.from(deletedPersonNames),
        },
      }
    );
  }

  return {
    documentsDeleted: documentsToDelete.length,
    deletedDocumentIds,
    report,
  };
}

/**
 * Get documents expiring soon (within specified days)
 */
export async function getDocumentsExpiringSoon(
  withinDays: number = 90
): Promise<ExtractedDocument[]> {
  const data = await getStorageData();

  return data.documents.filter(doc => {
    const status = calculateRetentionStatus(doc.uploadedAt);
    return status.shouldRetain && status.daysRemaining <= withinDays && status.daysRemaining > 0;
  });
}

/**
 * Export retention report as CSV
 */
export async function exportRetentionReportCSV(): Promise<string> {
  const report = await generateRetentionReport();

  const headers = [
    'Document ID',
    'Uploaded At',
    'Retention Until',
    'Days Remaining',
    'Should Retain',
    'Reason',
  ];

  const rows = report.retentionMetadata.map(meta => [
    meta.documentId,
    meta.uploadedAt,
    meta.retentionUntil,
    meta.daysRemaining.toString(),
    meta.shouldRetain ? 'Yes' : 'No',
    meta.reason || '',
  ]);

  const csv = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');

  return csv;
}

/**
 * Get retention policy information
 */
export function getRetentionPolicyInfo(): {
  retentionYears: number;
  retentionDays: number;
  legalBasis: string;
  description: string;
} {
  return {
    retentionYears: RETENTION_PERIOD_YEARS,
    retentionDays: RETENTION_PERIOD_DAYS,
    legalBasis: 'Irish employment law recommendation',
    description: `Documents are retained for ${RETENTION_PERIOD_YEARS} years from upload date, after which they are automatically deleted to comply with GDPR storage limitation principle (Article 5(1)(e)).`,
  };
}

/**
 * Extend retention period for specific document
 */
export async function extendRetentionPeriod(
  documentId: string,
  additionalYears: number,
  reason: string
): Promise<void> {
  // This would require storing per-document retention metadata
  // For now, log the extension request
  await logAuditEvent(
    'DATA_RECTIFICATION',
    `Retention period extension requested for document ${documentId}`,
    {
      details: {
        documentId,
        additionalYears,
        reason,
      },
    }
  );

  // In a production system, you would store this metadata with the document
  console.warn('⚠️ Retention period extension logged but not yet implemented in storage');
}
