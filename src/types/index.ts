// Core types for ZenComplyAI — HSE Audit Tool V3.5 compliance platform

// ============================================================================
// Document Types — expanded to 35+ for full HSE audit coverage
// ============================================================================

export type DocumentType =
  // Section 1: Recruitment & Selection
  | 'cv_resume'
  | 'interview_record'
  | 'reference_check'
  | 'job_description'
  | 'employment_contract'
  | 'identity_document'
  // Section 2: Garda Vetting & Police Clearance
  | 'garda_vetting'
  | 'police_clearance'
  // Section 3: Health & Fitness
  | 'medical_fitness_cert'
  | 'occupational_health_assessment'
  // Section 4: Qualifications & Training
  | 'qqi_cert'
  | 'equivalent_qualification'
  | 'nursing_degree'
  | 'training_certificate'
  | 'training_plan'
  | 'competency_assessment'
  // Section 5: Mandatory Training
  | 'manual_handling'
  | 'safeguarding'
  | 'children_first'
  | 'medication_management'
  | 'fire_safety'
  | 'first_aid'
  | 'infection_control'
  | 'dementia_care'
  | 'food_safety'
  // Section 2: Immigration status (non-EEA carers)
  | 'gnib_card'
  | 'irp_card'
  | 'labour_market_entry_letter'
  | 'blue_card'
  // Section 6: Insurance & Indemnity
  | 'insurance'
  | 'professional_registration'
  // Section 7: Vehicle & Driving
  | 'driving_licence'
  | 'car_insurance'
  | 'car_tax'
  | 'nct_cert'
  // Section 8: Supervision & Performance
  | 'supervision_record'
  | 'performance_review'
  | 'probation_review'
  // Section 9: Policies & Procedures
  | 'policy_acknowledgement'
  | 'code_of_conduct'
  | 'confidentiality_agreement'
  // Section 10: Ongoing Compliance
  | 'cpd_record'
  | 'incident_report'
  | 'complaint_record'
  | 'other';

export type ComplianceStatus = 'compliant' | 'expiring_soon' | 'expired' | 'missing';

// ============================================================================
// HSE Audit Tool V3.5 — 5-Tier Scoring
// ============================================================================

export type HSETier = 'green' | 'yellow' | 'orange' | 'purple' | 'black';

export type HSEAuditSection = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface HSESectionScore {
  sectionNumber: HSEAuditSection;
  sectionName: string;
  totalQuestions: number;
  compliantQuestions: number;
  notApplicableQuestions: number;
  percentage: number;
  tier: HSETier;
  questionResults: HSEQuestionResult[];
}

export interface HSEQuestionResult {
  questionRef: string;
  questionText: string;
  compliant: boolean;
  notApplicable: boolean;
  linkedDocuments: ExtractedDocument[];
  gap: string | null;
}

// ============================================================================
// Carer Conditions — drives conditional compliance rules
// ============================================================================

export interface CarerConditions {
  usesVehicle: boolean;
  providesDementiaCare: boolean;
  livedAbroad: boolean;
  employedOver3Years: boolean;
  isNewEntrant: boolean;
  providesChildcare: boolean;
  handlesMedication: boolean;
  handlesFood: boolean;
}

export const DEFAULT_CARER_CONDITIONS: CarerConditions = {
  usesVehicle: false,
  providesDementiaCare: false,
  livedAbroad: false,
  employedOver3Years: false,
  isNewEntrant: false,
  providesChildcare: false,
  handlesMedication: true, // Most carers handle medication
  handlesFood: false,
};

// ============================================================================
// Corrective Action Register
// ============================================================================

export type CorrectiveActionStatus = 'open' | 'in_progress' | 'resolved';

export interface CorrectiveAction {
  id: string;
  carerId: string;
  carerName: string;
  sectionNumber: HSEAuditSection;
  sectionName: string;
  questionRef: string;
  gap: string;
  status: CorrectiveActionStatus;
  priority: 'critical' | 'high' | 'medium' | 'low';
  assignedTo: string | null;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  notes: string | null;
}

// ============================================================================
// Organisation & Branch hierarchy
// ============================================================================

export interface Organisation {
  id: string;
  name: string;
  branches: Branch[];
}

export interface Branch {
  id: string;
  name: string;
  region: string;
  carerCount: number;
}

// ============================================================================
// Core Document & Carer interfaces
// ============================================================================

export interface ExtractedDocument {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'png' | 'jpg';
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

  // Document authenticity flags (only populated when obviously suspicious)
  fraudRiskLevel?: 'none' | 'high';
  fraudRiskFlags?: string[];

  // Folder-based canonical name (set when document was uploaded from a named carer folder)
  // This is the cleaned folder name, used as the source-of-truth grouping key.
  carerNameHint?: string;

  // How closely the AI-extracted personName matches the canonical folder name.
  // 'match'    — same person, minor variation (O'Gorman vs O Gorman)
  // 'likely'   — probably same person, small discrepancy
  // 'mismatch' — significantly different name — likely wrong person's document
  nameMatchLevel?: 'match' | 'likely' | 'mismatch';
}

export interface Carer {
  id: string;
  name: string;
  normalizedName: string;
  documents: ExtractedDocument[];

  // Aggregated compliance (legacy, still used for backward compat)
  overallStatus: ComplianceStatus;
  compliantCount: number;
  expiringCount: number;
  expiredCount: number;
  missingCount: number;

  // Required documents tracking
  requiredDocuments: RequiredDocument[];

  // HSE Audit Tool V3.5 scoring
  conditions: CarerConditions;
  sectionScores: HSESectionScore[];
  hsePercentage: number;
  hseTier: HSETier;
}

export interface RequiredDocument {
  type: DocumentType;
  name: string;
  present: boolean;
  document?: ExtractedDocument;
}

// ============================================================================
// Compliance Rules
// ============================================================================

export interface ComplianceRule {
  documentType: DocumentType;
  displayName: string;
  required: boolean;
  validityPeriodMonths: number | null;
  warningThresholdDays: number;
  hiqaReference?: string;
}

// ============================================================================
// HSE Section Definition (used in hse-sections.ts)
// ============================================================================

export interface HSEQuestion {
  ref: string;
  text: string;
  requiredDocTypes: DocumentType[];
  orLogic: boolean; // true = any one doc suffices, false = all needed
  conditionalOn?: keyof CarerConditions;
  expiryMonths?: number;
  specification?: string;
}

export interface HSESectionDefinition {
  sectionNumber: HSEAuditSection;
  sectionName: string;
  description: string;
  questions: HSEQuestion[];
}

// ============================================================================
// Metrics & Reporting
// ============================================================================

export interface ComplianceMetrics {
  totalCarers: number;
  totalDocuments: number;
  compliantCarers: number;
  expiringCarers: number;
  nonCompliantCarers: number;
  documentsNeedingAction: number;
  compliancePercentage: number;
  // HSE-specific
  overallHSEPercentage: number;
  overallHSETier: HSETier;
  sectionsFullyCompliant: number;
  openCorrectiveActions: number;
}

export interface AuditReport {
  generatedAt: string;
  organizationName: string;
  reportPeriod: string;
  metrics: ComplianceMetrics;
  carers: Carer[];
  actionItems: ActionItem[];
  correctiveActions: CorrectiveAction[];
}

export interface ActionItem {
  priority: 'urgent' | 'warning' | 'info';
  carerName: string;
  documentType: string;
  issue: string;
  dueDate: string | null;
  recommendedAction: string;
}

// ============================================================================
// Upload state management
// ============================================================================

export interface UploadProgress {
  fileId: string;
  fileName: string;
  status: 'pending' | 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
  error?: string;
  document?: ExtractedDocument;
}

// ============================================================================
// Storage schema
// ============================================================================

export interface StorageData {
  documents: ExtractedDocument[];
  carers: Carer[];
  correctiveActions: CorrectiveAction[];
  lastUpdated: string;
  version: string;
}
