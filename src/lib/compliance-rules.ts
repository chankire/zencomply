import {
  ComplianceRule, ComplianceStatus, DocumentType, ExtractedDocument,
  Carer, RequiredDocument, ComplianceMetrics, ActionItem,
  HSESectionScore, HSEQuestionResult, HSETier, CarerConditions,
  CorrectiveAction, HSEAuditSection, DEFAULT_CARER_CONDITIONS,
} from '@/types';
import { HSE_SECTIONS } from './hse-sections';
import { differenceInDays, parseISO, isValid } from 'date-fns';

// ============================================================================
// Legacy HIQA rules (kept for backward compat with document status calc)
// ============================================================================

export const COMPLIANCE_RULES: ComplianceRule[] = [
  { documentType: 'garda_vetting', displayName: 'Garda Vetting Disclosure', required: true, validityPeriodMonths: 36, warningThresholdDays: 60, hiqaReference: 'National Vetting Bureau Acts 2012-2016' },
  { documentType: 'manual_handling', displayName: 'Manual Handling Certificate', required: true, validityPeriodMonths: 36, warningThresholdDays: 30 },
  { documentType: 'fire_safety', displayName: 'Fire Safety Training', required: true, validityPeriodMonths: 24, warningThresholdDays: 30 },
  { documentType: 'safeguarding', displayName: 'Safeguarding Vulnerable Adults', required: true, validityPeriodMonths: 36, warningThresholdDays: 30 },
  { documentType: 'first_aid', displayName: 'First Aid / CPR Certificate', required: true, validityPeriodMonths: 24, warningThresholdDays: 30 },
  { documentType: 'medication_management', displayName: 'Safe Administration of Medication', required: true, validityPeriodMonths: 36, warningThresholdDays: 30 },
  { documentType: 'infection_control', displayName: 'Infection Prevention & Control', required: true, validityPeriodMonths: 24, warningThresholdDays: 30 },
  { documentType: 'insurance', displayName: 'Professional Indemnity Insurance', required: false, validityPeriodMonths: 12, warningThresholdDays: 30 },
  { documentType: 'professional_registration', displayName: 'Professional Registration (NMBI/CORU)', required: false, validityPeriodMonths: 12, warningThresholdDays: 30 },
  { documentType: 'training_certificate', displayName: 'Training Certificate', required: false, validityPeriodMonths: 36, warningThresholdDays: 30 },
  { documentType: 'children_first', displayName: 'Children First Training', required: false, validityPeriodMonths: 36, warningThresholdDays: 30 },
  { documentType: 'driving_licence', displayName: 'Driving Licence', required: false, validityPeriodMonths: null, warningThresholdDays: 60 },
  { documentType: 'car_insurance', displayName: 'Car Insurance', required: false, validityPeriodMonths: 12, warningThresholdDays: 30 },
  { documentType: 'car_tax', displayName: 'Motor Tax', required: false, validityPeriodMonths: 12, warningThresholdDays: 30 },
  { documentType: 'other', displayName: 'Other Document', required: false, validityPeriodMonths: null, warningThresholdDays: 30 },
];

export const DEFAULT_WARNING_DAYS = 30;

// ============================================================================
// Document Status Calculation
// ============================================================================

export function calculateDocumentStatus(
  expiryDate: string | null,
  warningThresholdDays: number = DEFAULT_WARNING_DAYS
): { status: ComplianceStatus; daysUntilExpiry: number | null } {
  if (!expiryDate) {
    return { status: 'compliant', daysUntilExpiry: null };
  }

  const expiry = parseISO(expiryDate);
  if (!isValid(expiry)) {
    return { status: 'compliant', daysUntilExpiry: null };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysUntilExpiry = differenceInDays(expiry, today);

  if (daysUntilExpiry < 0) return { status: 'expired', daysUntilExpiry };
  if (daysUntilExpiry <= warningThresholdDays) return { status: 'expiring_soon', daysUntilExpiry };
  return { status: 'compliant', daysUntilExpiry };
}

export function getComplianceRule(documentType: DocumentType): ComplianceRule {
  return COMPLIANCE_RULES.find(r => r.documentType === documentType) || COMPLIANCE_RULES[COMPLIANCE_RULES.length - 1];
}

export function getRequiredDocuments(): ComplianceRule[] {
  return COMPLIANCE_RULES.filter(r => r.required);
}

// ============================================================================
// HSE Section Exclusions
// Section 6  (Insurance & Indemnity)    — org-level, not per-carer
// Section 8  (Supervision & Performance) — tracked in OneTouch
// Section 10 (Ongoing Compliance & CPD) — all questions removed per client feedback
// ============================================================================

export const EXCLUDED_HSE_SECTION_NUMBERS: readonly number[] = [6, 8, 10];

// ============================================================================
// HSE Question Exclusions (individual questions removed per client feedback)
// 4.2 — Professional registration (NMBI/CORU) — not applicable for home carers
// 4.3 — Individual training plan — duplicated by other scoring
// 5.4 — Safe Administration of Medication — tracked separately
// 5.5 — Fire Safety training — tracked separately
// 5.6 — First Aid / CPR training — tracked separately
// ============================================================================

export const EXCLUDED_HSE_QUESTION_REFS: readonly string[] = [
  '4.2', // Professional registration (NMBI/CORU)
  '4.3', // Individual training plan on file (duplicated)
  '5.4', // Safe Administration of Medication
  '5.5', // Fire Safety training
  '5.6', // First Aid / CPR training
];

// ============================================================================
// HSE Tier Calculation
// ============================================================================

export function calculateHSETier(percentage: number): HSETier {
  if (percentage === 100) return 'green';
  if (percentage >= 85) return 'yellow';
  if (percentage >= 50) return 'orange';
  if (percentage > 0) return 'purple';
  return 'black';
}

export function getHSETierLabel(tier: HSETier): string {
  const labels: Record<HSETier, string> = {
    green: 'Fully Compliant',
    yellow: 'Substantially Compliant',
    orange: 'Partially Compliant',
    purple: 'Non-Compliant',
    black: 'Critically Non-Compliant',
  };
  return labels[tier];
}

export function getHSETierColor(tier: HSETier): string {
  const colors: Record<HSETier, string> = {
    green: '#22c55e',
    yellow: '#eab308',
    orange: '#f97316',
    purple: '#dc2626', // visually red — green→yellow→orange→red→black traffic-light scale
    black: '#1e293b',
  };
  return colors[tier];
}

export function getHSETierBgClass(tier: HSETier): string {
  const classes: Record<HSETier, string> = {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    orange: 'bg-orange-500',
    purple: 'bg-red-500',
    black: 'bg-slate-900',
  };
  return classes[tier];
}

export function getHSETierTextClass(tier: HSETier): string {
  const classes: Record<HSETier, string> = {
    green: 'text-green-700',
    yellow: 'text-yellow-700',
    orange: 'text-orange-700',
    purple: 'text-red-700',
    black: 'text-slate-900',
  };
  return classes[tier];
}

export function getHSETierBorderClass(tier: HSETier): string {
  const classes: Record<HSETier, string> = {
    green: 'border-green-300',
    yellow: 'border-yellow-300',
    orange: 'border-orange-300',
    purple: 'border-red-300',
    black: 'border-slate-700',
  };
  return classes[tier];
}

export function getHSETierBadgeClass(tier: HSETier): string {
  const classes: Record<HSETier, string> = {
    green: 'bg-green-100 text-green-800 border-green-300',
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    orange: 'bg-orange-100 text-orange-800 border-orange-300',
    purple: 'bg-red-100 text-red-800 border-red-300',
    black: 'bg-slate-800 text-white border-slate-700',
  };
  return classes[tier];
}

// ============================================================================
// HSE Section Scoring
// ============================================================================

/**
 * Evaluate a single HSE question against available documents
 */
function evaluateQuestion(
  question: typeof HSE_SECTIONS[number]['questions'][number],
  documents: ExtractedDocument[],
  conditions: CarerConditions
): HSEQuestionResult {
  // Check if question is conditional and condition is not met → N/A
  if (question.conditionalOn && !conditions[question.conditionalOn]) {
    return {
      questionRef: question.ref,
      questionText: question.text,
      compliant: false,
      notApplicable: true,
      linkedDocuments: [],
      gap: null,
    };
  }

  // Find matching documents
  const matchingDocs = documents.filter(doc =>
    question.requiredDocTypes.includes(doc.documentType)
  );

  let compliant = false;

  if (question.orLogic) {
    // OR logic: any one matching document suffices
    compliant = matchingDocs.some(doc => doc.status === 'compliant' || doc.status === 'expiring_soon');
  } else {
    // AND logic (but for single doc type, just need one present and valid)
    if (matchingDocs.length > 0) {
      // Check the best status among matching docs
      compliant = matchingDocs.some(doc => doc.status === 'compliant' || doc.status === 'expiring_soon');
    }
  }

  // Check expiry if specified
  if (compliant && question.expiryMonths) {
    const validDoc = matchingDocs.find(doc => doc.status === 'compliant' || doc.status === 'expiring_soon');
    if (validDoc && validDoc.status === 'expired') {
      compliant = false;
    }
  }

  const gap = compliant ? null : generateGapDescription(question, matchingDocs);

  return {
    questionRef: question.ref,
    questionText: question.text,
    compliant,
    notApplicable: false,
    linkedDocuments: matchingDocs,
    gap,
  };
}

function generateGapDescription(
  question: typeof HSE_SECTIONS[number]['questions'][number],
  matchingDocs: ExtractedDocument[]
): string {
  if (matchingDocs.length === 0) {
    return `No document on file for: ${question.text}`;
  }
  const expired = matchingDocs.filter(d => d.status === 'expired');
  if (expired.length > 0) {
    return `Document expired: ${expired[0].documentTypeDisplay} (expired ${expired[0].expiryDate})`;
  }
  return `Document does not meet requirement: ${question.text}`;
}

/**
 * Calculate score for a single HSE section
 */
export function calculateHSESectionScore(
  section: typeof HSE_SECTIONS[number],
  documents: ExtractedDocument[],
  conditions: CarerConditions
): HSESectionScore {
  // Filter out individually excluded questions before scoring
  const activeQuestions = section.questions.filter(
    q => !EXCLUDED_HSE_QUESTION_REFS.includes(q.ref)
  );

  const questionResults = activeQuestions.map(q => evaluateQuestion(q, documents, conditions));

  const applicableQuestions = questionResults.filter(r => !r.notApplicable);
  const compliantQuestions = applicableQuestions.filter(r => r.compliant).length;
  const notApplicableQuestions = questionResults.filter(r => r.notApplicable).length;
  const totalApplicable = applicableQuestions.length;

  const percentage = totalApplicable > 0
    ? Math.round((compliantQuestions / totalApplicable) * 100)
    : 100; // All N/A = fully compliant

  return {
    sectionNumber: section.sectionNumber,
    sectionName: section.sectionName,
    totalQuestions: activeQuestions.length,
    compliantQuestions,
    notApplicableQuestions,
    percentage,
    tier: calculateHSETier(percentage),
    questionResults,
  };
}

/**
 * Calculate full HSE compliance for a carer across all 10 sections
 */
export function calculateCarerHSECompliance(
  documents: ExtractedDocument[],
  conditions: CarerConditions
): {
  sectionScores: HSESectionScore[];
  hsePercentage: number;
  hseTier: HSETier;
} {
  const sectionScores = HSE_SECTIONS.map(section =>
    calculateHSESectionScore(section, documents, conditions)
  );

  // Overall percentage: weighted average across scored sections only
  // Sections 6 and 8 are excluded (org-level / tracked elsewhere)
  let totalApplicable = 0;
  let totalCompliant = 0;

  sectionScores.forEach(score => {
    if (EXCLUDED_HSE_SECTION_NUMBERS.includes(score.sectionNumber)) return;
    const applicable = score.totalQuestions - score.notApplicableQuestions;
    totalApplicable += applicable;
    totalCompliant += score.compliantQuestions;
  });

  const hsePercentage = totalApplicable > 0
    ? Math.round((totalCompliant / totalApplicable) * 100)
    : 0;

  return {
    sectionScores,
    hsePercentage,
    hseTier: calculateHSETier(hsePercentage),
  };
}

// ============================================================================
// Corrective Action Generation
// ============================================================================

export function generateCorrectiveActions(carer: Carer): CorrectiveAction[] {
  const actions: CorrectiveAction[] = [];
  const now = new Date().toISOString();

  carer.sectionScores.forEach(section => {
    // Skip excluded sections — they are not scored and generate no corrective actions
    if (EXCLUDED_HSE_SECTION_NUMBERS.includes(section.sectionNumber)) return;

    section.questionResults
      .filter(r => !r.compliant && !r.notApplicable && r.gap && !EXCLUDED_HSE_QUESTION_REFS.includes(r.questionRef))
      .forEach(result => {
        // Determine priority based on section and nature of gap
        let priority: CorrectiveAction['priority'] = 'medium';
        if (section.sectionNumber === 2) priority = 'critical'; // Garda vetting
        else if (section.sectionNumber === 5 && result.linkedDocuments.some(d => d.status === 'expired')) priority = 'high';
        else if (result.linkedDocuments.length === 0) priority = 'high';

        actions.push({
          id: `ca_${carer.id}_${result.questionRef}_${Date.now()}`,
          carerId: carer.id,
          carerName: carer.name,
          sectionNumber: section.sectionNumber as HSEAuditSection,
          sectionName: section.sectionName,
          questionRef: result.questionRef,
          gap: result.gap!,
          status: 'open',
          priority,
          assignedTo: null,
          deadline: null,
          createdAt: now,
          updatedAt: now,
          resolvedAt: null,
          notes: null,
        });
      });
  });

  return actions;
}

// ============================================================================
// Legacy Carer Compliance (backward compat + used alongside HSE)
// ============================================================================

export function calculateCarerCompliance(documents: ExtractedDocument[]): {
  overallStatus: ComplianceStatus;
  compliantCount: number;
  expiringCount: number;
  expiredCount: number;
  requiredDocuments: RequiredDocument[];
} {
  const requiredRules = getRequiredDocuments();

  let compliantCount = 0;
  let expiringCount = 0;
  let expiredCount = 0;

  const requiredDocuments: RequiredDocument[] = requiredRules.map(rule => {
    const matchingDoc = documents.find(d => d.documentType === rule.documentType);

    if (matchingDoc) {
      if (matchingDoc.status === 'compliant') compliantCount++;
      else if (matchingDoc.status === 'expiring_soon') expiringCount++;
      else if (matchingDoc.status === 'expired') expiredCount++;
    }

    return {
      type: rule.documentType,
      name: rule.displayName,
      present: !!matchingDoc,
      document: matchingDoc,
    };
  });

  let overallStatus: ComplianceStatus = 'compliant';
  const hasMissingRequired = requiredDocuments.some(r => !r.present);

  if (expiredCount > 0) overallStatus = 'expired';
  else if (hasMissingRequired) overallStatus = 'missing';
  else if (expiringCount > 0) overallStatus = 'expiring_soon';

  return { overallStatus, compliantCount, expiringCount, expiredCount, requiredDocuments };
}

// ============================================================================
// Group Documents by Person → Carer[]
// ============================================================================

export function groupDocumentsByPerson(
  documents: ExtractedDocument[],
  conditionsMap?: Map<string, CarerConditions>
): Carer[] {
  const carerMap = new Map<string, ExtractedDocument[]>();

  documents.forEach(doc => {
    // Prefer the canonical folder name as the grouping key so all documents from
    // "363 Jerry O Gorman 27-10-2022" land in the same carer profile regardless
    // of what Claude extracted from each individual document.
    const groupKey = doc.carerNameHint
      ? normalizeName(doc.carerNameHint)
      : normalizeName(doc.personName);
    const existing = carerMap.get(groupKey) || [];
    existing.push(doc);
    carerMap.set(groupKey, existing);
  });

  const carers: Carer[] = [];

  carerMap.forEach((docs, normalizedName) => {
    // Use the canonical folder name as the display name when available,
    // otherwise fall back to the AI-extracted name from the first document.
    const displayName =
      docs.find(d => d.carerNameHint)?.carerNameHint ||
      docs[0]?.personName ||
      normalizedName;
    const carerId = normalizedName.replace(/\s+/g, '-').toLowerCase();
    const conditions = conditionsMap?.get(normalizedName) || { ...DEFAULT_CARER_CONDITIONS };

    // Legacy compliance
    const compliance = calculateCarerCompliance(docs);

    // HSE compliance
    const hse = calculateCarerHSECompliance(docs, conditions);

    carers.push({
      id: carerId,
      name: displayName,
      normalizedName,
      documents: docs,
      ...compliance,
      missingCount: compliance.requiredDocuments.filter(r => !r.present).length,
      conditions,
      sectionScores: hse.sectionScores,
      hsePercentage: hse.hsePercentage,
      hseTier: hse.hseTier,
    });
  });

  // Sort by HSE tier (worst first)
  const tierOrder: Record<HSETier, number> = { black: 0, purple: 1, orange: 2, yellow: 3, green: 4 };
  return carers.sort((a, b) => tierOrder[a.hseTier] - tierOrder[b.hseTier]);
}

export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

// ============================================================================
// Metrics
// ============================================================================

export function calculateMetrics(carers: Carer[]): ComplianceMetrics {
  const totalCarers = carers.length;
  const totalDocuments = carers.reduce((sum, c) => sum + c.documents.length, 0);
  const compliantCarers = carers.filter(c => c.hseTier === 'green').length;
  const expiringCarers = carers.filter(c => c.hseTier === 'yellow').length;
  const nonCompliantCarers = carers.filter(c => c.hseTier === 'purple' || c.hseTier === 'black').length;
  const documentsNeedingAction = carers.reduce((sum, c) => sum + c.expiringCount + c.expiredCount, 0);

  const overallHSEPercentage = totalCarers > 0
    ? Math.round(carers.reduce((sum, c) => sum + c.hsePercentage, 0) / totalCarers)
    : 0;

  const sectionsFullyCompliant = totalCarers > 0
    ? carers.reduce((sum, c) => sum + c.sectionScores.filter(s => s.tier === 'green').length, 0)
    : 0;

  // Count open corrective actions from all carers
  const openCorrectiveActions = carers.reduce((sum, c) => {
    return sum + c.sectionScores.reduce((sSum, s) => {
      return sSum + s.questionResults.filter(q => !q.compliant && !q.notApplicable).length;
    }, 0);
  }, 0);

  return {
    totalCarers,
    totalDocuments,
    compliantCarers,
    expiringCarers,
    nonCompliantCarers,
    documentsNeedingAction,
    compliancePercentage: totalCarers > 0 ? Math.round((compliantCarers / totalCarers) * 100) : 0,
    overallHSEPercentage,
    overallHSETier: calculateHSETier(overallHSEPercentage),
    sectionsFullyCompliant,
    openCorrectiveActions,
  };
}

// ============================================================================
// Action Items (legacy format, still used by exports)
// ============================================================================

export function generateActionItems(carers: Carer[]): ActionItem[] {
  const items: ActionItem[] = [];

  carers.forEach(carer => {
    carer.documents.forEach(doc => {
      if (doc.status === 'expired') {
        items.push({
          priority: 'urgent',
          carerName: carer.name,
          documentType: doc.documentTypeDisplay,
          issue: `${doc.documentTypeDisplay} expired`,
          dueDate: doc.expiryDate,
          recommendedAction: `Immediately renew ${doc.documentTypeDisplay}. Carer may not be compliant for service delivery.`,
        });
      } else if (doc.status === 'expiring_soon') {
        items.push({
          priority: 'warning',
          carerName: carer.name,
          documentType: doc.documentTypeDisplay,
          issue: `${doc.documentTypeDisplay} expires in ${doc.daysUntilExpiry} days`,
          dueDate: doc.expiryDate,
          recommendedAction: `Schedule renewal of ${doc.documentTypeDisplay} before ${doc.expiryDate}.`,
        });
      }
    });

    // Missing required docs
    carer.requiredDocuments
      .filter(r => !r.present)
      .forEach(req => {
        items.push({
          priority: 'urgent',
          carerName: carer.name,
          documentType: req.name,
          issue: `${req.name} not on file`,
          dueDate: null,
          recommendedAction: `Upload ${req.name} for ${carer.name}. This is a required compliance document.`,
        });
      });
  });

  return items.sort((a, b) => {
    const priorityOrder = { urgent: 0, warning: 1, info: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

// ============================================================================
// Plain-English compliance summary for senior management
// ============================================================================

export function getComplianceSummary(carer: Carer): { headline: string; detail: string } {
  const tier = carer.hseTier;
  const pct = carer.hsePercentage;
  const gapSections = carer.sectionScores.filter(s => s.percentage < 100 && !s.questionResults.every(q => q.notApplicable));
  const topGaps = gapSections.slice(0, 3).map(s => s.sectionName);
  const expiredDocs = carer.documents.filter(d => d.status === 'expired');
  const missingCount = carer.sectionScores.reduce((n, s) => n + s.questionResults.filter(q => !q.compliant && !q.notApplicable).length, 0);

  if (tier === 'green') {
    return {
      headline: 'Fully Compliant — Audit Ready',
      detail: `All scored HSE audit sections are fully documented and current. ${carer.documents.length} documents on file. This carer would pass an HSE inspection today with no findings.`,
    };
  }
  if (tier === 'yellow') {
    return {
      headline: 'Substantially Compliant — Minor Gaps',
      detail: `${pct}% compliant across 10 sections. ${missingCount} item${missingCount !== 1 ? 's' : ''} outstanding — likely minor documents or near-expiry certs. Gaps in: ${topGaps.join(', ')}. Would likely receive a minor finding on inspection; easily remediated.`,
    };
  }
  if (tier === 'orange') {
    const expiredText = expiredDocs.length > 0 ? ` ${expiredDocs.length} document${expiredDocs.length !== 1 ? 's' : ''} already expired.` : '';
    return {
      headline: 'Partially Compliant — Action Required',
      detail: `${pct}% compliant. ${missingCount} items outstanding across ${gapSections.length} section${gapSections.length !== 1 ? 's' : ''}, including ${topGaps.join(', ')}.${expiredText} HSE inspection would result in a formal finding. Remediation needed before next audit.`,
    };
  }
  if (tier === 'purple') {
    return {
      headline: 'Non-Compliant — Significant Risk',
      detail: `${pct}% compliant. ${missingCount} items outstanding across ${gapSections.length} sections. Gaps in critical areas: ${topGaps.join(', ')}. An HSE inspection would result in multiple findings and potential conditions on service delivery. Immediate management attention required.`,
    };
  }
  // black
  return {
    headline: 'Critically Non-Compliant — Immediate Action',
    detail: `${pct}% compliant. Insufficient documentation across most HSE audit sections — only ${carer.documents.length} document${carer.documents.length !== 1 ? 's' : ''} on file. This carer should not be active on HSE-funded care packages until brought into compliance. This would result in a critical finding on any inspection.`,
  };
}
