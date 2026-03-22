'use client';

import { Carer } from '@/types';
import { HSESectionCard } from './HSESectionCard';
import { HSETierBadge } from './HSETierBadge';
import { getHSETierColor } from '@/lib/compliance-rules';
import { AlertTriangle } from 'lucide-react';

interface CarerComplianceViewProps {
  carer: Carer;
}

export function CarerComplianceView({ carer }: CarerComplianceViewProps) {
  return (
    <div className="space-y-4">
      {/* Overall score header */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="3.5"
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
              {carer.sectionScores.filter(s => s.tier === 'green').length}
            </p>
            <p className="text-xs text-slate-500">Sections OK</p>
          </div>
          <div>
            <p className="text-lg font-bold text-red-600">
              {carer.sectionScores.filter(s => s.tier !== 'green' && s.percentage < 100).length}
            </p>
            <p className="text-xs text-slate-500">Gaps</p>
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

      {/* Fraud / authenticity warnings — only shown when AI flagged high risk */}
      {carer.documents.some(d => d.fraudRiskLevel === 'high') && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800 mb-1">Document Review Required</p>
              <p className="text-xs text-amber-700 mb-2">
                The AI flagged the following documents for manual review. This does not confirm fraud — please verify the originals directly with the issuing body.
              </p>
              <ul className="space-y-1">
                {carer.documents
                  .filter(d => d.fraudRiskLevel === 'high')
                  .map(d => (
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

      {/* 10 sections */}
      <div className="space-y-2">
        {carer.sectionScores.map(score => (
          <HSESectionCard
            key={score.sectionNumber}
            score={score}
            defaultExpanded={score.tier !== 'green'}
          />
        ))}
      </div>
    </div>
  );
}
