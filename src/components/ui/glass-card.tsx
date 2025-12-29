'use client';

import * as React from "react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hover?: boolean;
  gradient?: 'emerald' | 'blue' | 'purple' | 'amber' | 'red';
}

const gradients = {
  emerald: 'from-emerald-500/10 to-teal-500/10',
  blue: 'from-blue-500/10 to-cyan-500/10',
  purple: 'from-purple-500/10 to-pink-500/10',
  amber: 'from-amber-500/10 to-orange-500/10',
  red: 'from-red-500/10 to-rose-500/10',
};

export function GlassCard({
  children,
  className,
  hover = true,
  gradient,
  ...props
}: GlassCardProps) {
  const cardClasses = cn(
    "glass-card",
    hover && "glass-card-hover",
    gradient && `bg-gradient-to-br ${gradients[gradient]}`,
    className
  );

  if (hover) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={cardClasses}
        {...props}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={cardClasses} {...props}>
      {children}
    </div>
  );
}

export function GlassCardHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-6 pt-6 pb-4", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function GlassCardTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-lg font-semibold text-gray-900", className)}
      {...props}
    >
      {children}
    </h3>
  );
}

export function GlassCardDescription({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-sm text-gray-600 mt-1", className)}
      {...props}
    >
      {children}
    </p>
  );
}

export function GlassCardContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-6 pb-6", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function GlassCardFooter({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-6 py-4 border-t border-gray-200/50 bg-gray-50/30", className)}
      {...props}
    >
      {children}
    </div>
  );
}
