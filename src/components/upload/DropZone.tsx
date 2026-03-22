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
const MAX_IMAGE_DIMENSION = 1600; // px — keeps Claude quality while reducing payload
const IMAGE_QUALITY = 0.85;

async function compressImage(file: File): Promise<File> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width <= MAX_IMAGE_DIMENSION && height <= MAX_IMAGE_DIMENSION) {
        resolve(file); // already small enough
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

  const processAndSend = useCallback(async (files: File[]) => {
    const validFiles = validateFiles(files);
    if (validFiles.length === 0) return;
    const processed = await Promise.all(
      validFiles.map(f => {
        const ext = f.name.split('.').pop()?.toLowerCase();
        return (ext === 'png' || ext === 'jpg' || ext === 'jpeg') ? compressImage(f) : Promise.resolve(f);
      })
    );
    onFilesSelected(processed);
  }, [validateFiles, onFilesSelected]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (disabled) return;
    processAndSend(Array.from(e.dataTransfer.files));
  }, [disabled, processAndSend]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;
    processAndSend(Array.from(e.target.files));
    e.target.value = '';
  }, [disabled, processAndSend]);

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
