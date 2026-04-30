'use client';

import { FileText, CheckCircle2, AlertCircle, Loader2, X, UserCheck, UserX, User } from 'lucide-react';
import { UploadProgress } from '@/types';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FileListProps {
  files: UploadProgress[];
  onRemove?: (fileId: string) => void;
}

export function FileList({ files, onRemove }: FileListProps) {
  if (files.length === 0) return null;

  return (
    <div className="space-y-2">
      {files.map((file) => (
        <FileItem key={file.fileId} file={file} onRemove={onRemove} />
      ))}
    </div>
  );
}

function NameMatchBadge({ level, name }: { level: string | undefined; name: string | undefined }) {
  if (!name) return null;

  if (level === 'mismatch') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
        <UserX className="w-3 h-3" />
        Name mismatch
      </span>
    );
  }
  if (level === 'likely') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
        <User className="w-3 h-3" />
        Close match
      </span>
    );
  }
  // 'match' or no hint set — show nothing (silent)
  return null;
}

function FileItem({ file, onRemove }: { file: UploadProgress; onRemove?: (fileId: string) => void }) {
  const getStatusIcon = () => {
    switch (file.status) {
      case 'complete':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'processing':
      case 'uploading':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      default:
        return <FileText className="w-5 h-5 text-slate-400" />;
    }
  };

  const getStatusText = () => {
    switch (file.status) {
      case 'pending':
        return 'Waiting...';
      case 'uploading':
        return 'Uploading...';
      case 'processing':
        return 'ZenComply scanning...';
      case 'complete':
        if (file.document?.personName) {
          const canonical = file.document.carerNameHint;
          if (canonical && canonical !== file.document.personName) {
            return `ZenComply extracted: ${file.document.personName}`;
          }
          return `ZenComply extracted: ${file.document.personName}`;
        }
        return 'Complete';
      case 'error':
        return file.error || 'Error processing file';
      default:
        return '';
    }
  };

  const isActive = file.status === 'uploading' || file.status === 'processing';
  const canRemove = file.status === 'pending' || file.status === 'error';
  // Only show mismatch styling when a manual name was provided (carerNameHint is set)
  const isMismatch = file.document?.nameMatchLevel === 'mismatch' && !!file.document?.carerNameHint;

  return (
    <div
      className={cn(
        'flex items-center gap-3 p-3 bg-white rounded-lg border transition-all duration-200',
        isMismatch         && 'border-red-200 bg-red-50/30',
        !isMismatch && file.status === 'complete' && 'border-emerald-200 bg-emerald-50/30',
        file.status === 'error' && 'border-red-200 bg-red-50/30',
        isActive && 'border-blue-200 bg-blue-50/30'
      )}
    >
      <div className="flex-shrink-0">
        {getStatusIcon()}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-700 truncate">
          {file.fileName}
        </p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <p className={cn(
            'text-xs',
            file.status === 'error' ? 'text-red-600' : 'text-slate-500'
          )}>
            {getStatusText()}
          </p>
          {file.status === 'complete' && file.document && (
            <NameMatchBadge
              level={file.document.nameMatchLevel}
              name={file.document.carerNameHint}
            />
          )}
        </div>

        {isActive && (
          <Progress value={file.progress} className="h-1 mt-2" />
        )}
      </div>

      {canRemove && onRemove && (
        <Button
          variant="ghost"
          size="sm"
          className="flex-shrink-0 h-8 w-8 p-0"
          onClick={() => onRemove(file.fileId)}
        >
          <X className="w-4 h-4" />
        </Button>
      )}

      {file.status === 'complete' && file.document && (
        <div className="flex-shrink-0">
          <span
            className={cn(
              'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
              file.document.status === 'compliant'     && 'bg-emerald-100 text-emerald-700',
              file.document.status === 'expiring_soon' && 'bg-amber-100 text-amber-700',
              file.document.status === 'expired'       && 'bg-red-100 text-red-700'
            )}
          >
            {file.document.status === 'compliant'     && 'Compliant'}
            {file.document.status === 'expiring_soon' && 'Expiring'}
            {file.document.status === 'expired'       && 'Expired'}
          </span>
        </div>
      )}
    </div>
  );
}
