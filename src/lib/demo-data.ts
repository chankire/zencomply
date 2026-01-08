import { ExtractedDocument } from '@/types';
import { addDocuments, clearStorage } from './storage';
import { calculateDocumentStatus } from './compliance-rules';
import { logAuditEvent } from './audit-log';

// Demo data matching the sample documents from the HIQA Audit Folder
// Updated for December 2025 timeframe
const DEMO_DOCUMENTS: Omit<ExtractedDocument, 'id' | 'status' | 'daysUntilExpiry'>[] = [
  // Sarah Marie O'Brien - INCOMPLETE (has 1 compliant doc but missing required docs)
  {
    fileName: '1_Garda_Vetting_Disclosure.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Sarah Marie O\'Brien',
    issueDate: '2024-11-15',
    expiryDate: '2027-11-15', // COMPLIANT - valid for 3 years
    certificateNumber: 'NVB2024-IE-457892',
    courseName: null,
    issuingOrganization: 'An Garda Síochána - Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure - No criminal record',
    rawExtraction: {},
    confidence: 0.98,
  },

  // Aoife Catherine Kelly - INCOMPLETE (has 1 compliant doc but missing required docs)
  {
    fileName: 'Manual_Handling_Aoife_Kelly.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'manual_handling',
    documentTypeDisplay: 'Manual Handling & People Handling Certificate',
    personName: 'Aoife Catherine Kelly',
    issueDate: '2025-08-10',
    expiryDate: '2028-08-10', // COMPLIANT
    certificateNumber: 'MH-2025-IE-78234',
    courseName: 'Manual Handling & People Moving',
    issuingOrganization: 'National Safety Training Centre',
    additionalNotes: 'Includes practical assessment',
    rawExtraction: {},
    confidence: 0.96,
  },

  // Patricia Anne Brennan - EXPIRED (has expired document)
  {
    fileName: 'Fire_Safety_Patricia_Brennan_EXPIRED.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'fire_safety',
    documentTypeDisplay: 'Fire Safety Training Certificate',
    personName: 'Patricia Anne Brennan',
    issueDate: '2023-03-12',
    expiryDate: '2025-03-12', // EXPIRED - clearly in the past
    certificateNumber: 'FS-2023-7821',
    courseName: 'Fire Safety Awareness & Emergency Response',
    issuingOrganization: 'Irish Fire Safety Training Council',
    additionalNotes: 'Includes Fire Warden certification',
    rawExtraction: {},
    confidence: 0.95,
  },
  {
    fileName: 'Garda_Vetting_Patricia_Brennan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Patricia Anne Brennan',
    issueDate: '2024-06-15',
    expiryDate: '2027-06-15', // COMPLIANT
    certificateNumber: 'NVB2024-IE-392847',
    courseName: null,
    issuingOrganization: 'Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure - No criminal record',
    rawExtraction: {},
    confidence: 0.98,
  },

  // Declan Patrick Walsh - INCOMPLETE (valid docs but missing required)
  {
    fileName: 'First_Aid_Declan_Walsh.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'first_aid',
    documentTypeDisplay: 'Occupational First Aid Certificate',
    personName: 'Declan Patrick Walsh',
    issueDate: '2025-06-08',
    expiryDate: '2027-06-08', // COMPLIANT
    certificateNumber: 'IRC-OFA-2025-4521',
    courseName: 'Occupational First Aid (OFA)',
    issuingOrganization: 'Irish Red Cross',
    additionalNotes: 'Includes AED/CPR certification',
    rawExtraction: {},
    confidence: 0.96,
  },

  // Niamh Catherine O'Reilly - EXPIRED (insurance expired)
  {
    fileName: 'Safeguarding_Niamh_OReilly.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'safeguarding',
    documentTypeDisplay: 'Safeguarding Vulnerable Adults Training',
    personName: "Niamh Catherine O'Reilly",
    issueDate: '2024-09-22',
    expiryDate: '2027-09-22', // COMPLIANT
    certificateNumber: 'SVA-2024-8934',
    courseName: 'Safeguarding Vulnerable Persons at Risk of Abuse',
    issuingOrganization: 'Safeguarding Ireland Training',
    additionalNotes: 'Level 2 certification',
    rawExtraction: {},
    confidence: 0.94,
  },
  {
    fileName: 'Insurance_Niamh_OReilly_EXPIRED.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'insurance',
    documentTypeDisplay: 'Professional Indemnity Insurance',
    personName: "Niamh Catherine O'Reilly",
    issueDate: '2024-07-01',
    expiryDate: '2025-06-30', // EXPIRED
    certificateNumber: 'CIS-HC-2024-78934',
    courseName: null,
    issuingOrganization: 'Celtic Insurance Solutions',
    additionalNotes: 'Coverage: €6,500,000',
    rawExtraction: {},
    confidence: 0.93,
  },

  // Thomas James Connolly - EXPIRING SOON (document expires within 30 days)
  {
    fileName: 'Medication_Thomas_Connolly.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'medication_management',
    documentTypeDisplay: 'Safe Administration of Medication Training',
    personName: 'Thomas James Connolly',
    issueDate: '2024-11-14',
    expiryDate: '2027-11-14', // COMPLIANT
    certificateNumber: 'MED-SAM-2024-6712',
    courseName: 'Safe Administration of Medication (SAM)',
    issuingOrganization: 'Healthcare Skills Ireland',
    additionalNotes: 'Level 5 QQI certified',
    rawExtraction: {},
    confidence: 0.95,
  },
  {
    fileName: 'Manual_Handling_Thomas_Connolly_EXPIRING.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'manual_handling',
    documentTypeDisplay: 'Manual Handling & People Handling Certificate',
    personName: 'Thomas James Connolly',
    issueDate: '2023-01-20',
    expiryDate: '2026-01-20', // EXPIRING SOON - within 30 days
    certificateNumber: 'MH-2023-IE-13567',
    courseName: 'Manual Handling & People Moving',
    issuingOrganization: 'National Safety Training Centre',
    additionalNotes: 'Includes practical assessment',
    rawExtraction: {},
    confidence: 0.96,
  },

  // Siobhan Marie Fitzgerald - EXPIRING SOON (Garda Vetting expires soon)
  {
    fileName: 'Garda_Vetting_Siobhan_Fitzgerald.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Siobhan Marie Fitzgerald',
    issueDate: '2023-02-01',
    expiryDate: '2026-02-01', // EXPIRING SOON - within 60 days
    certificateNumber: 'NVB2023-IE-234567',
    courseName: null,
    issuingOrganization: 'Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure',
    rawExtraction: {},
    confidence: 0.98,
  },
  {
    fileName: 'Safeguarding_Siobhan_Fitzgerald.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'safeguarding',
    documentTypeDisplay: 'Safeguarding Vulnerable Adults Training',
    personName: 'Siobhan Marie Fitzgerald',
    issueDate: '2025-06-15',
    expiryDate: '2028-06-15',
    certificateNumber: 'SVA-2025-5678',
    courseName: 'Safeguarding Vulnerable Persons',
    issuingOrganization: 'Safeguarding Ireland Training',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.94,
  },

  // Cormac Padraig Ryan - COMPLIANT (fully compliant carer)
  {
    fileName: 'Garda_Vetting_Cormac_Ryan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Cormac Padraig Ryan',
    issueDate: '2025-01-10',
    expiryDate: '2028-01-10',
    certificateNumber: 'NVB2025-IE-345678',
    courseName: null,
    issuingOrganization: 'Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure',
    rawExtraction: {},
    confidence: 0.98,
  },
  {
    fileName: 'Manual_Handling_Cormac_Ryan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'manual_handling',
    documentTypeDisplay: 'Manual Handling Certificate',
    personName: 'Cormac Padraig Ryan',
    issueDate: '2025-03-20',
    expiryDate: '2028-03-20',
    certificateNumber: 'MH-2025-IE-45678',
    courseName: 'Manual Handling & People Moving',
    issuingOrganization: 'National Safety Training Centre',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.96,
  },
  {
    fileName: 'Fire_Safety_Cormac_Ryan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'fire_safety',
    documentTypeDisplay: 'Fire Safety Training Certificate',
    personName: 'Cormac Padraig Ryan',
    issueDate: '2025-04-15',
    expiryDate: '2027-04-15',
    certificateNumber: 'FS-2025-8901',
    courseName: 'Fire Safety Awareness',
    issuingOrganization: 'Irish Fire Safety Training Council',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.96,
  },
  {
    fileName: 'Safeguarding_Cormac_Ryan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'safeguarding',
    documentTypeDisplay: 'Safeguarding Vulnerable Adults Training',
    personName: 'Cormac Padraig Ryan',
    issueDate: '2025-02-28',
    expiryDate: '2028-02-28',
    certificateNumber: 'SVA-2025-9012',
    courseName: 'Safeguarding Vulnerable Persons',
    issuingOrganization: 'Safeguarding Ireland Training',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.94,
  },
  {
    fileName: 'First_Aid_Cormac_Ryan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'first_aid',
    documentTypeDisplay: 'First Aid / CPR Certificate',
    personName: 'Cormac Padraig Ryan',
    issueDate: '2025-05-10',
    expiryDate: '2027-05-10',
    certificateNumber: 'FA-2025-0123',
    courseName: 'Occupational First Aid',
    issuingOrganization: 'Irish Red Cross',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.96,
  },
  {
    fileName: 'Medication_Cormac_Ryan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'medication_management',
    documentTypeDisplay: 'Safe Administration of Medication',
    personName: 'Cormac Padraig Ryan',
    issueDate: '2025-06-01',
    expiryDate: '2028-06-01',
    certificateNumber: 'MED-2025-1234',
    courseName: 'Safe Administration of Medication',
    issuingOrganization: 'Healthcare Skills Ireland',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.95,
  },
  {
    fileName: 'Infection_Control_Cormac_Ryan.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'infection_control',
    documentTypeDisplay: 'Infection Prevention & Control',
    personName: 'Cormac Padraig Ryan',
    issueDate: '2025-07-20',
    expiryDate: '2027-07-20',
    certificateNumber: 'IPC-2025-2345',
    courseName: 'Infection Prevention & Control',
    issuingOrganization: 'HSE Training',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.95,
  },

  // Eimear Rose Gallagher - INCOMPLETE (missing some required docs)
  {
    fileName: 'Garda_Vetting_Eimear_Gallagher.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Eimear Rose Gallagher',
    issueDate: '2024-08-20',
    expiryDate: '2027-08-20',
    certificateNumber: 'NVB2024-IE-456789',
    courseName: null,
    issuingOrganization: 'Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure',
    rawExtraction: {},
    confidence: 0.98,
  },
  {
    fileName: 'Fire_Safety_Eimear_Gallagher.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'fire_safety',
    documentTypeDisplay: 'Fire Safety Training Certificate',
    personName: 'Eimear Rose Gallagher',
    issueDate: '2025-09-10',
    expiryDate: '2027-09-10',
    certificateNumber: 'FS-2025-3456',
    courseName: 'Fire Safety Awareness',
    issuingOrganization: 'Irish Fire Safety Training Council',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.96,
  },

  // Mary Teresa Murphy - COMPLIANT (all required docs present and valid)
  {
    fileName: 'Garda_Vetting_Mary_Murphy.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Mary Teresa Murphy',
    issueDate: '2024-03-15',
    expiryDate: '2027-03-15',
    certificateNumber: 'NVB2024-IE-567234',
    courseName: null,
    issuingOrganization: 'Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure',
    rawExtraction: {},
    confidence: 0.98,
  },
  {
    fileName: 'Manual_Handling_Mary_Murphy.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'manual_handling',
    documentTypeDisplay: 'Manual Handling & People Handling Certificate',
    personName: 'Mary Teresa Murphy',
    issueDate: '2025-05-10',
    expiryDate: '2028-05-10',
    certificateNumber: 'MH-2025-IE-89012',
    courseName: 'Manual Handling & People Moving',
    issuingOrganization: 'National Safety Training Centre',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.95,
  },
  {
    fileName: 'Fire_Safety_Mary_Murphy.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'fire_safety',
    documentTypeDisplay: 'Fire Safety Training Certificate',
    personName: 'Mary Teresa Murphy',
    issueDate: '2025-02-20',
    expiryDate: '2027-02-20',
    certificateNumber: 'FS-2025-4567',
    courseName: 'Fire Safety Awareness',
    issuingOrganization: 'Irish Fire Safety Training Council',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.96,
  },
  {
    fileName: 'Safeguarding_Mary_Murphy.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'safeguarding',
    documentTypeDisplay: 'Safeguarding Vulnerable Adults Training',
    personName: 'Mary Teresa Murphy',
    issueDate: '2025-01-15',
    expiryDate: '2028-01-15',
    certificateNumber: 'SVA-2025-3456',
    courseName: 'Safeguarding Vulnerable Persons',
    issuingOrganization: 'Safeguarding Ireland Training',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.94,
  },
  {
    fileName: 'First_Aid_Mary_Murphy.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'first_aid',
    documentTypeDisplay: 'First Aid / CPR Certificate',
    personName: 'Mary Teresa Murphy',
    issueDate: '2025-06-01',
    expiryDate: '2027-06-01',
    certificateNumber: 'FA-2025-7890',
    courseName: 'First Aid Responder',
    issuingOrganization: 'Irish Red Cross',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.96,
  },
  {
    fileName: 'Medication_Mary_Murphy.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'medication_management',
    documentTypeDisplay: 'Safe Administration of Medication',
    personName: 'Mary Teresa Murphy',
    issueDate: '2025-04-10',
    expiryDate: '2028-04-10',
    certificateNumber: 'MED-2025-2345',
    courseName: 'Safe Administration of Medication',
    issuingOrganization: 'Healthcare Skills Ireland',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.95,
  },
  {
    fileName: 'Infection_Control_Mary_Murphy.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'infection_control',
    documentTypeDisplay: 'Infection Prevention & Control',
    personName: 'Mary Teresa Murphy',
    issueDate: '2025-03-05',
    expiryDate: '2027-03-05',
    certificateNumber: 'IPC-2025-6789',
    courseName: 'Infection Prevention & Control',
    issuingOrganization: 'HSE Training',
    additionalNotes: null,
    rawExtraction: {},
    confidence: 0.95,
  },
];

/**
 * Load demo data into storage
 */
export async function loadDemoData(): Promise<void> {
  // Clear existing data first
  await clearStorage();

  // Add calculated status to each document
  const documents: ExtractedDocument[] = DEMO_DOCUMENTS.map((doc, index) => {
    const { status, daysUntilExpiry } = calculateDocumentStatus(doc.expiryDate, 30);

    return {
      ...doc,
      id: `demo_${Date.now()}_${index}`,
      status,
      daysUntilExpiry,
    };
  });

  // Add to storage
  await addDocuments(documents);

  // Log demo data load
  await logAuditEvent('DEMO_DATA_LOADED', 'Demo data loaded into system', {
    details: {
      documentCount: documents.length,
      carerCount: new Set(documents.map(d => d.personName)).size,
    },
  });

  // Small delay for UX
  await new Promise(resolve => setTimeout(resolve, 500));
}

/**
 * Check if demo data matches current storage
 */
export function isDemoDataLoaded(): boolean {
  // Could be enhanced to check specific document IDs
  return true;
}
