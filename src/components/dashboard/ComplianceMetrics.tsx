'use client';

import { Users, FileCheck, AlertTriangle, XCircle, TrendingUp, FileText, ClipboardList, Shield } from 'lucide-react';
import { MetricCard } from '@/components/ui/metric-card';
import { ComplianceMetrics as Metrics } from '@/types';
import { HSETierBadge } from './HSETierBadge';

interface ComplianceMetricsProps {
  metrics: Metrics;
  onFilterClick?: (filter: 'all' | 'compliant' | 'expiring_soon' | 'expired') => void;
}

export function ComplianceMetrics({ metrics, onFilterClick }: ComplianceMetricsProps) {
  return (
    <div className="space-y-4">
      {/* HSE Overall Score - prominent */}
      <div className="flex items-center gap-4 p-4 rounded-xl bg-white border shadow-sm">
        <div className="flex items-center gap-3 flex-1">
          <Shield className="w-6 h-6 text-slate-600" />
          <div>
            <p className="text-sm font-medium text-slate-500">Overall HSE Compliance</p>
            <p className="text-3xl font-bold text-slate-900">{metrics.overallHSEPercentage}%</p>
          </div>
        </div>
        <HSETierBadge tier={metrics.overallHSETier} percentage={metrics.overallHSEPercentage} size="lg" showLabel={true} />
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          title="Carers Tracked"
          value={metrics.totalCarers}
          icon={Users}
          variant="default"
          animated={true}
          onClick={onFilterClick ? () => onFilterClick('all') : undefined}
        />

        <MetricCard
          title="Sections Compliant"
          value={metrics.sectionsFullyCompliant}
          icon={FileCheck}
          variant="success"
          animated={true}
        />

        <MetricCard
          title="Fully Compliant"
          value={metrics.compliantCarers}
          icon={TrendingUp}
          variant="success"
          animated={true}
          onClick={onFilterClick ? () => onFilterClick('compliant') : undefined}
        />

        <MetricCard
          title="Expiring Soon"
          value={metrics.expiringCarers}
          icon={AlertTriangle}
          variant="warning"
          animated={true}
          onClick={onFilterClick ? () => onFilterClick('expiring_soon') : undefined}
        />

        <MetricCard
          title="Non-Compliant"
          value={metrics.nonCompliantCarers}
          icon={XCircle}
          variant="danger"
          animated={true}
          onClick={onFilterClick ? () => onFilterClick('expired') : undefined}
        />

        <MetricCard
          title="Open Actions"
          value={metrics.openCorrectiveActions}
          icon={ClipboardList}
          variant={metrics.openCorrectiveActions > 0 ? 'danger' : 'info'}
          animated={true}
        />
      </div>
    </div>
  );
}
