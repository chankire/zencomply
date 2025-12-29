'use client';

import * as React from "react"
import { motion, useSpring, useTransform } from "framer-motion"
import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"

interface MetricCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'default';
  animated?: boolean;
  className?: string;
  onClick?: () => void;
}

const variantStyles = {
  success: {
    icon: 'text-emerald-600 bg-emerald-50',
    border: 'border-emerald-200/50',
    glow: 'status-success-glow',
  },
  warning: {
    icon: 'text-amber-600 bg-amber-50',
    border: 'border-amber-200/50',
    glow: 'status-warning-glow',
  },
  danger: {
    icon: 'text-red-600 bg-red-50',
    border: 'border-red-200/50',
    glow: 'status-danger-glow',
  },
  info: {
    icon: 'text-blue-600 bg-blue-50',
    border: 'border-blue-200/50',
    glow: '',
  },
  default: {
    icon: 'text-gray-600 bg-gray-50',
    border: 'border-gray-200/50',
    glow: '',
  },
};

function AnimatedNumber({ value }: { value: number }) {
  const spring = useSpring(0, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });
  const display = useTransform(spring, (current) =>
    Math.round(current).toLocaleString()
  );

  React.useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return <motion.span>{display}</motion.span>;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendValue,
  variant = 'default',
  animated = true,
  className,
  onClick,
}: MetricCardProps) {
  const styles = variantStyles[variant];
  const numericValue = typeof value === 'number' ? value : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      onClick={onClick}
      className={cn(
        "glass-card-hover p-6",
        styles.border,
        styles.glow,
        onClick && "cursor-pointer hover:scale-105 transition-transform",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-1">
            {title}
          </p>
          <div className="flex items-baseline gap-2">
            <motion.h3
              className="text-3xl font-bold text-gray-900"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 200,
                damping: 15,
                delay: 0.1
              }}
            >
              {numericValue !== null && animated ? (
                <AnimatedNumber value={numericValue} />
              ) : (
                value
              )}
            </motion.h3>
            {trend && trendValue && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className={cn(
                  "text-sm font-medium",
                  trend === 'up' && "text-emerald-600",
                  trend === 'down' && "text-red-600",
                  trend === 'neutral' && "text-gray-600"
                )}
              >
                {trend === 'up' && '↑ '}
                {trend === 'down' && '↓ '}
                {trendValue}
              </motion.span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-gray-500 mt-1">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{
              type: "spring",
              stiffness: 200,
              damping: 15,
              delay: 0.15
            }}
            className={cn(
              "p-3 rounded-xl",
              styles.icon
            )}
          >
            <Icon className="w-6 h-6" />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
