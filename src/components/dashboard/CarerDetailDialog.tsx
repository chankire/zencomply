'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from './StatusBadge';
import { Carer, ExtractedDocument } from '@/types';
import { format, parseISO } from 'date-fns';
import { FileText, Calendar, Hash, Building2, BookOpen, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CarerDetailDialogProps {
  carer: Carer;
  open: boolean;
  onClose: () => void;
}

export function CarerDetailDialog({ carer, open, onClose }: CarerDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">{carer.name}</DialogTitle>
            <StatusBadge status={carer.overallStatus} size="md" />
          </div>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Summary stats */}
          <div className="grid grid-cols-4 gap-3">
            <div className="text-center p-3 bg-slate-50 rounded-lg">
              <p className="text-2xl font-bold text-slate-900">{carer.documents.length}</p>
              <p className="text-xs text-slate-500">Documents</p>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg">
              <p className="text-2xl font-bold text-emerald-700">{carer.compliantCount}</p>
              <p className="text-xs text-emerald-600">Compliant</p>
            </div>
            <div className="text-center p-3 bg-amber-50 rounded-lg">
              <p className="text-2xl font-bold text-amber-700">{carer.expiringCount}</p>
              <p className="text-xs text-amber-600">Expiring</p>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <p className="text-2xl font-bold text-red-700">{carer.expiredCount}</p>
              <p className="text-xs text-red-600">Expired</p>
            </div>
          </div>

          <Separator />

          {/* Action required section */}
          {(carer.expiredCount > 0 || carer.expiringCount > 0) && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <h4 className="font-medium text-red-800 flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4" />
                Action Required
              </h4>
              <ul className="space-y-1 text-sm text-red-700">
                {carer.documents
                  .filter(d => d.status === 'expired' || d.status === 'expiring_soon')
                  .map(doc => (
                    <li key={doc.id}>
                      {doc.documentTypeDisplay}: {doc.status === 'expired' ? 'EXPIRED' : `expires in ${doc.daysUntilExpiry} days`}
                      {doc.expiryDate && ` (${format(parseISO(doc.expiryDate), 'dd MMM yyyy')})`}
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Documents list */}
          <div>
            <h4 className="font-medium text-slate-900 mb-3">Documents on File</h4>
            <div className="space-y-3">
              {carer.documents.map((doc) => (
                <DocumentCard key={doc.id} document={doc} />
              ))}
            </div>
          </div>

          {/* Missing documents */}
          {carer.requiredDocuments.filter(r => !r.present).length > 0 && (
            <>
              <Separator />
              <div>
                <h4 className="font-medium text-slate-900 mb-3">Missing Required Documents</h4>
                <div className="space-y-2">
                  {carer.requiredDocuments
                    .filter(r => !r.present)
                    .map((req) => (
                      <div
                        key={req.type}
                        className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <div className="p-2 bg-slate-200 rounded">
                          <FileText className="w-4 h-4 text-slate-500" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-700">{req.name}</p>
                          <p className="text-xs text-slate-500">Required for HIQA compliance</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DocumentCard({ document }: { document: ExtractedDocument }) {
  return (
    <div
      className={cn(
        'p-4 border rounded-lg',
        document.status === 'compliant' && 'bg-white border-slate-200',
        document.status === 'expiring_soon' && 'bg-amber-50/50 border-amber-200',
        document.status === 'expired' && 'bg-red-50/50 border-red-200'
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <span className="font-medium text-slate-900">{document.documentTypeDisplay}</span>
            <StatusBadge
              status={document.status}
              size="sm"
              showIcon={false}
              daysUntilExpiry={document.daysUntilExpiry}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {document.issueDate && (
              <div className="flex items-center gap-2 text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Issued: {format(parseISO(document.issueDate), 'dd MMM yyyy')}</span>
              </div>
            )}
            {document.expiryDate && (
              <div className={cn(
                'flex items-center gap-2',
                document.status === 'expired' ? 'text-red-600' :
                  document.status === 'expiring_soon' ? 'text-amber-600' : 'text-slate-600'
              )}>
                <Calendar className="w-3.5 h-3.5" />
                <span>Expires: {format(parseISO(document.expiryDate), 'dd MMM yyyy')}</span>
              </div>
            )}
            {document.certificateNumber && (
              <div className="flex items-center gap-2 text-slate-600">
                <Hash className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{document.certificateNumber}</span>
              </div>
            )}
            {document.issuingOrganization && (
              <div className="flex items-center gap-2 text-slate-600">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{document.issuingOrganization}</span>
              </div>
            )}
            {document.courseName && (
              <div className="flex items-center gap-2 text-slate-600 sm:col-span-2">
                <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{document.courseName}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-2 pt-2 border-t border-slate-100 text-xs text-slate-400">
        Source: {document.fileName}
      </div>
    </div>
  );
}
