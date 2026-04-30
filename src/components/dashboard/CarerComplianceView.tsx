'use client';

import { useState, useEffect, useRef } from 'react';
import { Carer, ExtractedDocument } from '@/types';
import { HSESectionCard } from './HSESectionCard';
import { HSETierBadge } from './HSETierBadge';
import { getHSETierColor, getComplianceSummary, EXCLUDED_HSE_SECTION_NUMBERS } from '@/lib/compliance-rules';
import { getStoredFile } from '@/lib/file-store';
import { AlertTriangle, Download, Eye, FileText, X, Info, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CarerComplianceViewProps {
  carer: Carer;
}

export function CarerComplianceView({ carer }: CarerComplianceViewProps) {
  const [previewDoc, setPreviewDoc] = useState<{ doc: ExtractedDocument; dataUrl: string; mimeType: string } | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const summary = getComplianceSummary(carer);

  // Convert data URL → blob URL for PDFs (Chrome blocks data: URLs in iframes)
  const previewSrc = previewDoc
    ? previewDoc.mimeType === 'application/pdf'
      ? (() => {
          // Revoke previous blob URL to avoid memory leaks
          if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
          const [, base64] = previewDoc.dataUrl.split(',');
          const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
          const blob = new Blob([bytes], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          blobUrlRef.current = url;
          return url;
        })()
      : previewDoc.dataUrl
    : null;

  // Clean up blob URL when modal closes
  useEffect(() => {
    if (!previewDoc && blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, [previewDoc]);

  const handlePreview = (doc: ExtractedDocument) => {
    const stored = getStoredFile(doc.id);
    if (stored) {
      setPreviewDoc({ doc, dataUrl: stored.dataUrl, mimeType: stored.mimeType });
    }
  };

  const handleDownload = (doc: ExtractedDocument) => {
    const stored = getStoredFile(doc.id);
    if (!stored) return;
    const a = document.createElement('a');
    a.href = stored.dataUrl;
    a.download = stored.fileName;
    a.click();
  };

  // Only count scored sections (exclude 6 & 8)
  const scoredSections = carer.sectionScores.filter(s => !EXCLUDED_HSE_SECTION_NUMBERS.includes(s.sectionNumber));

  return (
    <div className="space-y-4">
      {/* Overall score header */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none" stroke="#e5e7eb" strokeWidth="3.5"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke={getHSETierColor(carer.hseTier)}
                strokeWidth="3.5"
                strokeDasharray={`${carer.hsePercentage}, 100`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold text-slate-900">{carer.hsePercentage}%</span>
            </div>
          </div>
          <div>
            <p className="text-sm text-slate-500">HSE Audit Score</p>
            <HSETierBadge tier={carer.hseTier} size="sm" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-lg font-bold text-slate-900">{carer.documents.length}</p>
            <p className="text-xs text-slate-500">Documents</p>
          </div>
          <div>
            <p className="text-lg font-bold text-green-600">
              {scoredSections.filter(s => s.tier === 'green').length}
            </p>
            <p className="text-xs text-slate-500">Sections OK</p>
          </div>
          <div>
            <p className="text-lg font-bold text-red-600">
              {scoredSections.filter(s => s.percentage < 100).length}
            </p>
            <p className="text-xs text-slate-500">Gaps</p>
          </div>
        </div>
      </div>

      {/* Senior management summary */}
      <div className={cn(
        'rounded-xl border p-4',
        carer.hseTier === 'green'  ? 'bg-green-50 border-green-200' :
        carer.hseTier === 'yellow' ? 'bg-yellow-50 border-yellow-200' :
        carer.hseTier === 'orange' ? 'bg-orange-50 border-orange-200' :
        carer.hseTier === 'purple' ? 'bg-purple-50 border-purple-200' :
        'bg-slate-900 border-slate-700'
      )}>
        <div className="flex items-start gap-3">
          <Info className={cn('w-4 h-4 mt-0.5 flex-shrink-0',
            carer.hseTier === 'black' ? 'text-slate-300' : 'text-slate-600'
          )} />
          <div>
            <p className={cn('text-sm font-semibold mb-0.5',
              carer.hseTier === 'black' ? 'text-white' : 'text-slate-800'
            )}>
              {summary.headline}
            </p>
            <p className={cn('text-xs leading-relaxed',
              carer.hseTier === 'black' ? 'text-slate-300' : 'text-slate-600'
            )}>
              {summary.detail}
            </p>
          </div>
        </div>
      </div>

      {/* Conditions */}
      <div className="flex flex-wrap gap-2">
        {carer.conditions.usesVehicle && (
          <span className="px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded-full">Uses Vehicle</span>
        )}
        {carer.conditions.providesDementiaCare && (
          <span className="px-2 py-1 text-xs font-medium bg-purple-50 text-purple-700 rounded-full">Dementia Care</span>
        )}
        {carer.conditions.livedAbroad && (
          <span className="px-2 py-1 text-xs font-medium bg-amber-50 text-amber-700 rounded-full">Lived Abroad</span>
        )}
        {carer.conditions.isNewEntrant && (
          <span className="px-2 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded-full">New Entrant</span>
        )}
        {carer.conditions.providesChildcare && (
          <span className="px-2 py-1 text-xs font-medium bg-pink-50 text-pink-700 rounded-full">Childcare</span>
        )}
      </div>

      {/* Wrong-person document warning — only when a manual carer name was provided */}
      {carer.documents.some(d => d.nameMatchLevel === 'mismatch' && !!d.carerNameHint) && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <UserX className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-800 mb-1">Possible Wrong-Person Documents</p>
              <p className="text-xs text-red-700 mb-2">
                ZenComply detected a significant name difference on the following document(s). Please verify these belong to this carer before relying on them for audit purposes.
              </p>
              <ul className="space-y-1">
                {carer.documents
                  .filter(d => d.nameMatchLevel === 'mismatch' && !!d.carerNameHint)
                  .map(d => (
                    <li key={d.id} className="text-xs text-red-800 flex items-start gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1 flex-shrink-0" />
                      <span>
                        <span className="font-medium">{d.documentTypeDisplay}</span>
                        {d.personName && (
                          <span className="text-red-600"> — extracted name: &ldquo;{d.personName}&rdquo;</span>
                        )}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Fraud / authenticity warnings */}
      {carer.documents.some(d => d.fraudRiskLevel === 'high') && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800 mb-1">Document Review Required</p>
              <p className="text-xs text-amber-700 mb-2">
                ZenComply flagged the following documents for manual review. Please verify the originals with the issuing body before relying on them for audit purposes.
              </p>
              <ul className="space-y-1">
                {carer.documents.filter(d => d.fraudRiskLevel === 'high').map(d => (
                  <li key={d.id} className="text-xs text-amber-800 flex items-start gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1 flex-shrink-0" />
                    <span>
                      <span className="font-medium">{d.documentTypeDisplay}</span>
                      {d.fraudRiskFlags && d.fraudRiskFlags.length > 0 && (
                        <span className="text-amber-600"> — {d.fraudRiskFlags.join('; ')}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Documents on file */}
      {carer.documents.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-2">Documents on File</h4>
          <div className="space-y-1.5">
            {carer.documents.map(doc => {
              const hasFile = getStoredFile(doc.id) !== null;
              const isExpired = doc.status === 'expired';
              const isExpiring = doc.status === 'expiring_soon';
              const isMismatch = doc.nameMatchLevel === 'mismatch';
              return (
                <div key={doc.id} className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg border text-sm',
                  isMismatch  ? 'bg-red-50 border-red-200'    :
                  isExpired   ? 'bg-red-50 border-red-100'    :
                  isExpiring  ? 'bg-amber-50 border-amber-100' :
                  'bg-white border-slate-100'
                )}>
                  {isMismatch
                    ? <UserX className="w-4 h-4 flex-shrink-0 text-red-500" />
                    : <FileText className={cn('w-4 h-4 flex-shrink-0',
                        isExpired  ? 'text-red-400'   :
                        isExpiring ? 'text-amber-400' :
                        'text-slate-400'
                      )} />
                  }
                  <div className="flex-1 min-w-0">
                    <span className="font-medium text-slate-800">{doc.documentTypeDisplay}</span>
                    {isMismatch && doc.personName && (
                      <span className="ml-2 text-xs text-red-600 font-medium">⚠ name: &ldquo;{doc.personName}&rdquo;</span>
                    )}
                    {doc.expiryDate && (
                      <span className={cn('ml-2 text-xs',
                        isExpired  ? 'text-red-600 font-semibold'  :
                        isExpiring ? 'text-amber-600 font-semibold' :
                        'text-slate-400'
                      )}>
                        {isExpired ? 'Expired' : isExpiring ? 'Expiring soon' : 'Expires'} {new Date(doc.expiryDate).toLocaleDateString('en-IE')}
                      </span>
                    )}
                    {!doc.expiryDate && doc.issueDate && (
                      <span className="ml-2 text-xs text-slate-400">
                        Issued {new Date(doc.issueDate).toLocaleDateString('en-IE')}
                      </span>
                    )}
                  </div>
                  {hasFile && (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => handlePreview(doc)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Preview document"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDownload(doc)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Download document"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* HSE Scored Sections (sections 6, 8 & 10 excluded — tracked at org level or outside document scope) */}
      <div className="space-y-2">
        {scoredSections.map(score => (
          <HSESectionCard
            key={score.sectionNumber}
            score={score}
            defaultExpanded={score.tier !== 'green'}
          />
        ))}
      </div>

      {/* Document preview modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="relative bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <div>
                <p className="font-semibold text-slate-900">{previewDoc.doc.documentTypeDisplay}</p>
                <p className="text-xs text-slate-500 mt-0.5">{previewDoc.doc.fileName}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(previewDoc.doc)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Preview content */}
            <div className="flex-1 overflow-auto p-4">
              {previewDoc.mimeType.startsWith('image/') ? (
                <img
                  src={previewDoc.dataUrl}
                  alt={previewDoc.doc.documentTypeDisplay}
                  className="max-w-full h-auto rounded-lg mx-auto block"
                />
              ) : previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewSrc ?? ''}
                  className="w-full h-[65vh] rounded-lg border"
                  title={previewDoc.doc.documentTypeDisplay}
                />
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                  <FileText className="w-12 h-12 mb-3 text-slate-300" />
                  <p className="font-medium">Preview not available for this file type</p>
                  <p className="text-sm mt-1">Use the download button to view this document</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
