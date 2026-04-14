import Anthropic from '@anthropic-ai/sdk';
import { DocumentType, ExtractedDocument } from '@/types';
import { calculateDocumentStatus, getComplianceRule } from './compliance-rules';

// Fail fast with a clear message if key is missing
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY environment variable is not set');
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Data minimization: Limit text sent to Claude API (GDPR compliance)
const MAX_TEXT_LENGTH = 4000;

const EXTRACTION_PROMPT = `You are an expert document analyzer for Irish healthcare compliance, specifically for the HSE Audit Tool V3.5. Analyze this document and extract the following information.

DOCUMENT TYPES TO IDENTIFY (use exact type key):

SECTION 1 — Recruitment & Selection:
- cv_resume: CV, curriculum vitae, résumé
- interview_record: Interview notes, selection record, interview assessment
- reference_check: Reference letter, character reference, employment reference
- job_description: Job description, role specification, duties list
- employment_contract: Contract of employment, terms of employment, offer letter
- identity_document: Passport, national ID card, birth certificate

SECTION 2 — Garda Vetting & Police Clearance:
- garda_vetting: Garda Vetting Disclosure, National Vetting Bureau, NVB disclosure, vetting outcome
- police_clearance: International police clearance, criminal record check (non-Irish), DBS check (UK)

SECTION 3 — Health & Fitness:
- medical_fitness_cert: Medical fitness certificate, fit for work, pre-employment medical, health declaration
- occupational_health_assessment: Occupational health assessment, OH report

SECTION 4 — Qualifications & Registration:
- qqi_cert: QQI certificate, QQI Level 5, FETAC Level 5, Healthcare Support (5M4339), QQI Major Award
- equivalent_qualification: International nursing qualification, equivalent healthcare qualification
- nursing_degree: Nursing degree, BSc Nursing, diploma in nursing, NMBI registration
- training_certificate: General training certificate (if not matching a more specific type)
- training_plan: Individual training plan, training needs analysis, learning plan
- competency_assessment: National Carer Competency Assessment, competency checklist, skills assessment (often handwritten)

SECTION 5 — Mandatory Training:
- manual_handling: Manual Handling, People Moving, Patient Handling training
- safeguarding: Safeguarding Vulnerable Adults, Safeguarding Vulnerable Persons at Risk of Abuse, SVP training
- children_first: Children First training, child protection, Tusla Children First (Children First Act 2015)
- medication_management: Safe Administration of Medication, SAM training, medication management
- fire_safety: Fire Safety training, Fire Warden, fire extinguisher training
- first_aid: First Aid, CPR, AED, Occupational First Aid, cardiac first response
- infection_control: Infection Prevention & Control, IPC training, hand hygiene, PPE training
- dementia_care: Dementia Care training, dementia awareness, cognitive impairment care
- food_safety: Food Safety, food hygiene, HACCP training

SECTION 6 — Insurance:
- insurance: Professional indemnity insurance, employer liability, public liability

SECTION 7 — Vehicle & Driving:
- driving_licence: Driving licence, Ceadúnas Tiomána, driver's license, full Irish licence
- car_insurance: Motor insurance, car insurance certificate, certificate of insurance
- car_tax: Motor tax disc, car tax, vehicle tax, road tax
- nct_cert: NCT certificate, National Car Test, vehicle roadworthiness

SECTION 8 — Supervision:
- supervision_record: Supervision record, supervision meeting notes, 1:1 supervision
- performance_review: Annual performance review, appraisal, performance assessment
- probation_review: Probation review, end of probation assessment

SECTION 9 — Policies:
- policy_acknowledgement: Policy acknowledgement form, signed policies receipt
- code_of_conduct: Code of conduct, code of practice, professional standards
- confidentiality_agreement: Confidentiality agreement, NDA, data protection agreement

SECTION 10 — Ongoing:
- cpd_record: CPD record, continuing professional development log, training log
- incident_report: Incident report, accident report, near-miss report
- complaint_record: Complaint record, complaint investigation
- professional_registration: NMBI registration, CORU registration, professional body registration

- other: Any other document type not listed above

IRISH-SPECIFIC RECOGNITION HINTS:
- "National Vetting Bureau" or "An Garda Síochána" → garda_vetting
- "Ceadúnas Tiomána" → driving_licence
- "Road Tax" or "Motor Tax" → car_tax
- "GNIB" card or stamp → identity_document or police_clearance
- HSELand certificates → check course name (could be children_first, safeguarding, infection_control, etc.)
- "QQI" or "FETAC" or "5M4339" → qqi_cert
- "NMBI" → nursing_degree or professional_registration
- "CORU" → professional_registration
- "Tusla" → children_first
- "Safeguarding Ireland" → safeguarding
- National Safety Training Centre → manual_handling
- "Fit for work" or "Fit for duty" → medical_fitness_cert

EXTRACTION REQUIREMENTS:
1. Person Name: Full name of the certificate holder (the carer/employee)
2. Document Type: One of the exact type keys listed above
3. Issue Date: When the certificate was issued (format: YYYY-MM-DD)
4. Expiry Date: When the certificate expires (format: YYYY-MM-DD), if applicable
5. Certificate/Reference Number: Any unique identifier on the document
6. Course/Training Name: Specific course title if it's a training certificate
7. Issuing Organization: Name of the body that issued the document
8. Additional Notes: Any other relevant compliance information

Respond in JSON format ONLY (no markdown, no explanation, just raw JSON):
{
  "personName": "string",
  "documentType": "string (one of the type keys above)",
  "documentTypeDisplay": "string (human readable name)",
  "issueDate": "YYYY-MM-DD or null",
  "expiryDate": "YYYY-MM-DD or null",
  "certificateNumber": "string or null",
  "courseName": "string or null",
  "issuingOrganization": "string or null",
  "additionalNotes": "string or null",
  "confidence": 0.0-1.0,
  "fraudRiskLevel": "none or high",
  "fraudRiskFlags": []
}

DOCUMENT AUTHENTICITY:
Briefly assess if this document shows glaringly obvious signs of tampering or fraud:
- Fonts or formatting clearly inconsistent or mixed in suspicious ways
- Impossible dates (expiry before issue date, or issue date more than 1 year in the future)
- Issuing organisation name that clearly does not exist or is obviously misspelled
- Certificate number format completely wrong for the claimed issuer type
- Generic filler content with no specific personalisation

Only use "high" fraudRiskLevel if you are highly certain — multiple clear indicators required. When in doubt use "none". False positives are very harmful. Most documents should be "none".

IMPORTANT:
- Be precise with dates, converting any format to YYYY-MM-DD
- For Irish Garda Vetting, re-vetting is typically required every 3 years
- For training certs without explicit expiry, calculate from issue date using standard validity periods
- If a field is not visible or unclear, use null
- Include confidence score based on document clarity and your certainty
- fraudRiskLevel: "none" for normal documents, "high" only for glaringly obvious fraud
- fraudRiskFlags: empty array normally, specific observations only if fraudRiskLevel is "high"`;

function parseClaudeResponse(text: string): Record<string, unknown> {
  // Strip markdown code fences if present
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Could not extract JSON from Claude response');
  return JSON.parse(jsonMatch[0]);
}

function buildExtractedFields(extracted: Record<string, unknown>) {
  return {
    documentType: mapDocumentType(extracted.documentType as string),
    documentTypeDisplay: (extracted.documentTypeDisplay as string) || (extracted.documentType as string),
    personName: (extracted.personName as string) || 'Unknown',
    issueDate: (extracted.issueDate as string | null) || null,
    expiryDate: (extracted.expiryDate as string | null) || null,
    certificateNumber: (extracted.certificateNumber as string | null) || null,
    courseName: (extracted.courseName as string | null) || null,
    issuingOrganization: (extracted.issuingOrganization as string | null) || null,
    additionalNotes: (extracted.additionalNotes as string | null) || null,
    rawExtraction: extracted,
    confidence: (extracted.confidence as number) || 0.8,
    fraudRiskLevel: ((extracted.fraudRiskLevel as string) === 'high' ? 'high' : 'none') as 'none' | 'high',
    fraudRiskFlags: Array.isArray(extracted.fraudRiskFlags) ? (extracted.fraudRiskFlags as string[]) : [],
  };
}

/**
 * Analyze an image using Claude's vision capability (PNG/JPG)
 */
export async function analyzeDocument(
  base64Content: string,
  fileName: string,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif',
  carerNameHint?: string
): Promise<Omit<ExtractedDocument, 'id' | 'fileName' | 'fileType' | 'uploadedAt' | 'status' | 'daysUntilExpiry'>> {
  const hintNote = carerNameHint
    ? `\n\nCARER NAME HINT: The upload folder is named "${carerNameHint}". EXTRACTION PRIORITY: Always extract personName directly from the document content first — from printed name fields, signature blocks, certificate holder sections, or any text on the document. Only use this folder name as personName if the document contains absolutely no readable person name (field is blank, obscured, or entirely absent).`
    : '';
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mimeType, data: base64Content },
          },
          {
            type: 'text',
            text: `${EXTRACTION_PROMPT}${hintNote}\n\nFile name for context: ${fileName}`,
          },
        ],
      },
    ],
  });

  const textContent = response.content.find(block => block.type === 'text');
  if (!textContent || textContent.type !== 'text') throw new Error('No text response from Claude');

  const extracted = parseClaudeResponse(textContent.text);
  return buildExtractedFields(extracted);
}

/**
 * Analyze a PDF using Claude's native document API (best quality for PDFs)
 */
export async function analyzeDocumentPDF(
  base64Content: string,
  fileName: string,
  carerNameHint?: string
): Promise<Omit<ExtractedDocument, 'id' | 'fileName' | 'fileType' | 'uploadedAt' | 'status' | 'daysUntilExpiry'>> {
  const hintNote = carerNameHint
    ? `\n\nCARER NAME HINT: The upload folder is named "${carerNameHint}". EXTRACTION PRIORITY: Always extract personName directly from the document content first — from printed name fields, signature blocks, certificate holder sections, or any text on the document. Only use this folder name as personName if the document contains absolutely no readable person name (field is blank, obscured, or entirely absent).`
    : '';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const content: any[] = [
    {
      type: 'document',
      source: {
        type: 'base64',
        media_type: 'application/pdf',
        data: base64Content,
      },
    },
    {
      type: 'text',
      text: `${EXTRACTION_PROMPT}${hintNote}\n\nFile name for context: ${fileName}`,
    },
  ];

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [{ role: 'user', content }],
  });

  const textContent = response.content.find(block => block.type === 'text');
  if (!textContent || textContent.type !== 'text') throw new Error('No text response from Claude');

  const extracted = parseClaudeResponse(textContent.text);
  return buildExtractedFields(extracted);
}

/**
 * Analyze text content (for DOCX documents converted to text via mammoth)
 */
export async function analyzeDocumentText(
  textContent: string,
  fileName: string,
  carerNameHint?: string
): Promise<Omit<ExtractedDocument, 'id' | 'fileName' | 'fileType' | 'uploadedAt' | 'status' | 'daysUntilExpiry'>> {
  const hintNote = carerNameHint
    ? `\n\nCARER NAME HINT: The upload folder is named "${carerNameHint}". EXTRACTION PRIORITY: Always extract personName directly from the document content first — from printed name fields, signature blocks, certificate holder sections, or any text on the document. Only use this folder name as personName if the document contains absolutely no readable person name (field is blank, obscured, or entirely absent).`
    : '';
  let processedText = textContent;
  if (textContent.length > MAX_TEXT_LENGTH) {
    processedText = textContent.substring(0, MAX_TEXT_LENGTH);
  }

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `${EXTRACTION_PROMPT}${hintNote}\n\nFile name: ${fileName}\n\nDocument text content:\n\n${processedText}`,
      },
    ],
  });

  const responseText = response.content.find(block => block.type === 'text');
  if (!responseText || responseText.type !== 'text') throw new Error('No text response from Claude');

  const extracted = parseClaudeResponse(responseText.text);
  return buildExtractedFields(extracted);
}

/**
 * Map string to DocumentType enum
 */
function mapDocumentType(type: string): DocumentType {
  const normalized = type?.toLowerCase().replace(/[^a-z_]/g, '') || 'other';

  const typeMap: Record<string, DocumentType> = {
    cv_resume: 'cv_resume', cvresume: 'cv_resume', cv: 'cv_resume', resume: 'cv_resume',
    interview_record: 'interview_record', interviewrecord: 'interview_record', interview: 'interview_record',
    reference_check: 'reference_check', referencecheck: 'reference_check', reference: 'reference_check',
    job_description: 'job_description', jobdescription: 'job_description',
    employment_contract: 'employment_contract', employmentcontract: 'employment_contract', contract: 'employment_contract',
    identity_document: 'identity_document', identitydocument: 'identity_document', passport: 'identity_document', gnib: 'identity_document',
    garda_vetting: 'garda_vetting', gardavetting: 'garda_vetting', vetting: 'garda_vetting',
    police_clearance: 'police_clearance', policeclearance: 'police_clearance', dbs: 'police_clearance',
    medical_fitness_cert: 'medical_fitness_cert', medicalfitnesscert: 'medical_fitness_cert', medicalfitness: 'medical_fitness_cert', fitforwork: 'medical_fitness_cert',
    occupational_health_assessment: 'occupational_health_assessment', occupationalhealthassessment: 'occupational_health_assessment',
    qqi_cert: 'qqi_cert', qqicert: 'qqi_cert', qqi: 'qqi_cert', fetac: 'qqi_cert',
    equivalent_qualification: 'equivalent_qualification', equivalentqualification: 'equivalent_qualification',
    nursing_degree: 'nursing_degree', nursingdegree: 'nursing_degree',
    training_certificate: 'training_certificate', trainingcertificate: 'training_certificate', training: 'training_certificate',
    training_plan: 'training_plan', trainingplan: 'training_plan',
    competency_assessment: 'competency_assessment', competencyassessment: 'competency_assessment', competency: 'competency_assessment',
    manual_handling: 'manual_handling', manualhandling: 'manual_handling', peoplehandling: 'manual_handling',
    safeguarding: 'safeguarding',
    children_first: 'children_first', childrenfirst: 'children_first', childprotection: 'children_first',
    medication_management: 'medication_management', medicationmanagement: 'medication_management', medication: 'medication_management',
    fire_safety: 'fire_safety', firesafety: 'fire_safety', fire: 'fire_safety',
    first_aid: 'first_aid', firstaid: 'first_aid', cpr: 'first_aid',
    infection_control: 'infection_control', infectioncontrol: 'infection_control', infection: 'infection_control',
    dementia_care: 'dementia_care', dementiacare: 'dementia_care', dementia: 'dementia_care',
    food_safety: 'food_safety', foodsafety: 'food_safety', haccp: 'food_safety',
    insurance: 'insurance',
    driving_licence: 'driving_licence', drivinglicence: 'driving_licence', driverslicense: 'driving_licence',
    car_insurance: 'car_insurance', carinsurance: 'car_insurance', motorinsurance: 'car_insurance',
    car_tax: 'car_tax', cartax: 'car_tax', motortax: 'car_tax', roadtax: 'car_tax',
    nct_cert: 'nct_cert', nctcert: 'nct_cert', nct: 'nct_cert',
    supervision_record: 'supervision_record', supervisionrecord: 'supervision_record', supervision: 'supervision_record',
    performance_review: 'performance_review', performancereview: 'performance_review', appraisal: 'performance_review',
    probation_review: 'probation_review', probationreview: 'probation_review', probation: 'probation_review',
    policy_acknowledgement: 'policy_acknowledgement', policyacknowledgement: 'policy_acknowledgement',
    code_of_conduct: 'code_of_conduct', codeofconduct: 'code_of_conduct',
    confidentiality_agreement: 'confidentiality_agreement', confidentialityagreement: 'confidentiality_agreement', nda: 'confidentiality_agreement',
    cpd_record: 'cpd_record', cpdrecord: 'cpd_record', cpd: 'cpd_record',
    incident_report: 'incident_report', incidentreport: 'incident_report',
    complaint_record: 'complaint_record', complaintrecord: 'complaint_record',
    professional_registration: 'professional_registration', professionalregistration: 'professional_registration', registration: 'professional_registration', nmbi: 'professional_registration', coru: 'professional_registration',
  };

  return typeMap[normalized] || 'other';
}

/**
 * Create a complete ExtractedDocument with compliance status
 */
export function createExtractedDocument(
  extracted: Awaited<ReturnType<typeof analyzeDocument>>,
  fileName: string,
  fileType: 'pdf' | 'docx' | 'png' | 'jpg'
): ExtractedDocument {
  const rule = getComplianceRule(extracted.documentType);
  const { status, daysUntilExpiry } = calculateDocumentStatus(
    extracted.expiryDate,
    rule.warningThresholdDays
  );

  return {
    id: `doc_${Date.now()}_${globalThis.crypto.randomUUID().substring(0, 8)}`,
    fileName,
    fileType,
    uploadedAt: new Date().toISOString(),
    ...extracted,
    status,
    daysUntilExpiry,
  };
}
