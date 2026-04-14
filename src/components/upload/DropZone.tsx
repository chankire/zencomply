'use client';

import { useCallback, useState } from 'react';
import { Upload, Folder, FileText, Image, AlertCircle, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DropZoneProps {
  onFilesSelected: (files: File[], carerNameHint?: string) => void;
  disabled?: boolean;
  maxFiles?: number;
}

const VALID_EXTENSIONS = ['pdf', 'docx', 'png', 'jpg', 'jpeg'];
const MAX_IMAGE_DIMENSION = 1600;
const IMAGE_QUALITY = 0.85;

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

/**
 * Recursively reads all files from a FileSystemDirectoryEntry.
 * Returns flat array of File objects.
 */
async function readDirectoryFiles(entry: FileSystemDirectoryEntry): Promise<File[]> {
  const files: File[] = [];
  const reader = entry.createReader();

  const readBatch = (): Promise<FileSystemEntry[]> =>
    new Promise((res, rej) => reader.readEntries(res, rej));

  let batch = await readBatch();
  while (batch.length > 0) {
    for (const item of batch) {
      if (item.isFile) {
        const file = await new Promise<File>((res, rej) =>
          (item as FileSystemFileEntry).file(res, rej)
        );
        files.push(file);
      } else if (item.isDirectory) {
        // Recurse into sub-folders
        const subFiles = await readDirectoryFiles(item as FileSystemDirectoryEntry);
        files.push(...subFiles);
      }
    }
    batch = await readBatch();
  }
  return files;
}

export function DropZone({ onFilesSelected, disabled = false, maxFiles = 100 }: DropZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isDragFolder, setIsDragFolder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [folderDetected, setFolderDetected] = useState<string | null>(null);

  const filterValid = (files: File[]): File[] => {
    const valid: File[] = [];
    const invalid: string[] = [];
    for (const f of files) {
      const ext = f.name.split('.').pop()?.toLowerCase();
      if (ext && VALID_EXTENSIONS.includes(ext)) {
        valid.push(f);
      } else if (!f.name.startsWith('.')) {
        // Ignore hidden files silently, surface others
        invalid.push(f.name);
      }
    }
    if (invalid.length > 0) {
      setError(`Skipped ${invalid.length} unsupported file(s) — only PDF, DOCX, PNG, JPG accepted`);
      setTimeout(() => setError(null), 5000);
    }
    return valid.slice(0, maxFiles);
  };

  const processAndSend = useCallback(async (files: File[], carerHint?: string) => {
    const validFiles = filterValid(files);
    if (validFiles.length === 0) return;

    const processed = await Promise.all(
      validFiles.map(f => {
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

    // Detect if a folder is being dragged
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

    for (const item of items) {
      const entry = item.webkitGetAsEntry();
      if (!entry) continue;

      if (entry.isDirectory) {
        // Folder dropped — folder name = carer name
        const dirEntry = entry as FileSystemDirectoryEntry;
        const folderName = dirEntry.name;
        carerHint = folderName;
        setFolderDetected(folderName);
        const dirFiles = await readDirectoryFiles(dirEntry);
        allFiles.push(...dirFiles);
      } else if (entry.isFile) {
        const file = await new Promise<File>((res, rej) =>
          (entry as FileSystemFileEntry).file(res, rej)
        );
        allFiles.push(file);
      }
    }

    if (allFiles.length > 0) {
      await processAndSend(allFiles, carerHint);
    }
    setTimeout(() => setFolderDetected(null), 3000);
  }, [disabled, processAndSend]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;
    processAndSend(Array.from(e.target.files));
    e.target.value = '';
  }, [disabled, processAndSend]);

  const handleFolderInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;
    const files = Array.from(e.target.files);
    // Derive carer name from the common folder path
    const firstPath = (files[0] as File & { webkitRelativePath: string }).webkitRelativePath;
    const carerHint = firstPath ? firstPath.split('/')[0] : undefined;
    if (carerHint) setFolderDetected(carerHint);
    processAndSend(files, carerHint);
    e.target.value = '';
    setTimeout(() => setFolderDetected(null), 3000);
  }, [disabled, processAndSend]);

  return (
    <div className="w-full space-y-3">
      {/* Main drop zone */}
      <div
        className={cn(
          'relative flex flex-col items-center justify-center w-full min-h-[260px] p-8',
          'border-2 border-dashed rounded-xl',
          'transition-all duration-200 ease-out',
          disabled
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
          <div className={cn(
            'p-4 mb-4 rounded-full transition-colors duration-200',
            isDragFolder ? 'bg-blue-100' : isDragActive ? 'bg-emerald-100' : 'bg-slate-100'
          )}>
            {isDragFolder
              ? <FolderOpen className="w-8 h-8 text-blue-600" />
              : <Upload className={cn('w-8 h-8 transition-colors', isDragActive ? 'text-emerald-600' : 'text-slate-500')} />
            }
          </div>

          {isDragFolder ? (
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
                Drag a carer&apos;s SharePoint folder to process all their documents at once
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

        {/* Hidden inputs */}
        <input id="file-upload" type="file" className="hidden"
          accept=".pdf,.docx,.png,.jpg,.jpeg" multiple
          onChange={handleFileInput} disabled={disabled} />
        <input id="folder-upload" type="file" className="hidden"
          // @ts-expect-error — webkitdirectory is non-standard but supported in all modern browsers
          webkitdirectory=""
          multiple onChange={handleFolderInput} disabled={disabled} />
      </div>

      {/* Folder detected banner */}
      {folderDetected && (
        <div className="flex items-center gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
          <FolderOpen className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-blue-800">
              Folder detected: <span className="font-semibold">{folderDetected}</span>
            </p>
            <p className="text-xs text-blue-600">Processing all documents inside — carer name pre-filled from folder name</p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
