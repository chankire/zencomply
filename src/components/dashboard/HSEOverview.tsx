'use client';

import { ComplianceMetrics as Metrics, Carer } from '@/types';
import { getHSETierLabel, getHSETierColor, EXCLUDED_HSE_SECTION_NUMBERS } from '@/lib/compliance-rules';
import { HSETierBadge } from './HSETierBadge';
import { cn } from '@/lib/utils';

interface HSEOverviewProps {
  metrics: Metrics;
  carers: Carer[];
}

export function HSEOverview({ metrics, carers }: HSEOverviewProps) {
  // Aggregate section scores across all carers — exclude sections 6 & 8 (org-level / tracked elsewhere)
  const sectionAverages = Array.from({ length: 10 }, (_, i) => {
    const sectionNum = i + 1;
    if (EXCLUDED_HSE_SECTION_NUMBERS.includes(sectionNum)) return null;
    const scores = carers
      .map(c => c.sectionScores.find(s => s.sectionNumber === sectionNum))
      .filter(Boolean);

    if (scores.length === 0) return { sectionNumber: sectionNum, sectionName: `Section ${sectionNum}`, avgPercentage: 0 };

    const avg = Math.round(scores.reduce((sum, s) => sum + s!.percentage, 0) / scores.length);
    return { sectionNumber: sectionNum, sectionName: scores[0]!.sectionName, avgPercentage: avg };
  }).filter(Boolean) as { sectionNumber: number; sectionName: string; avgPercentage: number }[];

  const tierCounts = {
    green: carers.filter(c => c.hseTier === 'green').length,
    yellow: carers.filter(c => c.hseTier === 'yellow').length,
    orange: carers.filter(c => c.hseTier === 'orange').length,
    purple: carers.filter(c => c.hseTier === 'purple').length,
    black: carers.filter(c => c.hseTier === 'black').length,
  };

  return (
    <div className="space-y-6">
      {/* Top row: Overall score + tier distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Overall HSE Score */}
        <div className="lg:col-span-1 flex flex-col items-center justify-center p-8 rounded-xl bg-white border shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-3">Overall HSE Score</p>
          <div className="relative w-32 h-32 mb-4">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="3"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke={getHSETierColor(metrics.overallHSETier)}
                strokeWidth="3"
                strokeDasharray={`${metrics.overallHSEPercentage}, 100`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-slate-900">{metrics.overallHSEPercentage}%</span>
            </div>
          </div>
          <HSETierBadge tier={metrics.overallHSETier} size="lg" />
        </div>

        {/* Tier Distribution */}
        <div className="lg:col-span-2 p-6 rounded-xl bg-white border shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 mb-4">Carer Tier Distribution</h3>
          <div className="grid grid-cols-5 gap-3">
            {(Object.entries(tierCounts) as [string, number][]).map(([tier, count]) => (
              <div key={tier} className="text-center">
                <div className={cn(
                  'w-full aspect-square rounded-xl flex items-center justify-center mb-2',
                  tier === 'black' ? 'bg-slate-900' : `bg-${tier}-100`
                )}>
                  <span className={cn(
                    'text-2xl font-bold',
                    tier === 'black' ? 'text-white' : `text-${tier}-700`
                  )}>
                    {count}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600">{getHSETierLabel(tier as keyof typeof tierCounts)}</p>
              </div>
            ))}
          </div>

          {/* Summary stats */}
          <div className="mt-6 grid grid-cols-3 gap-4 pt-4 border-t">
            <div className="text-center">
              <p className="text-2xl font-bold text-slate-900">{metrics.totalCarers}</p>
              <p className="text-xs text-slate-500">Carers Tracked</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-slate-900">{metrics.totalDocuments}</p>
              <p className="text-xs text-slate-500">Documents Processed</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">{metrics.openCorrectiveActions}</p>
              <p className="text-xs text-slate-500">Open Actions</p>
            </div>
          </div>
        </div>
      </div>

      {/* Section progress bars */}
      <div className="p-6 rounded-xl bg-white border shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-sm font-semibold text-slate-700">HSE Audit Sections — Organisation Average</h3>
          <span className="text-xs text-slate-400 font-medium">{sectionAverages.length} scored sections</span>
        </div>
        <div className="space-y-3.5">
          {sectionAverages.map(section => {
            const tierColor = section.avgPercentage === 100 ? 'bg-green-500' :
              section.avgPercentage >= 85 ? 'bg-yellow-500' :
                section.avgPercentage >= 50 ? 'bg-orange-500' :
                  section.avgPercentage > 0 ? 'bg-purple-500' : 'bg-slate-800';

            const textColor = section.avgPercentage === 100 ? 'text-green-600' :
              section.avgPercentage >= 85 ? 'text-yellow-600' :
                section.avgPercentage >= 50 ? 'text-orange-600' :
                  section.avgPercentage > 0 ? 'text-purple-600' : 'text-slate-700';

            return (
              <div key={section.sectionNumber} className="flex items-center gap-3">
                <span className="w-5 text-xs font-mono text-slate-400 text-right flex-shrink-0">{section.sectionNumber}</span>
                <span className="w-48 text-sm text-slate-600 truncate flex-shrink-0">{section.sectionName}</span>
                <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', tierColor)}
                    style={{ width: `${section.avgPercentage}%` }}
                  />
                </div>
                <span className={cn('w-10 text-sm font-bold text-right tabular-nums', textColor)}>
                  {section.avgPercentage}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
