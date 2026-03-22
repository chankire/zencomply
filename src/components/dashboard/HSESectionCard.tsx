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

  const tierColor = score.percentage === 100 ? 'bg-green-500' :
    score.percentage >= 85 ? 'bg-yellow-500' :
      score.percentage >= 50 ? 'bg-orange-500' :
        score.percentage > 0 ? 'bg-purple-500' : 'bg-slate-900';

  return (
    <div className="border rounded-lg overflow-hidden bg-white">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
      >
        <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-600">
          {score.sectionNumber}
        </span>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate">{score.sectionName}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className={cn('h-full rounded-full', tierColor)} style={{ width: `${score.percentage}%` }} />
            </div>
            <span className="text-xs text-slate-500">
              {score.compliantQuestions}/{score.totalQuestions - score.notApplicableQuestions}
            </span>
          </div>
        </div>

        <span className={cn(
          'px-2 py-0.5 text-xs font-semibold rounded-full border',
          getHSETierBadgeClass(score.tier)
        )}>
          {score.percentage}%
        </span>

        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400" />
        )}
      </button>

      {/* Expanded question list */}
      {expanded && (
        <div className="border-t divide-y">
          {score.questionResults.map(result => (
            <div key={result.questionRef} className="flex items-start gap-3 px-4 py-2.5 text-sm">
              <span className="w-8 text-xs text-slate-400 font-mono pt-0.5">{result.questionRef}</span>

              {result.notApplicable ? (
                <MinusCircle className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" />
              ) : result.compliant ? (
                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              )}

              <div className="flex-1 min-w-0">
                <p className={cn(
                  'text-slate-700',
                  result.notApplicable && 'text-slate-400'
                )}>
                  {result.questionText}
                </p>

                {result.notApplicable && (
                  <p className="text-xs text-slate-400 mt-0.5">N/A</p>
                )}

                {result.gap && (
                  <p className="text-xs text-red-600 mt-0.5">{result.gap}</p>
                )}

                {result.linkedDocuments.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {result.linkedDocuments.map(doc => (
                      <span
                        key={doc.id}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-100 rounded text-xs text-slate-600"
                      >
                        <FileText className="w-3 h-3" />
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
