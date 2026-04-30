'use client';

import { User, FileText, ChevronRight, AlertCircle, UserX } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HSETierBadge, HSETierDot } from './HSETierBadge';
import { Carer } from '@/types';
import { cn } from '@/lib/utils';
import { getHSETierColor, EXCLUDED_HSE_SECTION_NUMBERS } from '@/lib/compliance-rules';
import { format, parseISO } from 'date-fns';

interface CarerCardProps {
  carer: Carer;
  onClick?: () => void;
}

export function CarerCard({ carer, onClick }: CarerCardProps) {
  const scoredSections = carer.sectionScores.filter(s => !EXCLUDED_HSE_SECTION_NUMBERS.includes(s.sectionNumber));
  const urgentDoc = carer.documents.find(d => d.status === 'expired') ||
    carer.documents.find(d => d.status === 'expiring_soon');

  // Detect if any document is significantly mismatched (wrong person in this folder)
  // Only applies when a manual carer name was provided (carerNameHint is set on the document)
  const mismatchedDocs = carer.documents.filter(d => d.nameMatchLevel === 'mismatch' && !!d.carerNameHint);
  const hasMismatch = mismatchedDocs.length > 0;

  const tierBorderMap: Record<string, string> = {
    green: 'border-green-200',
    yellow: 'border-yellow-200 bg-yellow-50/20',
    orange: 'border-orange-200 bg-orange-50/20',
    purple: 'border-purple-200 bg-purple-50/20',
    black: 'border-slate-700 bg-slate-50/30',
  };

  return (
    <Card
      className={cn(
        'border transition-all duration-200 cursor-pointer card-hover',
        tierBorderMap[carer.hseTier]
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            {/* HSE score circle */}
            <div className="relative flex-shrink-0 w-11 h-11">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none" stroke="#e5e7eb" strokeWidth="3"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none" stroke={getHSETierColor(carer.hseTier)} strokeWidth="3"
                  strokeDasharray={`${carer.hsePercentage}, 100`} strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-bold text-slate-700">{carer.hsePercentage}%</span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-slate-900 truncate">{carer.name}</h3>
                <HSETierBadge tier={carer.hseTier} size="sm" showLabel={false} />
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  {carer.documents.length} docs
                </span>
                <span className="text-xs">
                  {scoredSections.filter(s => s.tier === 'green').length}/{scoredSections.length} sections
                </span>
              </div>

              {urgentDoc && (
                <div className={cn(
                  'mt-2 flex items-center gap-2 p-2 rounded-lg text-xs',
                  urgentDoc.status === 'expired' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                )}>
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">
                    {urgentDoc.documentTypeDisplay}
                    {urgentDoc.status === 'expired' ? ' expired' :
                      urgentDoc.daysUntilExpiry !== null ? ` expires in ${urgentDoc.daysUntilExpiry} days` : ' expiring soon'}
                  </span>
                </div>
              )}

              {hasMismatch && (
                <div className="mt-2 flex items-center gap-2 p-2 rounded-lg text-xs bg-red-100 text-red-700">
                  <UserX className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">
                    {mismatchedDocs.length === 1
                      ? `1 document may belong to a different person`
                      : `${mismatchedDocs.length} documents may belong to a different person`}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mini section dots — scored sections only */}
            <div className="hidden sm:flex gap-0.5">
              {scoredSections.map(s => (
                <div key={s.sectionNumber} className="flex flex-col items-center gap-0.5">
                  <HSETierDot tier={s.tier} size="sm" />
                </div>
              ))}
            </div>

            <Button variant="ghost" size="sm" className="flex-shrink-0">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
