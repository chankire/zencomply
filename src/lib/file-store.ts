/**
 * In-memory file store for document preview.
 * Files are held in browser memory for the session — cleared on page refresh.
 * This is intentional: original files are never persisted (GDPR data minimisation).
 * Production: replace with signed URLs from blob storage (Azure Blob / S3).
 */

interface StoredFile {
  dataUrl: string;      // data:[mimeType];base64,[data]
  mimeType: string;
  fileName: string;
}

// Module-level Map — survives client-side navigation in Next.js App Router
const store = new Map<string, StoredFile>();

export function storeFileForPreview(docId: string, file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      store.set(docId, {
        dataUrl: reader.result as string,
        mimeType: file.type || 'application/octet-stream',
        fileName: file.name,
      });
      resolve();
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function getStoredFile(docId: string): StoredFile | null {
  return store.get(docId) ?? null;
}

export function hasStoredFile(docId: string): boolean {
  return store.has(docId);
}

export function clearFileStore(): void {
  store.clear();
}
