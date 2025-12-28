// Core types for AuditReady healthcare compliance platform

export type DocumentType =
  | 'garda_vetting'
  | 'training_certificate'
  | 'insurance'
  | 'professional_registration'
  | 'safeguarding'
  | 'manual_handling'
  | 'medication_management'
  | 'fire_safety'
  | 'first_aid'
  | 'infection_control'
  | 'other';

export type ComplianceStatus = 'compliant' | 'expiring_soon' | 'expired' | 'missing';

export interface ExtractedDocument {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx';
  uploadedAt: string;

  // AI-extracted fields
  documentType: DocumentType;
  documentTypeDisplay: string;
  personName: string;
  issueDate: string | null;
  expiryDate: string | null;
  certificateNumber: string | null;
  courseName: string | null;
  issuingOrganization: string | null;
  additionalNotes: string | null;

  // Compliance calculated fields
  status: ComplianceStatus;
  daysUntilExpiry: number | null;

  // Raw extraction data for audit trail
  rawExtraction: Record<string, unknown>;
  confidence: number;
}

export interface Carer {
  id: string;
  name: string;
  normalizedName: string; // For matching across documents
  documents: ExtractedDocument[];

  // Aggregated compliance
  overallStatus: ComplianceStatus;
  compliantCount: number;
  expiringCount: number;
  expiredCount: number;
  missingCount: number;

  // Required documents tracking (HIQA 2025-2026)
  requiredDocuments: RequiredDocument[];
}

export interface RequiredDocument {
  type: DocumentType;
  name: string;
  present: boolean;
  document?: ExtractedDocument;
}

// HIQA 2025-2026 Compliance Rules
export interface ComplianceRule {
  documentType: DocumentType;
  displayName: string;
  required: boolean;
  validityPeriodMonths: number | null; // null = no expiry
  warningThresholdDays: number;
  hiqaReference?: string;
}

export interface ComplianceMetrics {
  totalCarers: number;
  totalDocuments: number;
  compliantCarers: number;
  expiringCarers: number;
  nonCompliantCarers: number;
  documentsNeedingAction: number;
  compliancePercentage: number;
}

export interface AuditReport {
  generatedAt: string;
  organizationName: string;
  reportPeriod: string;
  metrics: ComplianceMetrics;
  carers: Carer[];
  actionItems: ActionItem[];
}

export interface ActionItem {
  priority: 'urgent' | 'warning' | 'info';
  carerName: string;
  documentType: string;
  issue: string;
  dueDate: string | null;
  recommendedAction: string;
}

// Upload state management
export interface UploadProgress {
  fileId: string;
  fileName: string;
  status: 'pending' | 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
  error?: string;
  document?: ExtractedDocument;
}

// Storage schema
export interface StorageData {
  documents: ExtractedDocument[];
  carers: Carer[];
  lastUpdated: string;
  version: string;
}
