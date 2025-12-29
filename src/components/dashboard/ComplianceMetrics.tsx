'use client';

import { Users, FileCheck, AlertTriangle, XCircle, TrendingUp, FileText } from 'lucide-react';
import { MetricCard } from '@/components/ui/metric-card';
import { ComplianceMetrics as Metrics } from '@/types';

interface ComplianceMetricsProps {
  metrics: Metrics;
}

export function ComplianceMetrics({ metrics }: ComplianceMetricsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      <MetricCard
        title="Total Carers"
        value={metrics.totalCarers}
        icon={Users}
        variant="default"
        animated={true}
      />

      <MetricCard
        title="Compliance Rate"
        value={`${metrics.compliancePercentage}%`}
        icon={TrendingUp}
        variant={metrics.compliancePercentage >= 80 ? 'success' : 'warning'}
        trend={metrics.compliancePercentage >= 80 ? 'up' : 'neutral'}
        animated={false}
      />

      <MetricCard
        title="Fully Compliant"
        value={metrics.compliantCarers}
        icon={FileCheck}
        variant="success"
        subtitle="Meeting all requirements"
        animated={true}
      />

      <MetricCard
        title="Expiring Soon"
        value={metrics.expiringCarers}
        icon={AlertTriangle}
        variant="warning"
        subtitle="Action needed within 30 days"
        animated={true}
      />

      <MetricCard
        title="Non-Compliant"
        value={metrics.nonCompliantCarers}
        icon={XCircle}
        variant="danger"
        subtitle={metrics.nonCompliantCarers > 0 ? "Urgent attention required" : "All clear"}
        animated={true}
      />

      <MetricCard
        title="Documents"
        value={metrics.totalDocuments}
        icon={FileText}
        variant="info"
        subtitle="Total documents processed"
        animated={true}
      />
    </div>
  );
}
