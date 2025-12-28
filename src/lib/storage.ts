import { StorageData, ExtractedDocument, Carer } from '@/types';
import { groupDocumentsByPerson } from './compliance-rules';

const STORAGE_KEY = 'auditready_data';
const STORAGE_VERSION = '1.0.0';

/**
 * Get all data from localStorage
 */
export function getStorageData(): StorageData {
  if (typeof window === 'undefined') {
    return createEmptyStorage();
  }

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      return createEmptyStorage();
    }

    const parsed = JSON.parse(data) as StorageData;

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
 * Save data to localStorage
 */
export function saveStorageData(data: StorageData): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save storage data:', error);
    throw new Error('Failed to save data. Storage may be full.');
  }
}

/**
 * Add documents and recalculate carers
 */
export function addDocuments(documents: ExtractedDocument[]): StorageData {
  const current = getStorageData();
  const allDocuments = [...current.documents, ...documents];
  const carers = groupDocumentsByPerson(allDocuments);

  const newData: StorageData = {
    documents: allDocuments,
    carers,
    lastUpdated: new Date().toISOString(),
    version: STORAGE_VERSION,
  };

  saveStorageData(newData);
  return newData;
}

/**
 * Get all documents
 */
export function getDocuments(): ExtractedDocument[] {
  return getStorageData().documents;
}

/**
 * Get all carers with compliance data
 */
export function getCarers(): Carer[] {
  return getStorageData().carers;
}

/**
 * Get a single carer by ID
 */
export function getCarerById(id: string): Carer | undefined {
  return getStorageData().carers.find(c => c.id === id);
}

/**
 * Clear all stored data
 */
export function clearStorage(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear storage:', error);
  }
}

/**
 * Check if demo data is loaded
 */
export function hasDemoData(): boolean {
  const data = getStorageData();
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
 * Export data for backup/debugging
 */
export function exportStorageData(): string {
  return JSON.stringify(getStorageData(), null, 2);
}
