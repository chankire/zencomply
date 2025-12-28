'use client';

import { Users, FileCheck, AlertTriangle, XCircle, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { ComplianceMetrics as Metrics } from '@/types';
import { cn } from '@/lib/utils';

interface ComplianceMetricsProps {
  metrics: Metrics;
}

export function ComplianceMetrics({ metrics }: ComplianceMetricsProps) {
  const cards = [
    {
      title: 'Total Carers',
      value: metrics.totalCarers,
      icon: Users,
      color: 'text-slate-600',
      bgColor: 'bg-slate-50',
    },
    {
      title: 'Compliance Rate',
      value: `${metrics.compliancePercentage}%`,
      icon: TrendingUp,
      color: metrics.compliancePercentage >= 80 ? 'text-emerald-600' : 'text-amber-600',
      bgColor: metrics.compliancePercentage >= 80 ? 'bg-emerald-50' : 'bg-amber-50',
    },
    {
      title: 'Fully Compliant',
      value: metrics.compliantCarers,
      icon: FileCheck,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      title: 'Expiring Soon',
      value: metrics.expiringCarers,
      icon: AlertTriangle,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
    },
    {
      title: 'Non-Compliant',
      value: metrics.nonCompliantCarers,
      icon: XCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      highlight: metrics.nonCompliantCarers > 0,
    },
    {
      title: 'Documents Processed',
      value: metrics.totalDocuments,
      icon: FileCheck,
      color: 'text-slate-600',
      bgColor: 'bg-slate-50',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <Card
            key={index}
            className={cn(
              'border transition-all duration-200',
              card.highlight && 'ring-2 ring-red-200 border-red-300'
            )}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={cn('p-2 rounded-lg', card.bgColor)}>
                  <Icon className={cn('w-5 h-5', card.color)} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{card.value}</p>
                  <p className="text-xs text-slate-500">{card.title}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
