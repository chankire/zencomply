import { ExtractedDocument, CarerConditions } from '@/types';
import { addDocuments, clearStorage } from './storage';
import { calculateDocumentStatus } from './compliance-rules';
import { logAuditEvent } from './audit-log';

/**
 * Helper: generate dates relative to today so demo always looks fresh
 */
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

/**
 * Carer conditions for conditional compliance rules
 */
export const DEMO_CARER_CONDITIONS: Map<string, CarerConditions> = new Map();

// Normalize names same way as compliance-rules.ts
function norm(name: string): string {
  return name.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean).sort().join(' ');
}

// Carer 1: Fully Compliant (GREEN) — all 10 sections covered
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

// Carer 2: Substantially Compliant (YELLOW) — minor gap (performance review expiring)
const CARER_2 = 'Mary Teresa Murphy';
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

// Carer 3: Partially Compliant (ORANGE) — expiring certs, missing some docs
const CARER_3 = 'Siobhan Marie Fitzgerald';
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

// Carer 4: Non-Compliant (PURPLE) — missing critical docs, expired certs
const CARER_4 = 'Patricia Anne Brennan';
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

// Carer 5: New Starter / Critically Non-Compliant (BLACK) — only interview + CV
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
  // =========================================================================
  // CARER 1: Cormac Padraig Ryan — FULLY COMPLIANT (GREEN)
  // All sections covered, uses vehicle
  // =========================================================================
  // Section 1
  { fileName: 'CV_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'Healthcare assistant with 5 years experience', rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Interview_Record_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'interview_record', documentTypeDisplay: 'Interview Record', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Panel interview — recommended for hire', rawExtraction: {}, confidence: 0.92 },
  { fileName: 'References_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'reference_check', documentTypeDisplay: 'Employment References', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'Two verified references', rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Contract_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: 'RAH-2024-CR-001', courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.98 },
  { fileName: 'Job_Description_HCA.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'job_description', documentTypeDisplay: 'Job Description — Healthcare Assistant', personName: CARER_1, issueDate: monthsAgo(18), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Passport_Cormac_Ryan.png', fileType: 'png', uploadedAt: new Date().toISOString(), documentType: 'identity_document', documentTypeDisplay: 'Irish Passport', personName: CARER_1, issueDate: monthsAgo(36), expiryDate: monthsFromNow(84), certificateNumber: 'PA1234567', courseName: null, issuingOrganization: 'Department of Foreign Affairs', additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  // Section 2
  { fileName: 'Garda_Vetting_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: monthsFromNow(24), certificateNumber: 'NVB2025-IE-345678', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure', rawExtraction: {}, confidence: 0.98 },
  // Section 3
  { fileName: 'Medical_Fitness_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medical_fitness_cert', documentTypeDisplay: 'Medical Fitness Certificate', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Dr. Aoife Walsh, GP', additionalNotes: 'Fit for duties as healthcare assistant', rawExtraction: {}, confidence: 0.93 },
  // Section 4
  { fileName: 'QQI_Level5_Cormac_Ryan.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'qqi_cert', documentTypeDisplay: 'QQI Level 5 Healthcare Support', personName: CARER_1, issueDate: monthsAgo(48), expiryDate: null, certificateNumber: 'QQI-5M4339-2022-CR', courseName: 'Healthcare Support (5M4339)', issuingOrganization: 'Quality and Qualifications Ireland', additionalNotes: 'Major Award — Healthcare Support', rawExtraction: {}, confidence: 0.98 },
  { fileName: 'Training_Plan_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'training_plan', documentTypeDisplay: 'Individual Training Plan', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Annual training plan 2025-2026', rawExtraction: {}, confidence: 0.90 },
  { fileName: 'Competency_Assessment_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'competency_assessment', documentTypeDisplay: 'National Carer Competency Assessment', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: null, certificateNumber: null, courseName: 'National Carer Competency Assessment', issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Handwritten assessment — all competencies met', rawExtraction: {}, confidence: 0.88 },
  // Section 5
  { fileName: 'Manual_Handling_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'manual_handling', documentTypeDisplay: 'Manual Handling Certificate', personName: CARER_1, issueDate: monthsAgo(8), expiryDate: monthsFromNow(28), certificateNumber: 'MH-2025-IE-45678', courseName: 'Manual Handling & People Moving', issuingOrganization: 'National Safety Training Centre', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Safeguarding_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_1, issueDate: monthsAgo(10), expiryDate: monthsFromNow(26), certificateNumber: 'SVA-2025-9012', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland Training', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Medication_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medication_management', documentTypeDisplay: 'Safe Administration of Medication', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: monthsFromNow(30), certificateNumber: 'MED-2025-1234', courseName: 'Safe Administration of Medication', issuingOrganization: 'Healthcare Skills Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Fire_Safety_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_1, issueDate: monthsAgo(4), expiryDate: monthsFromNow(20), certificateNumber: 'FS-2025-8901', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'First_Aid_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'first_aid', documentTypeDisplay: 'First Aid / CPR Certificate', personName: CARER_1, issueDate: monthsAgo(5), expiryDate: monthsFromNow(19), certificateNumber: 'FA-2025-0123', courseName: 'Occupational First Aid', issuingOrganization: 'Irish Red Cross', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Infection_Control_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'infection_control', documentTypeDisplay: 'Infection Prevention & Control', personName: CARER_1, issueDate: monthsAgo(3), expiryDate: monthsFromNow(21), certificateNumber: 'IPC-2025-2345', courseName: 'Infection Prevention & Control', issuingOrganization: 'HSE Training', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  // Section 6
  { fileName: 'Insurance_Cormac_Ryan.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'insurance', documentTypeDisplay: 'Professional Indemnity Insurance', personName: CARER_1, issueDate: monthsAgo(4), expiryDate: monthsFromNow(8), certificateNumber: 'INS-2025-CR-789', courseName: null, issuingOrganization: 'Celtic Insurance Solutions', additionalNotes: 'Coverage: €6,500,000', rawExtraction: {}, confidence: 0.93 },
  // Section 7 (uses vehicle)
  { fileName: 'Driving_Licence_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'driving_licence', documentTypeDisplay: 'Irish Driving Licence', personName: CARER_1, issueDate: monthsAgo(24), expiryDate: monthsFromNow(96), certificateNumber: 'DL-IE-CR-2023', courseName: null, issuingOrganization: 'Road Safety Authority', additionalNotes: 'Category B — full licence', rawExtraction: {}, confidence: 0.97 },
  { fileName: 'Car_Insurance_Cormac_Ryan.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'car_insurance', documentTypeDisplay: 'Motor Insurance Certificate', personName: CARER_1, issueDate: monthsAgo(3), expiryDate: monthsFromNow(9), certificateNumber: 'MI-2025-CR-456', courseName: null, issuingOrganization: 'AXA Insurance', additionalNotes: 'Business use included', rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Car_Tax_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'car_tax', documentTypeDisplay: 'Motor Tax Disc', personName: CARER_1, issueDate: monthsAgo(2), expiryDate: monthsFromNow(10), certificateNumber: null, courseName: null, issuingOrganization: 'Motor Tax Office', additionalNotes: null, rawExtraction: {}, confidence: 0.91 },
  { fileName: 'NCT_Cormac_Ryan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'nct_cert', documentTypeDisplay: 'NCT Certificate', personName: CARER_1, issueDate: monthsAgo(6), expiryDate: monthsFromNow(18), certificateNumber: 'NCT-2025-CR', courseName: null, issuingOrganization: 'National Car Testing Service', additionalNotes: 'Pass — no advisories', rawExtraction: {}, confidence: 0.93 },
  // Section 8
  { fileName: 'Supervision_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'supervision_record', documentTypeDisplay: 'Supervision Record', personName: CARER_1, issueDate: monthsAgo(1), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Quarterly supervision — Q1 2026', rawExtraction: {}, confidence: 0.90 },
  { fileName: 'Performance_Review_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'performance_review', documentTypeDisplay: 'Annual Performance Review', personName: CARER_1, issueDate: monthsAgo(2), expiryDate: monthsFromNow(10), certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Exceeds expectations', rawExtraction: {}, confidence: 0.91 },
  // Section 9
  { fileName: 'Policy_Ack_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'policy_acknowledgement', documentTypeDisplay: 'Policy Acknowledgement', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'All policies signed', rawExtraction: {}, confidence: 0.92 },
  { fileName: 'Code_of_Conduct_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'code_of_conduct', documentTypeDisplay: 'Code of Conduct', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Confidentiality_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'confidentiality_agreement', documentTypeDisplay: 'Confidentiality Agreement', personName: CARER_1, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'GDPR compliant', rawExtraction: {}, confidence: 0.94 },
  // Section 10
  { fileName: 'CPD_Record_Cormac_Ryan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cpd_record', documentTypeDisplay: 'CPD Record', personName: CARER_1, issueDate: monthsAgo(1), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: '24 CPD hours logged', rawExtraction: {}, confidence: 0.89 },

  // =========================================================================
  // CARER 2: Mary Teresa Murphy — SUBSTANTIALLY COMPLIANT (YELLOW)
  // Provides dementia care, most docs present, one section with minor gap
  // =========================================================================
  // Section 1
  { fileName: 'CV_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Interview_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'interview_record', documentTypeDisplay: 'Interview Record', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.91 },
  { fileName: 'References_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'reference_check', documentTypeDisplay: 'Employment References', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'Two references verified', rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Contract_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: 'RAH-2023-MM-002', courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  { fileName: 'Job_Description_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'job_description', documentTypeDisplay: 'Job Description', personName: CARER_2, issueDate: monthsAgo(36), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Passport_Mary_Murphy.png', fileType: 'png', uploadedAt: new Date().toISOString(), documentType: 'identity_document', documentTypeDisplay: 'Irish Passport', personName: CARER_2, issueDate: monthsAgo(60), expiryDate: monthsFromNow(60), certificateNumber: 'PA9876543', courseName: null, issuingOrganization: 'Department of Foreign Affairs', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  // Section 2
  { fileName: 'Garda_Vetting_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: monthsFromNow(12), certificateNumber: 'NVB2024-IE-567234', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure', rawExtraction: {}, confidence: 0.98 },
  // Section 3
  { fileName: 'Medical_Fitness_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medical_fitness_cert', documentTypeDisplay: 'Medical Fitness Certificate', personName: CARER_2, issueDate: monthsAgo(10), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Dr. Conor McGrath, GP', additionalNotes: 'Fit for duties', rawExtraction: {}, confidence: 0.92 },
  // Section 4
  { fileName: 'Nursing_Degree_Mary_Murphy.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'nursing_degree', documentTypeDisplay: 'BSc (Hons) Nursing', personName: CARER_2, issueDate: monthsAgo(120), expiryDate: null, certificateNumber: 'UCC-BSN-2016-MM', courseName: 'BSc (Hons) General Nursing', issuingOrganization: 'University College Cork', additionalNotes: 'Equivalent qualification — exceeds QQI Level 5', rawExtraction: {}, confidence: 0.98 },
  { fileName: 'Training_Plan_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'training_plan', documentTypeDisplay: 'Individual Training Plan', personName: CARER_2, issueDate: monthsAgo(4), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.89 },
  { fileName: 'Competency_Mary_Murphy.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'competency_assessment', documentTypeDisplay: 'National Carer Competency Assessment', personName: CARER_2, issueDate: monthsAgo(4), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Handwritten — all competencies met', rawExtraction: {}, confidence: 0.87 },
  // Section 5
  { fileName: 'Manual_Handling_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'manual_handling', documentTypeDisplay: 'Manual Handling Certificate', personName: CARER_2, issueDate: monthsAgo(10), expiryDate: monthsFromNow(26), certificateNumber: 'MH-2025-IE-89012', courseName: 'Manual Handling & People Moving', issuingOrganization: 'National Safety Training Centre', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Safeguarding_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_2, issueDate: monthsAgo(14), expiryDate: monthsFromNow(22), certificateNumber: 'SVA-2025-3456', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland Training', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Medication_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medication_management', documentTypeDisplay: 'Safe Administration of Medication', personName: CARER_2, issueDate: monthsAgo(12), expiryDate: monthsFromNow(24), certificateNumber: 'MED-2025-2345', courseName: 'Safe Administration of Medication', issuingOrganization: 'Healthcare Skills Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Fire_Safety_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_2, issueDate: monthsAgo(10), expiryDate: monthsFromNow(14), certificateNumber: 'FS-2025-4567', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'First_Aid_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'first_aid', documentTypeDisplay: 'First Aid / CPR Certificate', personName: CARER_2, issueDate: monthsAgo(8), expiryDate: monthsFromNow(16), certificateNumber: 'FA-2025-7890', courseName: 'First Aid Responder', issuingOrganization: 'Irish Red Cross', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Infection_Control_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'infection_control', documentTypeDisplay: 'Infection Prevention & Control', personName: CARER_2, issueDate: monthsAgo(12), expiryDate: monthsFromNow(12), certificateNumber: 'IPC-2025-6789', courseName: 'Infection Prevention & Control', issuingOrganization: 'HSE Training', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Dementia_Care_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'dementia_care', documentTypeDisplay: 'Dementia Care Training', personName: CARER_2, issueDate: monthsAgo(8), expiryDate: monthsFromNow(28), certificateNumber: 'DC-2025-MM-001', courseName: 'Dementia Awareness & Care', issuingOrganization: 'Alzheimer Society of Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  // Section 6 — insurance
  { fileName: 'Insurance_Mary_Murphy.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'insurance', documentTypeDisplay: 'Professional Indemnity Insurance', personName: CARER_2, issueDate: monthsAgo(6), expiryDate: monthsFromNow(6), certificateNumber: 'INS-2025-MM-456', courseName: null, issuingOrganization: 'Allianz Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  // Section 8 — supervision present but NO performance review (the gap making her YELLOW)
  { fileName: 'Supervision_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'supervision_record', documentTypeDisplay: 'Supervision Record', personName: CARER_2, issueDate: monthsAgo(2), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Quarterly supervision — Q4 2025', rawExtraction: {}, confidence: 0.90 },
  // Section 9
  { fileName: 'Policy_Ack_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'policy_acknowledgement', documentTypeDisplay: 'Policy Acknowledgement', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.91 },
  { fileName: 'Code_of_Conduct_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'code_of_conduct', documentTypeDisplay: 'Code of Conduct', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.92 },
  { fileName: 'Confidentiality_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'confidentiality_agreement', documentTypeDisplay: 'Confidentiality Agreement', personName: CARER_2, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  // Section 10
  { fileName: 'CPD_Mary_Murphy.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cpd_record', documentTypeDisplay: 'CPD Record', personName: CARER_2, issueDate: monthsAgo(2), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: '30 CPD hours logged', rawExtraction: {}, confidence: 0.88 },

  // =========================================================================
  // CARER 3: Siobhan Marie Fitzgerald — PARTIALLY COMPLIANT (ORANGE)
  // Uses vehicle, provides childcare. Missing several docs, some expiring
  // =========================================================================
  // Section 1 (partial)
  { fileName: 'CV_Siobhan_Fitzgerald.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_3, issueDate: monthsAgo(14), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Contract_Siobhan_Fitzgerald.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_3, issueDate: monthsAgo(14), expiryDate: null, certificateNumber: 'RAH-2025-SF-003', courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  // Section 2
  { fileName: 'Garda_Vetting_Siobhan_Fitzgerald.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_3, issueDate: monthsAgo(30), expiryDate: daysFromNow(25), certificateNumber: 'NVB2023-IE-234567', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure — EXPIRING SOON', rawExtraction: {}, confidence: 0.98 },
  // Section 4
  { fileName: 'QQI_Siobhan_Fitzgerald.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'qqi_cert', documentTypeDisplay: 'QQI Level 5 Healthcare Support', personName: CARER_3, issueDate: monthsAgo(24), expiryDate: null, certificateNumber: 'QQI-5M4339-2024-SF', courseName: 'Healthcare Support (5M4339)', issuingOrganization: 'Quality and Qualifications Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  // Section 5 (partial — missing children_first, fire_safety expired)
  { fileName: 'Manual_Handling_Siobhan_Fitzgerald.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'manual_handling', documentTypeDisplay: 'Manual Handling Certificate', personName: CARER_3, issueDate: monthsAgo(20), expiryDate: monthsFromNow(16), certificateNumber: 'MH-2024-SF', courseName: 'Manual Handling', issuingOrganization: 'National Safety Training Centre', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Safeguarding_Siobhan_Fitzgerald.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_3, issueDate: monthsAgo(6), expiryDate: monthsFromNow(30), certificateNumber: 'SVA-2025-5678', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland Training', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Fire_Safety_Siobhan_EXPIRED.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_3, issueDate: monthsAgo(28), expiryDate: daysFromNow(-60), certificateNumber: 'FS-2023-SF', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: 'EXPIRED', rawExtraction: {}, confidence: 0.95 },
  { fileName: 'First_Aid_Siobhan_Fitzgerald.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'first_aid', documentTypeDisplay: 'First Aid / CPR Certificate', personName: CARER_3, issueDate: monthsAgo(10), expiryDate: monthsFromNow(14), certificateNumber: 'FA-2025-SF', courseName: 'First Aid', issuingOrganization: 'Order of Malta', additionalNotes: null, rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Medication_Siobhan_Fitzgerald.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'medication_management', documentTypeDisplay: 'Safe Administration of Medication', personName: CARER_3, issueDate: monthsAgo(8), expiryDate: monthsFromNow(28), certificateNumber: 'MED-2025-SF', courseName: 'SAM Training', issuingOrganization: 'Healthcare Skills Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.94 },
  // Section 7 (vehicle — missing car tax and NCT)
  { fileName: 'Driving_Licence_Siobhan.jpg', fileType: 'jpg', uploadedAt: new Date().toISOString(), documentType: 'driving_licence', documentTypeDisplay: 'Irish Driving Licence', personName: CARER_3, issueDate: monthsAgo(48), expiryDate: monthsFromNow(72), certificateNumber: 'DL-IE-SF-2022', courseName: null, issuingOrganization: 'Road Safety Authority', additionalNotes: null, rawExtraction: {}, confidence: 0.96 },
  { fileName: 'Car_Insurance_Siobhan.pdf', fileType: 'pdf', uploadedAt: new Date().toISOString(), documentType: 'car_insurance', documentTypeDisplay: 'Motor Insurance Certificate', personName: CARER_3, issueDate: monthsAgo(4), expiryDate: monthsFromNow(8), certificateNumber: 'MI-2025-SF', courseName: null, issuingOrganization: 'Zurich Insurance', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },

  // =========================================================================
  // CARER 4: Patricia Anne Brennan — NON-COMPLIANT (PURPLE)
  // Lived abroad (needs police clearance), missing many docs, expired certs
  // =========================================================================
  // Section 1 (minimal)
  { fileName: 'CV_Patricia_Brennan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_4, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: null, rawExtraction: {}, confidence: 0.93 },
  { fileName: 'Contract_Patricia_Brennan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'employment_contract', documentTypeDisplay: 'Contract of Employment', personName: CARER_4, issueDate: monthsAgo(12), expiryDate: null, certificateNumber: 'RAH-2025-PB-004', courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: null, rawExtraction: {}, confidence: 0.97 },
  // Section 2 (Garda vetting present but NO police clearance despite living abroad)
  { fileName: 'Garda_Vetting_Patricia_Brennan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'garda_vetting', documentTypeDisplay: 'Garda Vetting Disclosure', personName: CARER_4, issueDate: monthsAgo(18), expiryDate: monthsFromNow(18), certificateNumber: 'NVB2024-IE-392847', courseName: null, issuingOrganization: 'Garda National Vetting Bureau', additionalNotes: 'NIL Disclosure', rawExtraction: {}, confidence: 0.98 },
  // Section 5 (fire safety expired, missing several)
  { fileName: 'Fire_Safety_Patricia_EXPIRED.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'fire_safety', documentTypeDisplay: 'Fire Safety Training Certificate', personName: CARER_4, issueDate: monthsAgo(30), expiryDate: daysFromNow(-180), certificateNumber: 'FS-2023-7821', courseName: 'Fire Safety Awareness', issuingOrganization: 'Irish Fire Safety Training Council', additionalNotes: 'EXPIRED 6 months ago', rawExtraction: {}, confidence: 0.95 },
  { fileName: 'Safeguarding_Patricia_Brennan.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'safeguarding', documentTypeDisplay: 'Safeguarding Vulnerable Adults Training', personName: CARER_4, issueDate: monthsAgo(10), expiryDate: monthsFromNow(26), certificateNumber: 'SVA-2025-PB', courseName: 'Safeguarding Vulnerable Persons', issuingOrganization: 'Safeguarding Ireland Training', additionalNotes: null, rawExtraction: {}, confidence: 0.93 },

  // =========================================================================
  // CARER 5: Aoife Catherine Kelly — CRITICALLY NON-COMPLIANT (BLACK)
  // New starter — only CV and interview record
  // =========================================================================
  { fileName: 'CV_Aoife_Kelly.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'cv_resume', documentTypeDisplay: 'Curriculum Vitae', personName: CARER_5, issueDate: daysFromNow(-7), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: null, additionalNotes: 'New applicant — awaiting documents', rawExtraction: {}, confidence: 0.94 },
  { fileName: 'Interview_Aoife_Kelly.docx', fileType: 'docx', uploadedAt: new Date().toISOString(), documentType: 'interview_record', documentTypeDisplay: 'Interview Record', personName: CARER_5, issueDate: daysFromNow(-5), expiryDate: null, certificateNumber: null, courseName: null, issuingOrganization: 'Right at Home Ireland', additionalNotes: 'Interviewed — recommended subject to vetting and documentation', rawExtraction: {}, confidence: 0.92 },
];

/**
 * Load demo data into storage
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

  await logAuditEvent('DEMO_DATA_LOADED', 'HSE demo data loaded — 5 carers at different tiers', {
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
