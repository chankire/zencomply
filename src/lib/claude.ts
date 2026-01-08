import Anthropic from '@anthropic-ai/sdk';
import { DocumentType, ExtractedDocument } from '@/types';
import { calculateDocumentStatus, getComplianceRule } from './compliance-rules';

// Initialize Anthropic client - will use ANTHROPIC_API_KEY env variable
const anthropic = new Anthropic();

// Data minimization: Limit text sent to Claude API (GDPR compliance)
const MAX_TEXT_LENGTH = 4000; // characters

const EXTRACTION_PROMPT = `You are an expert document analyzer for Irish healthcare compliance. Analyze this document and extract the following information.

DOCUMENT TYPES TO IDENTIFY:
- garda_vetting: Garda Vetting Disclosure / National Vetting Bureau
- training_certificate: General training certificates
- insurance: Professional indemnity / liability insurance
- professional_registration: NMBI, CORU, or other professional body registration
- safeguarding: Safeguarding Vulnerable Adults training
- manual_handling: Manual Handling / People Moving training
- medication_management: Safe Administration of Medication training
- fire_safety: Fire Safety / Fire Warden training
- first_aid: First Aid / CPR / AED training
- infection_control: Infection Prevention & Control training
- other: Any other document type

EXTRACTION REQUIREMENTS:
1. Person Name: Full name of the certificate holder (the carer/employee)
2. Document Type: One of the types listed above
3. Issue Date: When the certificate was issued (format: YYYY-MM-DD)
4. Expiry Date: When the certificate expires (format: YYYY-MM-DD), if applicable
5. Certificate/Reference Number: Any unique identifier on the document
6. Course/Training Name: Specific course title if it's a training certificate
7. Issuing Organization: Name of the body that issued the document
8. Additional Notes: Any other relevant compliance information

Respond in JSON format ONLY:
{
  "personName": "string",
  "documentType": "string (one of the types above)",
  "documentTypeDisplay": "string (human readable name)",
  "issueDate": "YYYY-MM-DD or null",
  "expiryDate": "YYYY-MM-DD or null",
  "certificateNumber": "string or null",
  "courseName": "string or null",
  "issuingOrganization": "string or null",
  "additionalNotes": "string or null",
  "confidence": 0.0-1.0
}

IMPORTANT:
- Be precise with dates, converting any format to YYYY-MM-DD
- For Irish Garda Vetting, note that re-vetting is typically required every 3 years
- If a field is not visible or unclear, use null
- Include confidence score based on document clarity`;

/**
 * Analyze a document using Claude's vision capability
 */
export async function analyzeDocument(
  base64Content: string,
  fileName: string,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'
): Promise<Omit<ExtractedDocument, 'id' | 'fileName' | 'fileType' | 'uploadedAt' | 'status' | 'daysUntilExpiry'>> {
  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514' as const,
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType,
                data: base64Content,
              },
            },
            {
              type: 'text',
              text: `${EXTRACTION_PROMPT}\n\nFile name for context: ${fileName}`,
            },
          ],
        },
      ],
    });

    // Extract the text content from the response
    const textContent = response.content.find(block => block.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text response from Claude');
    }

    // Parse JSON from response
    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not extract JSON from response');
    }

    const extracted = JSON.parse(jsonMatch[0]);

    return {
      documentType: mapDocumentType(extracted.documentType),
      documentTypeDisplay: extracted.documentTypeDisplay || extracted.documentType,
      personName: extracted.personName || 'Unknown',
      issueDate: extracted.issueDate,
      expiryDate: extracted.expiryDate,
      certificateNumber: extracted.certificateNumber,
      courseName: extracted.courseName,
      issuingOrganization: extracted.issuingOrganization,
      additionalNotes: extracted.additionalNotes,
      rawExtraction: extracted,
      confidence: extracted.confidence || 0.8,
    };
  } catch (error) {
    console.error('Claude analysis error:', error);
    throw error;
  }
}

/**
 * Analyze text content (for DOCX documents converted to text)
 */
export async function analyzeDocumentText(
  textContent: string,
  fileName: string
): Promise<Omit<ExtractedDocument, 'id' | 'fileName' | 'fileType' | 'uploadedAt' | 'status' | 'daysUntilExpiry'>> {
  try {
    // Data minimization: Truncate text to reduce data sent to third-party processor
    let processedText = textContent;
    if (textContent.length > MAX_TEXT_LENGTH) {
      processedText = textContent.substring(0, MAX_TEXT_LENGTH);
      console.warn(`⚠️ Document text truncated from ${textContent.length} to ${MAX_TEXT_LENGTH} characters (data minimization)`);
    }

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514' as const,
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `${EXTRACTION_PROMPT}\n\nFile name: ${fileName}\n\nDocument text content:\n\n${processedText}`,
        },
      ],
    });

    // Extract the text content from the response
    const responseText = response.content.find(block => block.type === 'text');
    if (!responseText || responseText.type !== 'text') {
      throw new Error('No text response from Claude');
    }

    // Parse JSON from response
    const jsonMatch = responseText.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not extract JSON from response');
    }

    const extracted = JSON.parse(jsonMatch[0]);

    return {
      documentType: mapDocumentType(extracted.documentType),
      documentTypeDisplay: extracted.documentTypeDisplay || extracted.documentType,
      personName: extracted.personName || 'Unknown',
      issueDate: extracted.issueDate,
      expiryDate: extracted.expiryDate,
      certificateNumber: extracted.certificateNumber,
      courseName: extracted.courseName,
      issuingOrganization: extracted.issuingOrganization,
      additionalNotes: extracted.additionalNotes,
      rawExtraction: extracted,
      confidence: extracted.confidence || 0.8,
    };
  } catch (error) {
    console.error('Claude analysis error:', error);
    throw error;
  }
}

/**
 * Map string to DocumentType enum
 */
function mapDocumentType(type: string): DocumentType {
  const normalized = type?.toLowerCase().replace(/[^a-z_]/g, '') || 'other';

  const typeMap: Record<string, DocumentType> = {
    garda_vetting: 'garda_vetting',
    gardavetting: 'garda_vetting',
    vetting: 'garda_vetting',
    training_certificate: 'training_certificate',
    trainingcertificate: 'training_certificate',
    training: 'training_certificate',
    insurance: 'insurance',
    professional_registration: 'professional_registration',
    professionalregistration: 'professional_registration',
    registration: 'professional_registration',
    safeguarding: 'safeguarding',
    manual_handling: 'manual_handling',
    manualhandling: 'manual_handling',
    peoplehandling: 'manual_handling',
    medication_management: 'medication_management',
    medicationmanagement: 'medication_management',
    medication: 'medication_management',
    fire_safety: 'fire_safety',
    firesafety: 'fire_safety',
    fire: 'fire_safety',
    first_aid: 'first_aid',
    firstaid: 'first_aid',
    cpr: 'first_aid',
    infection_control: 'infection_control',
    infectioncontrol: 'infection_control',
    infection: 'infection_control',
  };

  return typeMap[normalized] || 'other';
}

/**
 * Create a complete ExtractedDocument with compliance status
 */
export function createExtractedDocument(
  extracted: Awaited<ReturnType<typeof analyzeDocument>>,
  fileName: string,
  fileType: 'pdf' | 'docx'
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
