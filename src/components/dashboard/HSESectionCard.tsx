'use client';

import { useState } from 'react';
import { HSESectionScore } from '@/types';
import { getHSETierBadgeClass, getHSETierLabel } from '@/lib/compliance-rules';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronUp, CheckCircle2, XCircle, MinusCircle, FileText } from 'lucide-react';

interface HSESectionCardProps {
  score: HSESectionScore;
  defaultExpanded?: boolean;
}

export function HSESectionCard({ score, defaultExpanded = false }: HSESectionCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const accentColor =
    score.percentage === 100 ? 'border-l-green-500' :
    score.percentage >= 85   ? 'border-l-yellow-500' :
    score.percentage >= 50   ? 'border-l-orange-500' :
    score.percentage > 0     ? 'border-l-purple-500' : 'border-l-slate-700';

  const barColor =
    score.percentage === 100 ? 'bg-green-500' :
    score.percentage >= 85   ? 'bg-yellow-500' :
    score.percentage >= 50   ? 'bg-orange-500' :
    score.percentage > 0     ? 'bg-purple-500' : 'bg-slate-900';

  const applicableCount = score.totalQuestions - score.notApplicableQuestions;

  return (
    <div className={cn('border border-l-4 rounded-lg overflow-hidden bg-white', accentColor)}>
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50/70 transition-colors"
      >
        {/* Section number chip */}
        <span className="w-7 h-7 rounded-md bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500 flex-shrink-0">
          {score.sectionNumber}
        </span>

        {/* Name + progress bar */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate leading-tight">{score.sectionName}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <div className="flex-1 max-w-[120px] h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className={cn('h-full rounded-full transition-all duration-500', barColor)} style={{ width: `${score.percentage}%` }} />
            </div>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {score.compliantQuestions}/{applicableCount} items
            </span>
          </div>
        </div>

        {/* Tier badge */}
        <span className={cn(
          'hidden sm:inline-flex px-2 py-0.5 text-xs font-semibold rounded-full border whitespace-nowrap',
          getHSETierBadgeClass(score.tier)
        )}>
          {score.percentage}%
        </span>

        {expanded
          ? <ChevronUp className="w-4 h-4 text-slate-300 flex-shrink-0" />
          : <ChevronDown className="w-4 h-4 text-slate-300 flex-shrink-0" />
        }
      </button>

      {/* Expanded question list */}
      {expanded && (
        <div className="border-t divide-y divide-slate-50 bg-slate-50/30">
          {score.questionResults.map(result => (
            <div key={result.questionRef} className="flex items-start gap-3 px-4 py-2.5 text-sm">
              <span className="w-8 text-[10px] text-slate-400 font-mono pt-0.5 flex-shrink-0">{result.questionRef}</span>

              {result.notApplicable ? (
                <MinusCircle className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" />
              ) : result.compliant ? (
                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              )}

              <div className="flex-1 min-w-0">
                <p className={cn(
                  'leading-snug',
                  result.notApplicable ? 'text-slate-400' : 'text-slate-700'
                )}>
                  {result.questionText}
                </p>

                {result.notApplicable && (
                  <p className="text-xs text-slate-400 mt-0.5">Not applicable</p>
                )}

                {result.gap && (
                  <p className="text-xs text-red-500 mt-0.5 font-medium">{result.gap}</p>
                )}

                {result.linkedDocuments.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {result.linkedDocuments.map(doc => (
                      <span
                        key={doc.id}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[11px] text-slate-600"
                      >
                        <FileText className="w-3 h-3 text-slate-400" />
                        {doc.documentTypeDisplay}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
