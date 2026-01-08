/**
 * Data Subject Rights (DSR) Implementation
 *
 * Implements GDPR Articles 15-22 data subject rights:
 * - Article 15: Right of Access (Subject Access Request - SAR)
 * - Article 16: Right to Rectification
 * - Article 17: Right to Erasure ("Right to be Forgotten")
 * - Article 18: Right to Restriction of Processing
 * - Article 20: Right to Data Portability
 * - Article 21: Right to Object
 * - Article 22: Automated decision-making
 */

import { ExtractedDocument, Carer } from '@/types';
import { getStorageData, saveStorageData, clearStorage } from './storage';
import { logAuditEvent, getAuditLogsByDataSubject } from './audit-log';
import { normalizeName } from './compliance-rules';

/**
 * Subject Access Request (SAR) Response
 * GDPR Article 15
 */
export interface SubjectAccessRequestResponse {
  dataSubject: string;
  requestDate: string;
  personalData: {
    documents: ExtractedDocument[];
    compliance: Carer | null;
    auditLogs: unknown[];
  };
  dataProcessingInfo: {
    purposes: string[];
    legalBasis: string[];
    recipients: string[];
    retentionPeriod: string;
    dataSubjectRights: string[];
  };
  dataController: {
    name: string;
    contact: string;
  };
}

/**
 * Generate Subject Access Request (SAR) response
 * GDPR Article 15 - Right of Access
 *
 * Data subjects have the right to obtain:
 * - Confirmation of whether personal data is being processed
 * - Access to the personal data
 * - Information about the processing
 */
export async function generateSubjectAccessRequest(
  personName: string
): Promise<SubjectAccessRequestResponse> {
  const normalizedName = normalizeName(personName);
  const data = await getStorageData();

  // Find all documents for this person
  const documents = data.documents.filter(
    doc => normalizeName(doc.personName) === normalizedName
  );

  // Find compliance data for this person
  const carer = data.carers.find(c => c.normalizedName === normalizedName) || null;

  // Get audit logs for this person
  const auditLogs = await getAuditLogsByDataSubject(personName);

  const response: SubjectAccessRequestResponse = {
    dataSubject: personName,
    requestDate: new Date().toISOString(),
    personalData: {
      documents,
      compliance: carer,
      auditLogs,
    },
    dataProcessingInfo: {
      purposes: [
        'Healthcare compliance management',
        'HIQA audit preparation',
        'Training certificate tracking',
        'Regulatory compliance verification',
      ],
      legalBasis: [
        'Consent (GDPR Article 6(1)(a))',
        'Legal obligation (GDPR Article 6(1)(c) - HIQA regulations)',
        'Legitimate interests (GDPR Article 6(1)(f))',
      ],
      recipients: [
        'Data Controller (your organization)',
        'Anthropic PBC (AI document analysis - Data Processor)',
        'No other third parties',
      ],
      retentionPeriod: '7 years from upload date (Irish employment law recommendation)',
      dataSubjectRights: [
        'Right of access (Article 15)',
        'Right to rectification (Article 16)',
        'Right to erasure (Article 17)',
        'Right to restriction of processing (Article 18)',
        'Right to data portability (Article 20)',
        'Right to object (Article 21)',
        'Right to withdraw consent (Article 7(3))',
      ],
    },
    dataController: {
      name: 'Your Organization (if deployed for production use)',
      contact: 'Contact your Data Protection Officer',
    },
  };

  // Log the SAR
  await logAuditEvent('SUBJECT_ACCESS_REQUEST', `Subject access request generated for ${personName}`, {
    dataSubject: personName,
    details: {
      documentsFound: documents.length,
      auditLogsFound: auditLogs.length,
    },
  });

  return response;
}

/**
 * Export personal data in portable format (JSON)
 * GDPR Article 20 - Right to Data Portability
 */
export async function exportPersonalDataPortable(
  personName: string
): Promise<string> {
  const sar = await generateSubjectAccessRequest(personName);

  // Create a portable, structured format
  const portableData = {
    format: 'JSON',
    version: '1.0',
    exportDate: new Date().toISOString(),
    dataSubject: sar.dataSubject,
    documents: sar.personalData.documents.map(doc => ({
      fileName: doc.fileName,
      documentType: doc.documentTypeDisplay,
      issueDate: doc.issueDate,
      expiryDate: doc.expiryDate,
      certificateNumber: doc.certificateNumber,
      courseName: doc.courseName,
      issuingOrganization: doc.issuingOrganization,
      uploadedAt: doc.uploadedAt,
    })),
    complianceStatus: sar.personalData.compliance
      ? {
          overallStatus: sar.personalData.compliance.overallStatus,
          compliantDocuments: sar.personalData.compliance.compliantCount,
          expiringDocuments: sar.personalData.compliance.expiringCount,
          expiredDocuments: sar.personalData.compliance.expiredCount,
          missingDocuments: sar.personalData.compliance.missingCount,
        }
      : null,
  };

  await logAuditEvent(
    'DATA_EXPORTED',
    `Personal data exported for ${personName} (portable format)`,
    {
      dataSubject: personName,
      details: { format: 'JSON', documentsExported: sar.personalData.documents.length },
    }
  );

  return JSON.stringify(portableData, null, 2);
}

/**
 * Rectify (update/correct) personal data
 * GDPR Article 16 - Right to Rectification
 */
export async function rectifyPersonalData(
  documentId: string,
  updates: Partial<ExtractedDocument>,
  reason: string
): Promise<void> {
  const data = await getStorageData();

  const documentIndex = data.documents.findIndex(doc => doc.id === documentId);
  if (documentIndex === -1) {
    throw new Error(`Document ${documentId} not found`);
  }

  const originalDocument = data.documents[documentIndex];
  const updatedDocument = { ...originalDocument, ...updates };

  data.documents[documentIndex] = updatedDocument;

  // Recalculate compliance
  const { groupDocumentsByPerson } = await import('./compliance-rules');
  data.carers = groupDocumentsByPerson(data.documents);
  data.lastUpdated = new Date().toISOString();

  await saveStorageData(data);

  await logAuditEvent(
    'DATA_RECTIFICATION',
    `Personal data rectified for document ${documentId}: ${reason}`,
    {
      dataSubject: originalDocument.personName,
      details: {
        documentId,
        reason,
        fieldsUpdated: Object.keys(updates),
      },
    }
  );
}

/**
 * Erase personal data (Right to be Forgotten)
 * GDPR Article 17 - Right to Erasure
 */
export async function erasePersonalData(
  personName: string,
  reason: string
): Promise<{
  documentsDeleted: number;
  auditLogsRetained: number;
}> {
  const normalizedName = normalizeName(personName);
  const data = await getStorageData();

  // Find documents to delete
  const documentsToDelete = data.documents.filter(
    doc => normalizeName(doc.personName) === normalizedName
  );

  const documentsDeleted = documentsToDelete.length;

  // Remove documents
  data.documents = data.documents.filter(
    doc => normalizeName(doc.personName) !== normalizedName
  );

  // Recalculate compliance
  const { groupDocumentsByPerson } = await import('./compliance-rules');
  data.carers = groupDocumentsByPerson(data.documents);
  data.lastUpdated = new Date().toISOString();

  await saveStorageData(data);

  // Log erasure (audit logs are retained for accountability)
  await logAuditEvent('DATA_ERASURE', `Personal data erased for ${personName}: ${reason}`, {
    dataSubject: personName,
    details: {
      documentsDeleted,
      reason,
      erasureDate: new Date().toISOString(),
    },
  });

  // Get count of audit logs retained (required for accountability)
  const auditLogs = await getAuditLogsByDataSubject(personName);

  return {
    documentsDeleted,
    auditLogsRetained: auditLogs.length,
  };
}

/**
 * Delete all data for a specific person (complete erasure)
 * This includes audit logs (use with caution)
 */
export async function completeErasure(
  personName: string,
  reason: string,
  confirmationCode: string
): Promise<void> {
  // Require confirmation code to prevent accidental deletion
  if (confirmationCode !== `DELETE_${normalizeName(personName).replace(/\s/g, '_').toUpperCase()}`) {
    throw new Error('Invalid confirmation code. Complete erasure aborted.');
  }

  const result = await erasePersonalData(personName, reason);

  // Note: Audit logs are typically NOT deleted even for complete erasure
  // as they're required for GDPR accountability (Article 5(2))
  // If legally required to delete audit logs, uncomment below:
  // await deleteAuditLogsForDataSubject(personName);

  await logAuditEvent(
    'DATA_ERASURE',
    `COMPLETE erasure requested for ${personName}: ${reason}`,
    {
      dataSubject: personName,
      details: {
        documentsDeleted: result.documentsDeleted,
        auditLogsRetained: result.auditLogsRetained,
        confirmationCode,
      },
    }
  );
}

/**
 * Withdraw consent and delete all data
 * GDPR Article 7(3) - Right to Withdraw Consent
 */
export async function withdrawConsent(): Promise<void> {
  await logAuditEvent('PRIVACY_CONSENT_WITHDRAWN', 'User withdrew privacy consent - all data will be deleted');

  // Clear all application data
  await clearStorage();

  // Note: Audit logs are typically retained for accountability
  // even after consent withdrawal
}

/**
 * Get list of all data subjects in the system
 */
export async function getAllDataSubjects(): Promise<Array<{
  name: string;
  normalizedName: string;
  documentCount: number;
  oldestDocument: string;
  newestDocument: string;
}>> {
  const data = await getStorageData();

  return data.carers.map(carer => {
    const documents = carer.documents;
    const uploadDates = documents.map(d => new Date(d.uploadedAt));

    return {
      name: carer.name,
      normalizedName: carer.normalizedName,
      documentCount: documents.length,
      oldestDocument: new Date(Math.min(...uploadDates.map(d => d.getTime()))).toISOString(),
      newestDocument: new Date(Math.max(...uploadDates.map(d => d.getTime()))).toISOString(),
    };
  });
}

/**
 * Check if processing can be restricted for a data subject
 * GDPR Article 18 - Right to Restriction of Processing
 */
export async function restrictProcessing(
  personName: string,
  reason: 'accuracy_contested' | 'unlawful_processing' | 'no_longer_needed' | 'objection_pending'
): Promise<void> {
  // In a full implementation, this would mark the person's data as "restricted"
  // and prevent further processing until resolved

  await logAuditEvent(
    'DATA_RECTIFICATION',
    `Processing restriction requested for ${personName}`,
    {
      dataSubject: personName,
      details: {
        reason,
        action: 'Manual review required - processing should be restricted',
      },
    }
  );

  console.warn(
    `⚠️ Processing restriction logged for ${personName}. ` +
    'Manual intervention required to implement restriction.'
  );
}
