import { ComplianceRule, ComplianceStatus, DocumentType, ExtractedDocument, Carer, RequiredDocument, ComplianceMetrics, ActionItem } from '@/types';
import { differenceInDays, parseISO, isValid } from 'date-fns';

// HIQA 2025-2026 Compliance Rules
// Reference: https://www.hiqa.ie/hiqa-news-updates/hiqa-welcomes-significant-change-nursing-home-regulations-which-take-effect-today
export const COMPLIANCE_RULES: ComplianceRule[] = [
  {
    documentType: 'garda_vetting',
    displayName: 'Garda Vetting Disclosure',
    required: true,
    validityPeriodMonths: 36, // 3 years re-vetting requirement
    warningThresholdDays: 60,
    hiqaReference: 'National Vetting Bureau Acts 2012-2016',
  },
  {
    documentType: 'manual_handling',
    displayName: 'Manual Handling Certificate',
    required: true,
    validityPeriodMonths: 36,
    warningThresholdDays: 30,
    hiqaReference: 'Safety, Health and Welfare at Work Act 2005',
  },
  {
    documentType: 'fire_safety',
    displayName: 'Fire Safety Training',
    required: true,
    validityPeriodMonths: 24, // Annual refresher recommended, 2-year max
    warningThresholdDays: 30,
    hiqaReference: 'Fire Services Act 1981',
  },
  {
    documentType: 'safeguarding',
    displayName: 'Safeguarding Vulnerable Adults',
    required: true,
    validityPeriodMonths: 36,
    warningThresholdDays: 30,
    hiqaReference: 'HIQA Draft National Standards for Home Support Services 2024',
  },
  {
    documentType: 'first_aid',
    displayName: 'First Aid / CPR Certificate',
    required: true,
    validityPeriodMonths: 24,
    warningThresholdDays: 30,
    hiqaReference: 'Safety, Health and Welfare at Work (General Application) Regulations 2007',
  },
  {
    documentType: 'medication_management',
    displayName: 'Safe Administration of Medication',
    required: true,
    validityPeriodMonths: 36,
    warningThresholdDays: 30,
    hiqaReference: 'HIQA Medication Management Standards',
  },
  {
    documentType: 'infection_control',
    displayName: 'Infection Prevention & Control',
    required: true,
    validityPeriodMonths: 24,
    warningThresholdDays: 30,
    hiqaReference: 'HIQA National Standards - Pandemic Preparedness',
  },
  {
    documentType: 'insurance',
    displayName: 'Professional Indemnity Insurance',
    required: false, // Depends on employment status
    validityPeriodMonths: 12,
    warningThresholdDays: 30,
    hiqaReference: 'Professional Insurance Requirements',
  },
  {
    documentType: 'professional_registration',
    displayName: 'Professional Registration (NMBI/CORU)',
    required: false, // Role-dependent
    validityPeriodMonths: 12,
    warningThresholdDays: 30,
    hiqaReference: 'Health and Social Care Professionals Act 2005',
  },
  {
    documentType: 'training_certificate',
    displayName: 'Training Certificate',
    required: false,
    validityPeriodMonths: 36,
    warningThresholdDays: 30,
  },
  {
    documentType: 'other',
    displayName: 'Other Document',
    required: false,
    validityPeriodMonths: null,
    warningThresholdDays: 30,
  },
];

// Default warning threshold in days
export const DEFAULT_WARNING_DAYS = 30;

/**
 * Calculate compliance status for a document
 */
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

  if (daysUntilExpiry < 0) {
    return { status: 'expired', daysUntilExpiry };
  }

  if (daysUntilExpiry <= warningThresholdDays) {
    return { status: 'expiring_soon', daysUntilExpiry };
  }

  return { status: 'compliant', daysUntilExpiry };
}

/**
 * Get the compliance rule for a document type
 */
export function getComplianceRule(documentType: DocumentType): ComplianceRule {
  return COMPLIANCE_RULES.find(r => r.documentType === documentType) || COMPLIANCE_RULES[COMPLIANCE_RULES.length - 1];
}

/**
 * Get required documents list based on HIQA standards
 */
export function getRequiredDocuments(): ComplianceRule[] {
  return COMPLIANCE_RULES.filter(r => r.required);
}

/**
 * Aggregate carer compliance from their documents
 */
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

  // Determine overall status
  // Priority: expired (actual expired docs) > missing (required docs not uploaded) > expiring_soon > compliant
  let overallStatus: ComplianceStatus = 'compliant';

  const hasMissingRequired = requiredDocuments.some(r => !r.present);

  if (expiredCount > 0) {
    // Has documents that are past their expiry date
    overallStatus = 'expired';
  } else if (hasMissingRequired) {
    // Missing required documents (never uploaded) - distinct from expired
    overallStatus = 'missing';
  } else if (expiringCount > 0) {
    // Has documents expiring soon
    overallStatus = 'expiring_soon';
  }

  return {
    overallStatus,
    compliantCount,
    expiringCount,
    expiredCount,
    requiredDocuments,
  };
}

/**
 * Group documents by carer name
 */
export function groupDocumentsByPerson(documents: ExtractedDocument[]): Carer[] {
  const carerMap = new Map<string, ExtractedDocument[]>();

  documents.forEach(doc => {
    const normalizedName = normalizeName(doc.personName);
    const existing = carerMap.get(normalizedName) || [];
    existing.push(doc);
    carerMap.set(normalizedName, existing);
  });

  const carers: Carer[] = [];

  carerMap.forEach((docs, normalizedName) => {
    const compliance = calculateCarerCompliance(docs);
    const displayName = docs[0]?.personName || normalizedName;

    carers.push({
      id: normalizedName.replace(/\s+/g, '-').toLowerCase(),
      name: displayName,
      normalizedName,
      documents: docs,
      ...compliance,
      missingCount: compliance.requiredDocuments.filter(r => !r.present).length,
    });
  });

  // Sort: expired first, then missing, then expiring_soon, then compliant
  // Priority: expired (urgent) > missing (incomplete) > expiring_soon > compliant
  return carers.sort((a, b) => {
    const statusOrder = { expired: 0, missing: 1, expiring_soon: 2, compliant: 3 };
    return statusOrder[a.overallStatus] - statusOrder[b.overallStatus];
  });
}

/**
 * Normalize name for matching across documents
 */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

/**
 * Calculate overall compliance metrics
 */
export function calculateMetrics(carers: Carer[]): ComplianceMetrics {
  const totalCarers = carers.length;
  const totalDocuments = carers.reduce((sum, c) => sum + c.documents.length, 0);

  const compliantCarers = carers.filter(c => c.overallStatus === 'compliant').length;
  const expiringCarers = carers.filter(c => c.overallStatus === 'expiring_soon').length;
  const nonCompliantCarers = carers.filter(c => c.overallStatus === 'expired').length;

  const documentsNeedingAction = carers.reduce(
    (sum, c) => sum + c.expiringCount + c.expiredCount,
    0
  );

  const compliancePercentage = totalCarers > 0
    ? Math.round((compliantCarers / totalCarers) * 100)
    : 0;

  return {
    totalCarers,
    totalDocuments,
    compliantCarers,
    expiringCarers,
    nonCompliantCarers,
    documentsNeedingAction,
    compliancePercentage,
  };
}

/**
 * Generate action items for audit report
 */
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

    // Check for missing required documents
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

  // Sort by priority
  return items.sort((a, b) => {
    const priorityOrder = { urgent: 0, warning: 1, info: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}
