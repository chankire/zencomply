'use client';

import { useCallback, useState } from 'react';
import { Upload, Folder, FileText, Image, AlertCircle, FolderOpen, Loader2, CloudOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DropZoneProps {
  onFilesSelected: (files: File[], carerNameHint?: string) => void;
  disabled?: boolean;
  maxFiles?: number;
}

const VALID_EXTENSIONS = ['pdf', 'docx', 'png', 'jpg', 'jpeg'];
const MAX_IMAGE_DIMENSION = 1600;
const IMAGE_QUALITY = 0.85;

// Files to silently skip — system metadata, temp files, hidden files
const SYSTEM_FILE_NAMES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini', 'thumbs.db']);
const TEMP_FILE_PREFIXES = ['~$', '._'];

function isSystemFile(name: string): boolean {
  if (SYSTEM_FILE_NAMES.has(name)) return true;
  if (name.startsWith('.')) return true;            // hidden files (.gitkeep, etc.)
  if (TEMP_FILE_PREFIXES.some(p => name.startsWith(p))) return true;
  return false;
}

function hasValidExtension(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase();
  return !!ext && VALID_EXTENSIONS.includes(ext);
}

// ─── Image compression ───────────────────────────────────────────────────────

async function compressImage(file: File): Promise<File> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= MAX_IMAGE_DIMENSION && height <= MAX_IMAGE_DIMENSION) {
        resolve(file);
        return;
      }
      if (width > height) {
        height = Math.round((height * MAX_IMAGE_DIMENSION) / width);
        width = MAX_IMAGE_DIMENSION;
      } else {
        width = Math.round((width * MAX_IMAGE_DIMENSION) / height);
        height = MAX_IMAGE_DIMENSION;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(file); return; }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) { resolve(file); return; }
          resolve(new File([blob], file.name, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        IMAGE_QUALITY
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

// ─── Directory reading ───────────────────────────────────────────────────────

interface DirectoryReadResult {
  files: File[];
  skippedCloudCount: number;   // OneDrive cloud-only files that failed to load
  skippedSystemCount: number;  // .DS_Store, Thumbs.db, hidden files, temp files
  skippedTypeCount: number;    // Emails, spreadsheets, etc. — not PDF/DOCX/image
}

/**
 * Recursively reads all files from a FileSystemDirectoryEntry.
 *
 * Robustness:
 *   - Each file() call is wrapped in try/catch so OneDrive cloud-only files
 *     (placeholder stubs) are skipped gracefully — they typically throw
 *     "File could not be read" when not locally available.
 *   - System/hidden files are skipped silently.
 *   - Non-document file types (emails, spreadsheets, executables) are counted
 *     and reported, not silently dropped.
 */
async function readDirectoryFiles(
  entry: FileSystemDirectoryEntry
): Promise<DirectoryReadResult> {
  const files: File[] = [];
  let skippedCloudCount = 0;
  let skippedSystemCount = 0;
  let skippedTypeCount = 0;

  const reader = entry.createReader();

  // readEntries must be called in a loop until it returns an empty batch
  const readBatch = (): Promise<FileSystemEntry[]> =>
    new Promise((res, rej) => reader.readEntries(res, rej));

  let batch = await readBatch();
  while (batch.length > 0) {
    for (const item of batch) {
      if (isSystemFile(item.name)) {
        skippedSystemCount++;
        continue;
      }

      if (item.isFile) {
        try {
          const file = await new Promise<File>((res, rej) =>
            (item as FileSystemFileEntry).file(res, rej)
          );
          if (hasValidExtension(file.name)) {
            files.push(file);
          } else {
            skippedTypeCount++;
          }
        } catch {
          // Cloud-only OneDrive placeholder — file() rejects because the content
          // hasn't been synced to disk. Skip and count.
          skippedCloudCount++;
        }
      } else if (item.isDirectory) {
        const sub = await readDirectoryFiles(item as FileSystemDirectoryEntry);
        files.push(...sub.files);
        skippedCloudCount += sub.skippedCloudCount;
        skippedSystemCount += sub.skippedSystemCount;
        skippedTypeCount += sub.skippedTypeCount;
      }
    }
    batch = await readBatch();
  }

  return { files, skippedCloudCount, skippedSystemCount, skippedTypeCount };
}

// ─── Component ───────────────────────────────────────────────────────────────

export function DropZone({ onFilesSelected, disabled = false, maxFiles = 100 }: DropZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isDragFolder, setIsDragFolder] = useState(false);
  const [isReadingFolder, setIsReadingFolder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [folderInfo, setFolderInfo] = useState<{
    name: string;
    cloudSkipped: number;
    typeSkipped: number;
  } | null>(null);

  const showError = (msg: string, durationMs = 6000) => {
    setError(msg);
    setTimeout(() => setError(null), durationMs);
  };

  const filterValid = (files: File[]): { valid: File[]; invalidCount: number } => {
    const valid: File[] = [];
    let invalidCount = 0;
    for (const f of files) {
      if (hasValidExtension(f.name)) {
        valid.push(f);
      } else if (!isSystemFile(f.name)) {
        invalidCount++;
      }
    }
    return { valid: valid.slice(0, maxFiles), invalidCount };
  };

  const processAndSend = useCallback(async (files: File[], carerHint?: string) => {
    const { valid, invalidCount } = filterValid(files);

    if (valid.length === 0) {
      if (invalidCount > 0) {
        showError(`Skipped ${invalidCount} unsupported file(s) — only PDF, DOCX, PNG, JPG accepted`);
      }
      return;
    }

    if (invalidCount > 0) {
      showError(`Skipped ${invalidCount} unsupported file(s) — processing ${valid.length} compatible document(s)`);
    }

    const processed = await Promise.all(
      valid.map(f => {
        const ext = f.name.split('.').pop()?.toLowerCase();
        return (ext === 'png' || ext === 'jpg' || ext === 'jpeg')
          ? compressImage(f)
          : Promise.resolve(f);
      })
    );
    onFilesSelected(processed, carerHint);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onFilesSelected]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    setIsDragActive(true);
    const hasFolder = Array.from(e.dataTransfer.items).some(
      item => item.webkitGetAsEntry()?.isDirectory
    );
    setIsDragFolder(hasFolder);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    setIsDragFolder(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    setIsDragFolder(false);
    if (disabled) return;

    const items = Array.from(e.dataTransfer.items);
    const allFiles: File[] = [];
    let carerHint: string | undefined;
    let cloudSkipped = 0;
    let typeSkipped = 0;

    for (const item of items) {
      const entry = item.webkitGetAsEntry();
      if (!entry) continue;

      if (entry.isDirectory) {
        const dirEntry = entry as FileSystemDirectoryEntry;
        carerHint = dirEntry.name;

        setIsReadingFolder(true);
        setFolderInfo(null);
        setError(null);

        try {
          const result = await readDirectoryFiles(dirEntry);
          allFiles.push(...result.files);
          cloudSkipped += result.skippedCloudCount;
          typeSkipped += result.skippedTypeCount;
        } catch (err) {
          console.error('Folder read failed:', err);
          showError('Could not read the folder. Please try again or browse individual files.');
          setIsReadingFolder(false);
          return;
        } finally {
          setIsReadingFolder(false);
        }

      } else if (entry.isFile) {
        try {
          const file = await new Promise<File>((res, rej) =>
            (entry as FileSystemFileEntry).file(res, rej)
          );
          allFiles.push(file);
        } catch {
          cloudSkipped++;
        }
      }
    }

    // Show folder info banner
    if (carerHint) {
      setFolderInfo({ name: carerHint, cloudSkipped, typeSkipped });
      setTimeout(() => setFolderInfo(null), 8000);
    }

    if (allFiles.length === 0 && cloudSkipped > 0) {
      showError(
        `No files could be read — ${cloudSkipped} file(s) appear to be cloud-only. In File Explorer, right-click the folder → "Always keep on this device", then try again.`,
        10000
      );
      return;
    }

    if (allFiles.length === 0) {
      showError('No PDF, DOCX, PNG, or JPG files found in this folder.');
      return;
    }

    await processAndSend(allFiles, carerHint);
  }, [disabled, processAndSend]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;
    processAndSend(Array.from(e.target.files));
    e.target.value = '';
  }, [disabled, processAndSend]);

  const handleFolderInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;
    const files = Array.from(e.target.files);
    const firstPath = (files[0] as File & { webkitRelativePath: string }).webkitRelativePath;
    const carerHint = firstPath ? firstPath.split('/')[0] : undefined;
    if (carerHint) {
      setFolderInfo({ name: carerHint, cloudSkipped: 0, typeSkipped: 0 });
      setTimeout(() => setFolderInfo(null), 5000);
    }
    processAndSend(files, carerHint);
    e.target.value = '';
  }, [disabled, processAndSend]);

  return (
    <div className="w-full space-y-3">
      {/* Main drop zone */}
      <div
        className={cn(
          'relative flex flex-col items-center justify-center w-full min-h-[260px] p-8',
          'border-2 border-dashed rounded-xl',
          'transition-all duration-200 ease-out',
          disabled || isReadingFolder
            ? 'bg-slate-50 border-slate-200 cursor-not-allowed opacity-60'
            : isDragActive
              ? isDragFolder
                ? 'border-blue-500 bg-blue-50/50 cursor-copy'
                : 'border-emerald-500 bg-emerald-50/50 cursor-copy'
              : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/50 cursor-pointer'
        )}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center text-center pointer-events-none">
          {/* Icon */}
          <div className={cn(
            'p-4 mb-4 rounded-full transition-colors duration-200',
            isReadingFolder ? 'bg-blue-100' :
            isDragFolder   ? 'bg-blue-100' :
            isDragActive   ? 'bg-emerald-100' :
            'bg-slate-100'
          )}>
            {isReadingFolder
              ? <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              : isDragFolder
                ? <FolderOpen className="w-8 h-8 text-blue-600" />
                : <Upload className={cn('w-8 h-8 transition-colors', isDragActive ? 'text-emerald-600' : 'text-slate-500')} />
            }
          </div>

          {isReadingFolder ? (
            <>
              <p className="mb-1 text-lg font-semibold text-blue-700">Scanning folder…</p>
              <p className="text-sm text-blue-500">Reading all documents — this may take a moment</p>
            </>
          ) : isDragFolder ? (
            <>
              <p className="mb-1 text-lg font-semibold text-blue-700">Drop carer folder here</p>
              <p className="text-sm text-blue-500">All documents inside will be processed together</p>
            </>
          ) : isDragActive ? (
            <p className="mb-1 text-lg font-semibold text-emerald-700">Drop files here</p>
          ) : (
            <>
              <p className="mb-1 text-lg font-semibold text-slate-700">
                Drop a carer folder or individual files
              </p>
              <p className="text-sm text-slate-500 mb-5 max-w-sm">
                Drag a carer&apos;s folder to process all their documents at once
              </p>

              {/* Two browse buttons */}
              <div className="flex items-center gap-3 pointer-events-auto">
                <label
                  htmlFor="file-upload"
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer',
                    'bg-white border border-slate-300 text-slate-700',
                    'hover:bg-slate-50 hover:border-slate-400 transition-colors',
                    disabled && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <FileText className="w-4 h-4" />
                  Browse files
                </label>
                <label
                  htmlFor="folder-upload"
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer',
                    'bg-blue-600 text-white',
                    'hover:bg-blue-700 transition-colors',
                    disabled && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  <Folder className="w-4 h-4" />
                  Browse folder
                </label>
              </div>

              <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /><span>PDF</span></div>
                <span>·</span>
                <div className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /><span>DOCX</span></div>
                <span>·</span>
                <div className="flex items-center gap-1.5"><Image className="w-3.5 h-3.5" /><span>PNG / JPG</span></div>
              </div>
            </>
          )}
        </div>

        {/* Hidden file/folder inputs */}
        <input id="file-upload" type="file" className="hidden"
          accept=".pdf,.docx,.png,.jpg,.jpeg" multiple
          onChange={handleFileInput} disabled={disabled || isReadingFolder} />
        <input id="folder-upload" type="file" className="hidden"
          // @ts-expect-error — webkitdirectory is non-standard but supported in all modern browsers
          webkitdirectory=""
          multiple onChange={handleFolderInput} disabled={disabled || isReadingFolder} />
      </div>

      {/* Folder info banner */}
      {folderInfo && (
        <div className="flex items-start gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
          <FolderOpen className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-blue-800">
              Folder: <span className="font-semibold">{folderInfo.name}</span>
            </p>
            <p className="text-xs text-blue-600 mt-0.5">
              Processing all compatible documents — carer name pre-filled from folder
            </p>
            {folderInfo.cloudSkipped > 0 && (
              <p className="text-xs text-amber-700 mt-1 flex items-center gap-1">
                <CloudOff className="w-3 h-3 flex-shrink-0" />
                {folderInfo.cloudSkipped} cloud-only file(s) skipped. Right-click the folder in File Explorer → &quot;Always keep on this device&quot; to include them.
              </p>
            )}
            {folderInfo.typeSkipped > 0 && (
              <p className="text-xs text-slate-500 mt-0.5">
                {folderInfo.typeSkipped} non-document file(s) skipped (emails, spreadsheets, etc.)
              </p>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
