'use client';

import { User, FileText, ChevronRight, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge, StatusDot } from './StatusBadge';
import { Carer } from '@/types';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';

interface CarerCardProps {
  carer: Carer;
  onClick?: () => void;
}

export function CarerCard({ carer, onClick }: CarerCardProps) {
  // Find the most urgent document
  const urgentDoc = carer.documents.find(d => d.status === 'expired') ||
    carer.documents.find(d => d.status === 'expiring_soon');

  return (
    <Card
      className={cn(
        'border transition-all duration-200 cursor-pointer card-hover',
        carer.overallStatus === 'expired' && 'border-red-200 bg-red-50/30',
        carer.overallStatus === 'expiring_soon' && 'border-amber-200 bg-amber-50/30'
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          {/* Left section - Carer info */}
          <div className="flex items-start gap-3 min-w-0">
            <div className={cn(
              'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center',
              carer.overallStatus === 'compliant' ? 'bg-emerald-100' :
                carer.overallStatus === 'expiring_soon' ? 'bg-amber-100' : 'bg-red-100'
            )}>
              <User className={cn(
                'w-5 h-5',
                carer.overallStatus === 'compliant' ? 'text-emerald-600' :
                  carer.overallStatus === 'expiring_soon' ? 'text-amber-600' : 'text-red-600'
              )} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-slate-900 truncate">
                  {carer.name}
                </h3>
                <StatusBadge status={carer.overallStatus} size="sm" showIcon={false} />
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  {carer.documents.length} documents
                </span>
              </div>

              {/* Urgent alert */}
              {urgentDoc && (
                <div className={cn(
                  'mt-2 flex items-center gap-2 p-2 rounded-lg text-xs',
                  urgentDoc.status === 'expired' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                )}>
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">
                    {urgentDoc.documentTypeDisplay}
                    {urgentDoc.status === 'expired' ? ' expired' :
                      urgentDoc.daysUntilExpiry !== null ? ` expires in ${urgentDoc.daysUntilExpiry} days` : ' expiring soon'}
                    {urgentDoc.expiryDate && ` (${format(parseISO(urgentDoc.expiryDate), 'dd MMM yyyy')})`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right section - Stats and action */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-3 text-sm">
              {carer.compliantCount > 0 && (
                <span className="flex items-center gap-1">
                  <StatusDot status="compliant" size="sm" />
                  <span className="text-slate-600">{carer.compliantCount}</span>
                </span>
              )}
              {carer.expiringCount > 0 && (
                <span className="flex items-center gap-1">
                  <StatusDot status="expiring_soon" size="sm" />
                  <span className="text-slate-600">{carer.expiringCount}</span>
                </span>
              )}
              {carer.expiredCount > 0 && (
                <span className="flex items-center gap-1">
                  <StatusDot status="expired" size="sm" />
                  <span className="text-slate-600">{carer.expiredCount}</span>
                </span>
              )}
            </div>

            <Button variant="ghost" size="sm" className="flex-shrink-0">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
