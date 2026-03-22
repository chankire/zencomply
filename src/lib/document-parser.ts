// Document parser utility functions
// Note: Actual parsing is handled server-side in the API route

export type ParsedDocument = {
  text: string;
  imageBase64?: string;
  mimeType?: 'image/png' | 'image/jpeg';
};

export type SupportedFileType = 'pdf' | 'docx' | 'png' | 'jpg';

/**
 * Get the file type from extension
 */
export function getFileType(fileName: string): SupportedFileType {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (extension === 'pdf') return 'pdf';
  if (extension === 'docx') return 'docx';
  if (extension === 'png') return 'png';
  if (extension === 'jpg' || extension === 'jpeg') return 'jpg';
  throw new Error(`Unsupported file type: ${extension}`);
}

/**
 * Check if a file extension is an image type
 */
export function isImageFile(fileName: string): boolean {
  const extension = fileName.split('.').pop()?.toLowerCase();
  return extension === 'png' || extension === 'jpg' || extension === 'jpeg';
}

/**
 * Validate that a file is a supported document type
 */
export function isValidDocument(file: File): boolean {
  const extension = file.name.split('.').pop()?.toLowerCase();
  return extension === 'pdf' || extension === 'docx' || extension === 'png' || extension === 'jpg' || extension === 'jpeg';
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Get supported file extensions
 */
export function getSupportedExtensions(): string[] {
  return ['pdf', 'docx', 'png', 'jpg', 'jpeg'];
}

/**
 * Get MIME types for supported files
 */
export function getSupportedMimeTypes(): string[] {
  return [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png',
    'image/jpeg',
  ];
}
