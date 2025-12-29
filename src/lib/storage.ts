import { StorageData, ExtractedDocument, Carer } from '@/types';
import { groupDocumentsByPerson } from './compliance-rules';
import { encryptData, decryptData, isEncryptionAvailable } from './encryption';
import { logAuditEvent } from './audit-log';

const STORAGE_KEY = 'auditready_data';
const STORAGE_VERSION = '1.0.0';
const ENCRYPTED_FLAG = 'auditready_encrypted';

/**
 * Get all data from localStorage (with decryption)
 */
export async function getStorageData(): Promise<StorageData> {
  if (typeof window === 'undefined') {
    return createEmptyStorage();
  }

  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) {
      return createEmptyStorage();
    }

    // Check if data is encrypted
    const isEncrypted = localStorage.getItem(ENCRYPTED_FLAG) === 'true';

    let jsonData: string;
    if (isEncrypted && isEncryptionAvailable()) {
      try {
        jsonData = await decryptData(rawData);
      } catch (error) {
        console.error('Failed to decrypt data:', error);
        // If decryption fails, user may have cleared session
        // Show error and return empty storage
        return createEmptyStorage();
      }
    } else {
      // Data is not encrypted (legacy or encryption unavailable)
      jsonData = rawData;
    }

    const parsed = JSON.parse(jsonData) as StorageData;

    // Version check for future migrations
    if (parsed.version !== STORAGE_VERSION) {
      console.warn('Storage version mismatch, may need migration');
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
    const jsonData = JSON.stringify(data);

    let dataToStore: string;
    if (isEncryptionAvailable()) {
      // Encrypt data before storing
      dataToStore = await encryptData(jsonData);
      localStorage.setItem(ENCRYPTED_FLAG, 'true');
    } else {
      // Encryption not available, store unencrypted (with warning)
      console.warn('⚠️ Encryption not available - storing data unencrypted');
      dataToStore = jsonData;
      localStorage.setItem(ENCRYPTED_FLAG, 'false');
    }

    localStorage.setItem(STORAGE_KEY, dataToStore);
  } catch (error) {
    console.error('Failed to save storage data:', error);
    throw new Error('Failed to save data. Storage may be full.');
  }
}

/**
 * Add documents and recalculate carers
 */
export async function addDocuments(documents: ExtractedDocument[]): Promise<StorageData> {
  const current = await getStorageData();
  const allDocuments = [...current.documents, ...documents];
  const carers = groupDocumentsByPerson(allDocuments);

  const newData: StorageData = {
    documents: allDocuments,
    carers,
    lastUpdated: new Date().toISOString(),
    version: STORAGE_VERSION,
  };

  await saveStorageData(newData);

  // Log audit event for each document added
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
 * Clear all stored data (including encryption key)
 */
export async function clearStorage(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    // Log before clearing
    await logAuditEvent('DATA_CLEARED', 'All application data cleared by user');

    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ENCRYPTED_FLAG);
    // Note: Encryption key is in sessionStorage and will be cleared separately if needed
  } catch (error) {
    console.error('Failed to clear storage:', error);
  }
}

/**
 * Check if demo data is loaded
 */
export async function hasDemoData(): Promise<boolean> {
  const data = await getStorageData();
  return data.documents.length > 0;
}

/**
 * Create empty storage structure
 */
function createEmptyStorage(): StorageData {
  return {
    documents: [],
    carers: [],
    lastUpdated: new Date().toISOString(),
    version: STORAGE_VERSION,
  };
}

/**
 * Export data for backup/debugging (decrypted)
 */
export async function exportStorageData(): Promise<string> {
  const data = await getStorageData();

  // Log export action
  await logAuditEvent('DATA_EXPORTED', 'Application data exported', {
    details: {
      documentCount: data.documents.length,
      carerCount: data.carers.length,
      exportDate: new Date().toISOString(),
    },
  });

  return JSON.stringify(data, null, 2);
}
