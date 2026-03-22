'use client';

import { Carer } from '@/types';
import { HSESectionCard } from './HSESectionCard';
import { HSETierBadge } from './HSETierBadge';
import { getHSETierColor } from '@/lib/compliance-rules';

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
