'use client';

import { HSETier } from '@/types';
import { getHSETierBadgeClass, getHSETierLabel } from '@/lib/compliance-rules';
import { cn } from '@/lib/utils';

interface HSETierBadgeProps {
  tier: HSETier;
  percentage?: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function HSETierBadge({ tier, percentage, size = 'md', showLabel = true }: HSETierBadgeProps) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold rounded-full border',
        getHSETierBadgeClass(tier),
        sizeClasses[size]
      )}
    >
      {percentage !== undefined && <span>{percentage}%</span>}
      {showLabel && <span>{getHSETierLabel(tier)}</span>}
    </span>
  );
}

interface HSETierDotProps {
  tier: HSETier;
  size?: 'sm' | 'md' | 'lg';
}

export function HSETierDot({ tier, size = 'md' }: HSETierDotProps) {
  const dotSizes = { sm: 'w-2 h-2', md: 'w-3 h-3', lg: 'w-4 h-4' };
  const colorMap: Record<HSETier, string> = {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    orange: 'bg-orange-500',
    purple: 'bg-purple-500',
    black: 'bg-slate-900',
  };

  return (
    <span className={cn('inline-block rounded-full', colorMap[tier], dotSizes[size])} />
  );
}
