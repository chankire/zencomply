'use client';

import { useCallback, useState } from 'react';
import { Upload, FileText, Image, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  maxFiles?: number;
}

const VALID_EXTENSIONS = ['pdf', 'docx', 'png', 'jpg', 'jpeg'];

export function DropZone({ onFilesSelected, disabled = false, maxFiles = 50 }: DropZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateFiles = useCallback((files: File[]): File[] => {
    const validFiles: File[] = [];
    const invalidFiles: string[] = [];

    for (const file of files) {
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (extension && VALID_EXTENSIONS.includes(extension)) {
        validFiles.push(file);
      } else {
        invalidFiles.push(file.name);
      }
    }

    if (invalidFiles.length > 0) {
      setError(`Unsupported files: ${invalidFiles.slice(0, 3).join(', ')}${invalidFiles.length > 3 ? '...' : ''}`);
      setTimeout(() => setError(null), 5000);
    }

    if (validFiles.length > maxFiles) {
      setError(`Maximum ${maxFiles} files allowed. Only first ${maxFiles} will be processed.`);
      return validFiles.slice(0, maxFiles);
    }

    return validFiles;
  }, [maxFiles]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  }, [disabled]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (disabled) return;

    const files = Array.from(e.dataTransfer.files);
    const validFiles = validateFiles(files);

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }
  }, [disabled, onFilesSelected, validateFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;

    const files = Array.from(e.target.files);
    const validFiles = validateFiles(files);

    if (validFiles.length > 0) {
      onFilesSelected(validFiles);
    }

    e.target.value = '';
  }, [disabled, onFilesSelected, validateFiles]);

  return (
    <div className="w-full">
      <label
        htmlFor="file-upload"
        className={cn(
          'relative flex flex-col items-center justify-center w-full min-h-[280px] p-8',
          'border-2 border-dashed rounded-xl cursor-pointer',
          'transition-all duration-200 ease-out',
          disabled
            ? 'bg-slate-50 border-slate-200 cursor-not-allowed opacity-60'
            : isDragActive
              ? 'border-emerald-500 bg-emerald-50/50'
              : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/50'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className={cn(
              'p-4 mb-4 rounded-full transition-colors duration-200',
              isDragActive ? 'bg-emerald-100' : 'bg-slate-100'
            )}
          >
            <Upload
              className={cn(
                'w-8 h-8 transition-colors duration-200',
                isDragActive ? 'text-emerald-600' : 'text-slate-500'
              )}
            />
          </div>

          <p className="mb-2 text-lg font-medium text-slate-700">
            {isDragActive ? 'Drop files here' : 'Drop carer documents here'}
          </p>

          <p className="text-sm text-slate-500 mb-4">
            or click to browse — HSE audit documents, certs, IDs
          </p>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              <span>PDF</span>
            </div>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              <span>DOCX</span>
            </div>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1.5">
              <Image className="w-4 h-4" />
              <span>PNG / JPG</span>
            </div>
          </div>
        </div>

        <input
          id="file-upload"
          type="file"
          className="hidden"
          accept=".pdf,.docx,.png,.jpg,.jpeg"
          multiple
          onChange={handleFileInput}
          disabled={disabled}
        />
      </label>

      {error && (
        <div className="mt-3 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
