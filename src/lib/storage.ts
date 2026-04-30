import { StorageData, ExtractedDocument, Carer, CorrectiveAction } from '@/types';
import { groupDocumentsByPerson, generateCorrectiveActions } from './compliance-rules';
import { encryptData, decryptData, isEncryptionAvailable } from './encryption';
import { logAuditEvent } from './audit-log';
import { getDemoCarerConditions } from './demo-data';
import { getCurrentUser } from './demo-auth';
import { lookupCanonical, addLearnedMerge } from './learned-merges';

const STORAGE_VERSION = '2.0.0';

/**
 * Returns localStorage keys scoped to the current user.
 * Demo admin → legacy keys (preserves existing demo data).
 * Registered users → email-namespaced keys (data isolation per account).
 */
function getStorageKeys(): { dataKey: string; encryptedFlag: string } {
  if (typeof window === 'undefined') {
    return { dataKey: 'auditready_data', encryptedFlag: 'auditready_encrypted' };
  }
  const user = getCurrentUser();
  if (!user || user.isDemo) {
    return { dataKey: 'auditready_data', encryptedFlag: 'auditready_encrypted' };
  }
  const safeEmail = user.email.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return {
    dataKey: `zencomplyai_data_${safeEmail}`,
    encryptedFlag: `zencomplyai_enc_${safeEmail}`,
  };
}

/**
 * Get all data from localStorage (with decryption)
 */
export async function getStorageData(): Promise<StorageData> {
  if (typeof window === 'undefined') {
    return createEmptyStorage();
  }

  try {
    const { dataKey, encryptedFlag } = getStorageKeys();
    const rawData = localStorage.getItem(dataKey);
    if (!rawData) {
      return createEmptyStorage();
    }

    const isEncrypted = localStorage.getItem(encryptedFlag) === 'true';

    let jsonData: string;
    if (isEncrypted && isEncryptionAvailable()) {
      try {
        jsonData = await decryptData(rawData);
      } catch {
        console.error('Failed to decrypt data');
        return createEmptyStorage();
      }
    } else {
      jsonData = rawData;
    }

    const parsed = JSON.parse(jsonData) as StorageData;

    // Migration: add correctiveActions if missing
    if (!parsed.correctiveActions) {
      parsed.correctiveActions = [];
    }

    return parsed;
  } catch (error) {
    console.error('Failed to parse storage data:', error);
    return createEmptyStorage();
  }
}

/**
 * Save data to localStorage (with encryption)
 */
export async function saveStorageData(data: StorageData): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const { dataKey, encryptedFlag } = getStorageKeys();
    const jsonData = JSON.stringify(data);

    let dataToStore: string;
    if (isEncryptionAvailable()) {
      dataToStore = await encryptData(jsonData);
      localStorage.setItem(encryptedFlag, 'true');
    } else {
      console.warn('Encryption not available — storing data unencrypted');
      dataToStore = jsonData;
      localStorage.setItem(encryptedFlag, 'false');
    }

    localStorage.setItem(dataKey, dataToStore);
  } catch (error) {
    console.error('Failed to save storage data:', error);
    throw new Error('Failed to save data. Storage may be full.');
  }
}

/**
 * Add documents and recalculate carers + corrective actions
 */
export async function addDocuments(documents: ExtractedDocument[]): Promise<StorageData> {
  const current = await getStorageData();

  // Apply learned name equivalences: if Claude extracted a name we've seen
  // before (confirmed via Smart Merge), auto-tag with the canonical name.
  // This is how the system "learns" from past merge confirmations.
  const resolvedDocuments = documents.map(doc => {
    if (doc.carerNameHint) return doc; // already has an explicit override — don't touch
    const canonical = lookupCanonical(doc.personName);
    if (canonical) {
      return { ...doc, carerNameHint: canonical };
    }
    return doc;
  });

  const allDocuments = [...current.documents, ...resolvedDocuments];

  // Use demo conditions if available
  const conditionsMap = getDemoCarerConditions();
  const carers = groupDocumentsByPerson(allDocuments, conditionsMap);

  // Auto-generate corrective actions from gaps
  const correctiveActions: CorrectiveAction[] = [];
  carers.forEach(carer => {
    correctiveActions.push(...generateCorrectiveActions(carer));
  });

  const newData: StorageData = {
    documents: allDocuments,
    carers,
    correctiveActions,
    lastUpdated: new Date().toISOString(),
    version: STORAGE_VERSION,
  };

  await saveStorageData(newData);

  for (const doc of documents) {
    await logAuditEvent('DOCUMENT_UPLOADED', `Document uploaded: ${doc.fileName}`, {
      dataSubject: doc.personName,
      details: {
        fileName: doc.fileName,
        documentType: doc.documentTypeDisplay,
        uploadedAt: doc.uploadedAt,
      },
    });
  }

  return newData;
}

/**
 * Get all documents
 */
export async function getDocuments(): Promise<ExtractedDocument[]> {
  const data = await getStorageData();
  return data.documents;
}

/**
 * Get all carers with compliance data
 */
export async function getCarers(): Promise<Carer[]> {
  const data = await getStorageData();
  return data.carers;
}

/**
 * Get a single carer by ID
 */
export async function getCarerById(id: string): Promise<Carer | undefined> {
  const data = await getStorageData();
  return data.carers.find(c => c.id === id);
}

/**
 * Get all corrective actions
 */
export async function getCorrectiveActions(): Promise<CorrectiveAction[]> {
  const data = await getStorageData();
  return data.correctiveActions;
}

/**
 * Update a corrective action status
 */
export async function updateCorrectiveAction(
  id: string,
  updates: Partial<Pick<CorrectiveAction, 'status' | 'assignedTo' | 'deadline' | 'notes'>>
): Promise<void> {
  const data = await getStorageData();
  const action = data.correctiveActions.find(a => a.id === id);
  if (!action) return;

  Object.assign(action, updates, { updatedAt: new Date().toISOString() });
  if (updates.status === 'resolved') {
    action.resolvedAt = new Date().toISOString();
  }

  await saveStorageData(data);
}

/**
 * Delete a single carer and all their documents, then recalculate
 */
export async function deleteCarer(carerId: string): Promise<StorageData> {
  const data = await getStorageData();
  const carer = data.carers.find(c => c.id === carerId);
  if (!carer) return data;

  // Remove all documents that belong to this carer
  const carerDocIds = new Set(carer.documents.map(d => d.id));
  const remainingDocs = data.documents.filter(d => !carerDocIds.has(d.id));

  // Recalculate carers and corrective actions from remaining documents
  const conditionsMap = getDemoCarerConditions();
  const newCarers = groupDocumentsByPerson(remainingDocs, conditionsMap);
  const correctiveActions: CorrectiveAction[] = [];
  newCarers.forEach(c => correctiveActions.push(...generateCorrectiveActions(c)));

  const newData: StorageData = {
    documents: remainingDocs,
    carers: newCarers,
    correctiveActions,
    lastUpdated: new Date().toISOString(),
    version: STORAGE_VERSION,
  };

  await saveStorageData(newData);
  await logAuditEvent('CARER_DELETED', `Carer deleted: ${carer.name}`, {
    details: { carerId, carerName: carer.name, documentCount: carer.documents.length },
  });

  return newData;
}

/**
 * Clear all stored data
 */
export async function clearStorage(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const { dataKey, encryptedFlag } = getStorageKeys();
    await logAuditEvent('DATA_CLEARED', 'All application data cleared by user');
    localStorage.removeItem(dataKey);
    localStorage.removeItem(encryptedFlag);
  } catch (error) {
    console.error('Failed to clear storage:', error);
  }
}

/**
 * Check if data is loaded
 */
export async function hasDemoData(): Promise<boolean> {
  const data = await getStorageData();
  return data.documents.length > 0;
}

/**
 * Merge multiple carer cards into one canonical carer.
 *
 * All documents belonging to the merging carers are re-tagged with the
 * canonical name as their carerNameHint, so groupDocumentsByPerson will
 * unite them under a single carer card going forward.
 *
 * Also records the confirmed name equivalences so future uploads of the
 * same carer are automatically grouped without user intervention.
 */
export async function mergeCarers(
  canonicalName: string,
  carerIds: string[]
): Promise<StorageData> {
  const data = await getStorageData();

  // Collect all documents belonging to the merging carers
  const mergingCarers = data.carers.filter(c => carerIds.includes(c.id));
  if (mergingCarers.length === 0) return data;

  const mergingDocIds = new Set(mergingCarers.flatMap(c => c.documents.map(d => d.id)));

  // Collect all unique extracted person names for learning
  const allExtractedNames = [
    ...new Set(
      mergingCarers.flatMap(c => [
        c.name,
        ...c.documents.map(d => d.personName).filter(Boolean),
      ])
    ),
  ];

  // Re-tag all merging documents with the canonical name
  const updatedDocuments = data.documents.map(doc =>
    mergingDocIds.has(doc.id)
      ? { ...doc, carerNameHint: canonicalName }
      : doc
  );

  // Regroup and regenerate corrective actions
  const conditionsMap = getDemoCarerConditions();
  const newCarers = groupDocumentsByPerson(updatedDocuments, conditionsMap);
  const correctiveActions: CorrectiveAction[] = [];
  newCarers.forEach(c => correctiveActions.push(...generateCorrectiveActions(c)));

  const newData: StorageData = {
    documents: updatedDocuments,
    carers: newCarers,
    correctiveActions,
    lastUpdated: new Date().toISOString(),
    version: STORAGE_VERSION,
  };

  await saveStorageData(newData);

  // Persist the confirmed name equivalences — future uploads auto-grouped
  addLearnedMerge(canonicalName, allExtractedNames);

  await logAuditEvent(
    'CARER_MERGED',
    `Merged ${carerIds.length} duplicate carer records into: ${canonicalName}`,
    {
      details: {
        canonicalName,
        mergedCarerIds: carerIds,
        mergedCarerNames: mergingCarers.map(c => c.name),
        documentCount: mergingDocIds.size,
        learnedVariants: allExtractedNames.length,
      },
    }
  );

  return newData;
}

function createEmptyStorage(): StorageData {
  return {
    documents: [],
    carers: [],
    correctiveActions: [],
    lastUpdated: new Date().toISOString(),
    version: STORAGE_VERSION,
  };
}

/**
 * Export data for backup/debugging (decrypted)
 */
export async function exportStorageData(): Promise<string> {
  const data = await getStorageData();

  await logAuditEvent('DATA_EXPORTED', 'Application data exported', {
    details: {
      documentCount: data.documents.length,
      carerCount: data.carers.length,
      exportDate: new Date().toISOString(),
    },
  });

  return JSON.stringify(data, null, 2);
}
