import { ExtractedDocument, CarerConditions } from '@/types';
import { addDocuments, clearStorage } from './storage';
import { calculateDocumentStatus } from './compliance-rules';
import { logAuditEvent } from './audit-log';

/**
 * Demo Data — ZenComplyAI
 *
 * All carer names are entirely fictitious and have no connection to any real
 * individuals, documents, or organisations involved in pilot testing.
 * The fictional employer "Horizon Home Care Ireland" does not represent any
 * real home care provider.
 *
 * Five demo carers spanning all compliance tiers:
 *   1. Cormac Padraig Ryan       — GREEN  (Fully Compliant)
 *   2. Brigid Eileen O'Sullivan  — YELLOW (Substantially Compliant)
 *   3. Marisol Reyes Santos      — ORANGE (Partially Compliant)
 *   4. Aleksandra Kowalska       — PURPLE (Non-Compliant)
 *   5. Aoife Catherine Kelly     — BLACK  (Critically Non-Compliant / New Starter)
 */

// ============================================================================
// Date helpers — always relative to today so demo stays fresh
// ============================================================================

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function monthsAgo(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().split('T')[0];
}

function monthsFromNow(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split('T')[0];
}

// Fictional home care employer used throughout demo data
const DEMO_ORG = 'Horizon Home Care Ireland';

// ============================================================================
// Carer conditions (drives conditional compliance rules)
// ============================================================================

export const DEMO_CARER_CONDITIONS: Map<string, CarerConditions> = new Map();

// Normalise names the same way as compliance-rules.ts
function norm(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean).sort().join(' ');
}

// Carer 1: Fully Compliant (GREEN) — uses vehicle, long-tenured
const CARER_1 = 'Cormac Padraig Ryan';
DEMO_CARER_CONDITIONS.set(norm(CARER_1), {
  usesVehicle: true,
  providesDementiaCare: false,
  livedAbroad: false,
  employedOver3Years: true,
  isNewEntrant: false,
  providesChildcare: false,
  handlesMedication: true,
  handlesFood: false,
});

// Carer 2: Substantially Compliant (YELLOW) — dementia care, missing performance review
const CARER_2 = 'Brigid Eileen O\'Sullivan';
DEMO_CARER_CONDITIONS.set(norm(CARER_2), {
  usesVehicle: false,
  providesDementiaCare: true,
  livedAbroad: false,
  employedOver3Years: true,
  isNewEntrant: false,
  providesChildcare: false,
  handlesMedication: true,
  handlesFood: false,
});

// Carer 3: Partially Compliant (ORANGE) — uses vehicle, childcare, expiring certs
const CARER_3 = 'Marisol Reyes Santos';
DEMO_CARER_CONDITIONS.set(norm(CARER_3), {
  usesVehicle: true,
  providesDementiaCare: false,
  livedAbroad: false,
  employedOver3Years: false,
  isNewEntrant: false,
  providesChildcare: true,
  handlesMedication: true,
  handlesFood: false,
});

// Carer 4: Non-Compliant (PURPLE) — lived abroad (needs police clearance), expired certs
const CARER_4 = 'Aleksandra Kowalska';
DEMO_CARER_CONDITIONS.set(norm(CARER_4), {
  usesVehicle: false,
  providesDementiaCare: false,
  livedAbroad: true,
  employedOver3Years: false,
  isNewEntrant: false,
  providesChildcare: false,
  handlesMedication: true,
  handlesFood: false,
});

// Carer 5: Critically Non-Compliant (BLACK) — new starter, only CV + interview
const CARER_5 = 'Aoife Catherine Kelly';
DEMO_CARER_CONDITIONS.set(norm(CARER_5), {
  usesVehicle: false,
  providesDementiaCare: false,
  livedAbroad: false,
  employedOver3Years: false,
  isNewEntrant: true,
  providesChildcare: false,
  handlesMedication: true,
  handlesFood: false,
});

// ============================================================================
// Demo Documents
// ============================================================================

const DEMO_DOCUMENTS: Omit<ExtractedDocument, 'id' | 'status' | 'daysUntilExpiry'>[] = [

  // ==========================================================================
  // CARER 1: Cormac Padraig Ryan — FULLY COMPLIANT (GREEN)
  // All 7 scored sections covered. Uses vehicle.
  // ==========================================================================

  // Section 1 — Recruitment & Selection
  { fileName: 'CV_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'Healthcare assistant — 5 years experience in community care', rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Interview_Record_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'interview_record', documentTypeDisplay: 'Interview Record', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'Panel interview — recommended for hire', rawExtraction: {}, confidence: 0.92 },
  { fileName: 'References_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'reference_check', documentTypeDisplay: 'Employment References', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'Two verified professional references', rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Contract_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: 'HHC-2024-CR-001', courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.98 },
  { fileName: 'Job_Description_HCA.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'job_description', documentTypeDisplay: 'Job Description — Healthcare Assistant', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Passport_Cormac_Ryan.png', fileType: 'png', uploadedAt: new Date().toISOString(), documentType: 'identity_document', documentTypeDisplay: 'Irish Passport', personName: CARER_1, issueDate: monthsAgo(36), expiryDate: monthsFromNow(84), certificateNumber: 'PA1234567', courseName: null, issuingOrganization: 'Department of Foreign Affairs', additionalNotes: null, rawExtraction: {}, confidence: 0.97 },

  // Section 2 — Garda Vetting
  { fileName: 'Garda_Vetting_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: monthsFromNow(24), certificateNumber: 'NVB2025-IE-345678', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure', rawExtraction: {}, confidence: 0.98 },

  // Section 3 — Health & Fitness
  { fileName: 'Medical_Fitness_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medical_fitness_cert', documentTypeDisplay: 'Medical Fitness Certificate', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Dr. Fionnuala Ní Bhriain, GP', additionalNotes: 'Fit for duties as healthcare assistant', rawExtraction: {}, confidence: 0.93 },

  // Section 4 — Qualifications
  { fileName: 'QQI_Level5_Cormac_Ryan.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'qqi_cert', documentTypeDisplay: 'QQI Level 5 Healthcare Support', personName: CARER_1, issueDate: monthsAgo(48), expiryDate: null, certificateNumber: 'QQI-5M4339-2022-001', courseName: 'Healthcare Support (5M4339)', issuingOrganization: 'Quality and Qualifications Ireland', additionalNotes: 'Major Award — Healthcare Support', rawExtraction: {}, confidence: 0.98 },
  { fileName: 'Training_Plan_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'training_plan', documentTypeDisplay: 'Individual Training Plan', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'Annual training plan 2025–2026', rawExtraction: {}, confidence: 0.90 },
  { fileName: 'Competency_Assessment_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'competency_assessment', documentTypeDisplay: 'National Carer Competency Assessment', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: null, certificateNumber: null, courseName: 'National Carer Competency Assessment', issuingOrganization: DEMO_ORG, additionalNotes: 'Handwritten — all competencies met', rawExtraction: {}, confidence: 0.88 },

  // Section 5 — Mandatory Training
  { fileName: 'Manual_Handling_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'manual_handling', documentTypeDisplay: 'Manual Handling Certificate', personName: CARER_1, issueDate: monthsAgo(8), expiryDate: monthsFromNow(28), certificateNumber: 'MH-2025-IE-45678', courseName: 'Manual Handling & People Moving', issuingOrganization: 'National Safety Training Centre', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Safeguarding_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_1, issueDate: monthsAgo(10), expiryDate: monthsFromNow(26), certificateNumber: 'SVA-2025-9012', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Medication_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medication_management', documentTypeDisplay: 'Safe Administration of Medication', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: monthsFromNow(30), certificateNumber: 'MED-2025-1234', courseName: 'Safe Administration of Medication', issuingOrganization: 'Healthcare Skills Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Fire_Safety_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_1, issueDate: monthsAgo(4), expiryDate: monthsFromNow(20), certificateNumber: 'FS-2025-8901', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'First_Aid_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'first_aid', documentTypeDisplay: 'First Aid / CPR Certificate', personName: CARER_1, issueDate: monthsAgo(5), expiryDate: monthsFromNow(19), certificateNumber: 'FA-2025-0123', courseName: 'Occupational First Aid', issuingOrganization: 'Irish Red Cross', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Infection_Control_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'infection_control', documentTypeDisplay: 'Infection Prevention & Control', personName: CARER_1, issueDate: monthsAgo(3), expiryDate: monthsFromNow(21), certificateNumber: 'IPC-2025-2345', courseName: 'Infection Prevention & Control', issuingOrganization: 'HSE Training', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },

  // Section 7 — Vehicle (uses vehicle)
  { fileName: 'Driving_Licence_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'driving_licence', documentTypeDisplay: 'Irish Driving Licence', personName: CARER_1, issueDate: monthsAgo(24), expiryDate: monthsFromNow(96), certificateNumber: 'DL-IE-001-2023', courseName: null, issuingOrganization: 'Road Safety Authority', additionalNotes: 'Category B — full licence', rawExtraction: {}, confidence: 0.97 },
  { fileName: 'Car_Insurance_Cormac_Ryan.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'car_insurance', documentTypeDisplay: 'Motor Insurance Certificate', personName: CARER_1, issueDate: monthsAgo(3), expiryDate: monthsFromNow(9), certificateNumber: 'MI-2025-CR-456', courseName: null, issuingOrganization: 'Aviva Insurance Ireland', additionalNotes: 'Business use included', rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Car_Tax_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'car_tax', documentTypeDisplay: 'Motor Tax Disc', personName: CARER_1, issueDate: monthsAgo(2), expiryDate: monthsFromNow(10), certificateNumber: null, courseName: null, issuingOrganization: 'Motor Tax Office', additionalNotes: null, rawExtraction: {}, confidence: 0.91 },
  { fileName: 'NCT_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'nct_cert', documentTypeDisplay: 'NCT Certificate', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: monthsFromNow(18), certificateNumber: 'NCT-2025-001', courseName: null, issuingOrganization: 'National Car Testing Service', additionalNotes: 'Pass — no advisories', rawExtraction: {}, confidence: 0.93 },

  // Section 8 — Supervision
  { fileName: 'Supervision_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'supervision_record', documentTypeDisplay: 'Supervision Record', personName: CARER_1, issueDate: monthsAgo(1), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'Quarterly supervision — Q1 2026', rawExtraction: {}, confidence: 0.90 },
  { fileName: 'Performance_Review_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'performance_review', documentTypeDisplay: 'Annual Performance Review', personName: CARER_1, issueDate: monthsAgo(2), expiryDate: monthsFromNow(10), certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'Exceeds expectations', rawExtraction: {}, confidence: 0.91 },

  // Section 9 — Policies
  { fileName: 'Policy_Ack_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'policy_acknowledgement', documentTypeDisplay: 'Policy Acknowledgement', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'All policies signed', rawExtraction: {}, confidence: 0.92 },
  { fileName: 'Code_of_Conduct_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'code_of_conduct', documentTypeDisplay: 'Code of Conduct', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Confidentiality_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'confidentiality_agreement', documentTypeDisplay: 'Confidentiality Agreement', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'GDPR compliant', rawExtraction: {}, confidence: 0.94 },

  // Section 10 — CPD
  { fileName: 'CPD_Record_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cpd_record', documentTypeDisplay: 'CPD Record', personName: CARER_1, issueDate: monthsAgo(1), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: '24 CPD hours logged', rawExtraction: {}, confidence: 0.89 },

  // ==========================================================================
  // CARER 2: Brigid Eileen O'Sullivan — SUBSTANTIALLY COMPLIANT (YELLOW)
  // Nursing degree, provides dementia care. Missing performance review.
  // ==========================================================================

  // Section 1
  { fileName: 'CV_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Interview_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'interview_record', documentTypeDisplay: 'Interview Record', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.91 },
  { fileName: 'References_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'reference_check', documentTypeDisplay: 'Employment References', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'Two references verified', rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Contract_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: 'HHC-2023-BO-002', courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  { fileName: 'Job_Description_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'job_description', documentTypeDisplay: 'Job Description', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Passport_Brigid_OSullivan.png', fileType: 'png', uploadedAt: new Date().toISOString(), documentType: 'identity_document', documentTypeDisplay: 'Irish Passport', personName: CARER_2, issueDate: monthsAgo(60), expiryDate: monthsFromNow(60), certificateNumber: 'PA9876543', courseName: null, issuingOrganization: 'Department of Foreign Affairs', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },

  // Section 2
  { fileName: 'Garda_Vetting_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: monthsFromNow(12), certificateNumber: 'NVB2024-IE-567234', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure', rawExtraction: {}, confidence: 0.98 },

  // Section 3
  { fileName: 'Medical_Fitness_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medical_fitness_cert', documentTypeDisplay: 'Medical Fitness Certificate', personName: CARER_2, issueDate: monthsAgo(10), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Dr. Seamus Ó Murchú, GP', additionalNotes: 'Fit for duties', rawExtraction: {}, confidence: 0.92 },

  // Section 4 — nursing degree qualifies as equivalent
  { fileName: 'Nursing_Degree_Brigid_OSullivan.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'nursing_degree', documentTypeDisplay: 'BSc (Hons) Nursing', personName: CARER_2, issueDate: monthsAgo(120), expiryDate: null, certificateNumber: 'UCD-BSN-2016-002', courseName: 'BSc (Hons) General Nursing', issuingOrganization: 'University College Dublin', additionalNotes: 'Equivalent qualification — exceeds QQI Level 5', rawExtraction: {}, confidence: 0.98 },
  { fileName: 'Training_Plan_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'training_plan', documentTypeDisplay: 'Individual Training Plan', personName: CARER_2, issueDate: monthsAgo(4), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.89 },
  { fileName: 'Competency_Brigid_OSullivan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'competency_assessment', documentTypeDisplay: 'National Carer Competency Assessment', personName: CARER_2, issueDate: monthsAgo(4), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'Handwritten — all competencies met', rawExtraction: {}, confidence: 0.87 },

  // Section 5
  { fileName: 'Manual_Handling_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'manual_handling', documentTypeDisplay: 'Manual Handling Certificate', personName: CARER_2, issueDate: monthsAgo(10), expiryDate: monthsFromNow(26), certificateNumber: 'MH-2025-IE-89012', courseName: 'Manual Handling & People Moving', issuingOrganization: 'National Safety Training Centre', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Safeguarding_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_2, issueDate: monthsAgo(14), expiryDate: monthsFromNow(22), certificateNumber: 'SVA-2025-3456', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Medication_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medication_management', documentTypeDisplay: 'Safe Administration of Medication', personName: CARER_2, issueDate: monthsAgo(12), expiryDate: monthsFromNow(24), certificateNumber: 'MED-2025-2345', courseName: 'Safe Administration of Medication', issuingOrganization: 'Healthcare Skills Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Fire_Safety_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_2, issueDate: monthsAgo(10), expiryDate: monthsFromNow(14), certificateNumber: 'FS-2025-4567', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'First_Aid_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'first_aid', documentTypeDisplay: 'First Aid / CPR Certificate', personName: CARER_2, issueDate: monthsAgo(8), expiryDate: monthsFromNow(16), certificateNumber: 'FA-2025-7890', courseName: 'First Aid Responder', issuingOrganization: 'Irish Red Cross', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Infection_Control_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'infection_control', documentTypeDisplay: 'Infection Prevention & Control', personName: CARER_2, issueDate: monthsAgo(12), expiryDate: monthsFromNow(12), certificateNumber: 'IPC-2025-6789', courseName: 'Infection Prevention & Control', issuingOrganization: 'HSE Training', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Dementia_Care_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'dementia_care', documentTypeDisplay: 'Dementia Care Training', personName: CARER_2, issueDate: monthsAgo(8), expiryDate: monthsFromNow(28), certificateNumber: 'DC-2025-BO-001', courseName: 'Dementia Awareness & Care', issuingOrganization: 'Alzheimer Society of Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },

  // Section 8 — supervision present, NO performance review (makes her YELLOW)
  { fileName: 'Supervision_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'supervision_record', documentTypeDisplay: 'Supervision Record', personName: CARER_2, issueDate: monthsAgo(2), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'Quarterly supervision — Q4 2025', rawExtraction: {}, confidence: 0.90 },

  // Section 9
  { fileName: 'Policy_Ack_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'policy_acknowledgement', documentTypeDisplay: 'Policy Acknowledgement', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.91 },
  { fileName: 'Code_of_Conduct_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'code_of_conduct', documentTypeDisplay: 'Code of Conduct', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.92 },
  { fileName: 'Confidentiality_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'confidentiality_agreement', documentTypeDisplay: 'Confidentiality Agreement', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.93 },

  // Section 10
  { fileName: 'CPD_Brigid_OSullivan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cpd_record', documentTypeDisplay: 'CPD Record', personName: CARER_2, issueDate: monthsAgo(2), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: '30 CPD hours logged', rawExtraction: {}, confidence: 0.88 },

  // ==========================================================================
  // CARER 3: Marisol Reyes Santos — PARTIALLY COMPLIANT (ORANGE)
  // Filipino carer. Uses vehicle, provides childcare. Several missing docs,
  // Garda vetting expiring soon, fire safety certificate expired.
  // ==========================================================================

  // Section 1 (partial — no interview record or job description)
  { fileName: 'CV_Marisol_Santos.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_3, issueDate: monthsAgo(14), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Contract_Marisol_Santos.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_3, issueDate: monthsAgo(14), expiryDate: null, certificateNumber: 'HHC-2025-MS-003', courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  { fileName: 'Passport_Marisol_Santos.png', fileType: 'png', uploadedAt: new Date().toISOString(), documentType: 'identity_document', documentTypeDisplay: 'Philippine Passport', personName: CARER_3, issueDate: monthsAgo(24), expiryDate: monthsFromNow(72), certificateNumber: 'P12345678A', courseName: null, issuingOrganization: 'Philippine DFA', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },

  // Section 2 — Garda vetting expiring in 25 days (urgent!)
  { fileName: 'Garda_Vetting_Marisol_Santos.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_3, issueDate: monthsAgo(30), expiryDate: daysFromNow(25), certificateNumber: 'NVB2023-IE-234567', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure — EXPIRING SOON', rawExtraction: {}, confidence: 0.98 },

  // Section 4
  { fileName: 'QQI_Marisol_Santos.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'qqi_cert', documentTypeDisplay: 'QQI Level 5 Healthcare Support', personName: CARER_3, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: 'QQI-5M4339-2024-003', courseName: 'Healthcare Support (5M4339)', issuingOrganization: 'Quality and Qualifications Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.97 },

  // Section 5 (partial — missing children_first training, fire safety expired)
  { fileName: 'Manual_Handling_Marisol_Santos.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'manual_handling', documentTypeDisplay: 'Manual Handling Certificate', personName: CARER_3, issueDate: monthsAgo(20), expiryDate: monthsFromNow(16), certificateNumber: 'MH-2024-MS', courseName: 'Manual Handling', issuingOrganization: 'National Safety Training Centre', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Safeguarding_Marisol_Santos.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_3, issueDate: monthsAgo(6), expiryDate: monthsFromNow(30), certificateNumber: 'SVA-2025-5678', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Fire_Safety_Marisol_EXPIRED.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_3, issueDate: monthsAgo(28), expiryDate: daysFromNow(-60), certificateNumber: 'FS-2023-MS', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: 'EXPIRED — renewal required', rawExtraction: {}, confidence: 0.95 },
  { fileName: 'First_Aid_Marisol_Santos.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'first_aid', documentTypeDisplay: 'First Aid / CPR Certificate', personName: CARER_3, issueDate: monthsAgo(10), expiryDate: monthsFromNow(14), certificateNumber: 'FA-2025-MS', courseName: 'First Aid', issuingOrganization: 'Order of Malta', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Medication_Marisol_Santos.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medication_management', documentTypeDisplay: 'Safe Administration of Medication', personName: CARER_3, issueDate: monthsAgo(8), expiryDate: monthsFromNow(28), certificateNumber: 'MED-2025-MS', courseName: 'SAM Training', issuingOrganization: 'Healthcare Skills Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },

  // Section 7 (vehicle — driving licence & insurance present, no car tax or NCT)
  { fileName: 'Driving_Licence_Marisol.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'driving_licence', documentTypeDisplay: 'Irish Driving Licence', personName: CARER_3, issueDate: monthsAgo(48), expiryDate: monthsFromNow(72), certificateNumber: 'DL-IE-003-2022', courseName: null, issuingOrganization: 'Road Safety Authority', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Car_Insurance_Marisol.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'car_insurance', documentTypeDisplay: 'Motor Insurance Certificate', personName: CARER_3, issueDate: monthsAgo(4), expiryDate: monthsFromNow(8), certificateNumber: 'MI-2025-MS', courseName: null, issuingOrganization: 'FBD Insurance', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },

  // ==========================================================================
  // CARER 4: Aleksandra Kowalska — NON-COMPLIANT (PURPLE)
  // Polish carer. Lived abroad (needs police clearance — missing). Several
  // mandatory training certs missing or expired.
  // ==========================================================================

  // Section 1 (minimal — no references, no job description)
  { fileName: 'CV_Aleksandra_Kowalska.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_4, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Contract_Aleksandra_Kowalska.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_4, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: 'HHC-2025-AK-004', courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  { fileName: 'Passport_Aleksandra_Kowalska.png', fileType: 'png', uploadedAt: new Date().toISOString(), documentType: 'identity_document', documentTypeDisplay: 'Polish Passport', personName: CARER_4, issueDate: monthsAgo(18), expiryDate: monthsFromNow(102), certificateNumber: 'AB1234567', courseName: null, issuingOrganization: 'Republic of Poland', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },

  // Section 2 (Garda vetting present, NO police clearance — mandatory as lived abroad)
  { fileName: 'Garda_Vetting_Aleksandra_Kowalska.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_4, issueDate: monthsAgo(18), expiryDate: monthsFromNow(18), certificateNumber: 'NVB2024-IE-392847', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure — Polish police clearance outstanding', rawExtraction: {}, confidence: 0.98 },

  // Section 5 (fire safety expired 6 months ago, safeguarding only)
  { fileName: 'Fire_Safety_Aleksandra_EXPIRED.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_4, issueDate: monthsAgo(30), expiryDate: daysFromNow(-180), certificateNumber: 'FS-2023-7821', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: 'EXPIRED 6 months ago', rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Safeguarding_Aleksandra_Kowalska.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_4, issueDate: monthsAgo(10), expiryDate: monthsFromNow(26), certificateNumber: 'SVA-2025-AK', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },

  // ==========================================================================
  // CARER 5: Aoife Catherine Kelly — CRITICALLY NON-COMPLIANT (BLACK)
  // New starter this week — only CV and interview record uploaded.
  // All other documents pending.
  // ==========================================================================
  { fileName: 'CV_Aoife_Kelly.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_5, issueDate: daysFromNow(-7), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'New applicant — all other documents awaited', rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Interview_Aoife_Kelly.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'interview_record', documentTypeDisplay: 'Interview Record', personName: CARER_5, issueDate: daysFromNow(-5), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: DEMO_ORG, additionalNotes: 'Recommended — subject to Garda vetting and full documentation', rawExtraction: {}, confidence: 0.92 },
];

// ============================================================================
// Load / export helpers
// ============================================================================

/**
 * Load demo data into storage (demo account only).
 * Clears existing data first, then inserts all demo documents.
 */
export async function loadDemoData(): Promise<void> {
  await clearStorage();

  const documents: ExtractedDocument[] = DEMO_DOCUMENTS.map((doc, index) => {
    const { status, daysUntilExpiry } = calculateDocumentStatus(doc.expiryDate, 30);
    return {
      ...doc,
      id: `demo_${Date.now()}_${index}`,
      status,
      daysUntilExpiry,
    };
  });

  await addDocuments(documents);

  await logAuditEvent('DEMO_DATA_LOADED', 'Demo data loaded — 5 fictitious carers at different compliance tiers', {
    details: {
      documentCount: documents.length,
      carerCount: 5,
    },
  });

  await new Promise(resolve => setTimeout(resolve, 500));
}

/**
 * Get the demo carer conditions map (used by storage when loading demo data)
 */
export function getDemoCarerConditions(): Map<string, CarerConditions> {
  return DEMO_CARER_CONDITIONS;
}
