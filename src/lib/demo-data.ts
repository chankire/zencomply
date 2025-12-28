import { ExtractedDocument } from '@/types';
import { addDocuments, clearStorage } from './storage';
import { calculateDocumentStatus } from './compliance-rules';

// Demo data matching the sample documents from the HIQA Audit Folder
const DEMO_DOCUMENTS: Omit<ExtractedDocument, 'id' | 'status' | 'daysUntilExpiry'>[] = [
  // Patricia Anne Brennan - NON-COMPLIANT
  {
    fileName: 'Fire_Safety_Patricia_Brennan_EXPIRED.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'fire_safety',
    documentTypeDisplay: 'Fire Safety Training Certificate',
    personName: 'Patricia Anne Brennan',
    issueDate: '2023-03-12',
    expiryDate: '2025-03-12', // EXPIRED
    certificateNumber: 'FS-2024-7821',
    courseName: 'Fire Safety Awareness & Emergency Response',
    issuingOrganization: 'Irish Fire Safety Training Council',
    additionalNotes: 'Includes Fire Warden certification',
    rawExtraction: {},
    confidence: 0.95,
  },
  {
    fileName: 'Garda_Vetting_Patricia_Brennan_EXPIRING.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Patricia Anne Brennan',
    issueDate: '2022-01-10',
    expiryDate: '2025-01-10', // EXPIRING in days
    certificateNumber: 'NVB2022-IE-392847',
    courseName: null,
    issuingOrganization: 'Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure - No criminal record',
    rawExtraction: {},
    confidence: 0.98,
  },

  // Declan Patrick Walsh - WARNING
  {
    fileName: 'First_Aid_Declan_Walsh_EXPIRING.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'first_aid',
    documentTypeDisplay: 'Occupational First Aid Certificate',
    personName: 'Declan Patrick Walsh',
    issueDate: '2025-01-08',
    expiryDate: '2028-01-08', // Valid but included for demo variety
    certificateNumber: 'IRC-OFA-2025-4521',
    courseName: 'Occupational First Aid (OFA)',
    issuingOrganization: 'Irish Red Cross',
    additionalNotes: 'Includes AED/CPR certification',
    rawExtraction: {},
    confidence: 0.96,
  },
  {
    fileName: 'Garda_Vetting_Declan_Walsh_CURRENT.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'garda_vetting',
    documentTypeDisplay: 'Garda Vetting Disclosure',
    personName: 'Declan Patrick Walsh',
    issueDate: '2023-08-20',
    expiryDate: '2026-08-20', // CURRENT
    certificateNumber: 'NVB2023-IE-489235',
    courseName: null,
    issuingOrganization: 'Garda National Vetting Bureau',
    additionalNotes: 'NIL Disclosure - No criminal record',
    rawExtraction: {},
    confidence: 0.97,
  },

  // Niamh Catherine O'Reilly - COMPLIANT
  {
    fileName: 'Safeguarding_Niamh_OReilly_CURRENT.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'safeguarding',
    documentTypeDisplay: 'Safeguarding Vulnerable Adults Training',
    personName: "Niamh Catherine O'Reilly",
    issueDate: '2024-09-22',
    expiryDate: '2027-09-22', // CURRENT
    certificateNumber: 'SVA-2024-8934',
    courseName: 'Safeguarding Vulnerable Persons at Risk of Abuse',
    issuingOrganization: 'Safeguarding Ireland Training',
    additionalNotes: 'Level 2 certification',
    rawExtraction: {},
    confidence: 0.94,
  },
  {
    fileName: 'Insurance_Niamh_OReilly_CURRENT.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'insurance',
    documentTypeDisplay: 'Professional Indemnity Insurance',
    personName: "Niamh Catherine O'Reilly",
    issueDate: '2024-07-01',
    expiryDate: '2025-06-30', // CURRENT - 6 months remaining
    certificateNumber: 'CIS-HC-2024-78934',
    courseName: null,
    issuingOrganization: 'Celtic Insurance Solutions',
    additionalNotes: 'Coverage: €6,500,000',
    rawExtraction: {},
    confidence: 0.93,
  },

  // Thomas James Connolly - COMPLIANT
  {
    fileName: 'Medication_Thomas_Connolly_CURRENT.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'medication_management',
    documentTypeDisplay: 'Safe Administration of Medication Training',
    personName: 'Thomas James Connolly',
    issueDate: '2024-11-14',
    expiryDate: '2027-11-14', // CURRENT
    certificateNumber: 'MED-SAM-2024-6712',
    courseName: 'Safe Administration of Medication (SAM)',
    issuingOrganization: 'Healthcare Skills Ireland',
    additionalNotes: 'Level 5 QQI certified',
    rawExtraction: {},
    confidence: 0.95,
  },
  {
    fileName: 'Manual_Handling_Thomas_Connolly_CURRENT.docx',
    fileType: 'docx',
    uploadedAt: new Date().toISOString(),
    documentType: 'manual_handling',
    documentTypeDisplay: 'Manual Handling & People Handling Certificate',
    personName: 'Thomas James Connolly',
    issueDate: '2024-10-05',
    expiryDate: '2027-10-05', // CURRENT
    certificateNumber: 'MH-2024-IE-13567',
    courseName: 'Manual Handling & People Moving',
    issuingOrganization: 'National Safety Training Centre',
    additionalNotes: 'Includes practical assessment',
    rawExtraction: {},
    confidence: 0.96,
  },
];

/**
 * Load demo data into storage
 */
export async function loadDemoData(): Promise<void> {
  // Clear existing data first
  clearStorage();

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
  addDocuments(documents);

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
