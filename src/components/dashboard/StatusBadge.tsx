'use client';

import { CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';
import { ComplianceStatus } from '@/types';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: ComplianceStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  showLabel?: boolean;
  daysUntilExpiry?: number | null;
}

const statusConfig = {
  compliant: {
    label: 'Compliant',
    icon: CheckCircle2,
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClassName: 'bg-emerald-500',
  },
  expiring_soon: {
    label: 'Expiring Soon',
    icon: AlertTriangle,
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClassName: 'bg-amber-500',
  },
  expired: {
    label: 'Expired',
    icon: XCircle,
    className: 'bg-red-50 text-red-700 border-red-200',
    dotClassName: 'bg-red-500',
  },
  missing: {
    label: 'Missing',
    icon: Clock,
    className: 'bg-slate-50 text-slate-700 border-slate-200',
    dotClassName: 'bg-slate-500',
  },
};

const sizeConfig = {
  sm: {
    badge: 'px-2 py-0.5 text-xs',
    icon: 'w-3 h-3',
    dot: 'w-1.5 h-1.5',
  },
  md: {
    badge: 'px-2.5 py-1 text-sm',
    icon: 'w-4 h-4',
    dot: 'w-2 h-2',
  },
  lg: {
    badge: 'px-3 py-1.5 text-base',
    icon: 'w-5 h-5',
    dot: 'w-2.5 h-2.5',
  },
};

export function StatusBadge({
  status,
  size = 'md',
  showIcon = true,
  showLabel = true,
  daysUntilExpiry,
}: StatusBadgeProps) {
  const config = statusConfig[status];
  const sizeStyles = sizeConfig[size];
  const Icon = config.icon;

  const label = daysUntilExpiry !== null && daysUntilExpiry !== undefined
    ? status === 'expired'
      ? `Expired ${Math.abs(daysUntilExpiry)} days ago`
      : status === 'expiring_soon'
        ? `${daysUntilExpiry} days left`
        : config.label
    : config.label;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-medium rounded-full border',
        config.className,
        sizeStyles.badge
      )}
    >
      {showIcon && <Icon className={sizeStyles.icon} />}
      {showLabel && <span>{label}</span>}
    </span>
  );
}

export function StatusDot({ status, size = 'md' }: { status: ComplianceStatus; size?: 'sm' | 'md' | 'lg' }) {
  const config = statusConfig[status];
  const sizeStyles = sizeConfig[size];

  return (
    <span
      className={cn(
        'inline-block rounded-full',
        config.dotClassName,
        sizeStyles.dot
      )}
    />
  );
}
