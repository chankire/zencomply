'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { exportToExcel, exportToPdf, exportHSEAuditReport, exportHSEExcel } from '@/lib/export';
import { Carer } from '@/types';

interface ExportButtonProps {
  carers: Carer[];
  organizationName?: string;
  disabled?: boolean;
}

export function ExportButton({ carers, organizationName = 'ZenComplyAI', disabled }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (format: 'hse-pdf' | 'hse-excel' | 'excel' | 'pdf') => {
    setIsExporting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));

      switch (format) {
        case 'hse-pdf':
          exportHSEAuditReport(carers, organizationName);
          break;
        case 'hse-excel':
          exportHSEExcel(carers, organizationName);
          break;
        case 'excel':
          exportToExcel(carers, organizationName);
          break;
        case 'pdf':
          exportToPdf(carers, organizationName);
          break;
      }
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="gap-2"
          disabled={disabled || carers.length === 0 || isExporting}
        >
          {isExporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>Export</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 bg-white border shadow-lg">
        <DropdownMenuItem onClick={() => handleExport('hse-pdf')} className="gap-2">
          <Shield className="w-4 h-4 text-emerald-600" />
          <span>HSE Audit Report (PDF)</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport('hse-excel')} className="gap-2">
          <Shield className="w-4 h-4 text-emerald-600" />
          <span>HSE Audit Report (Excel)</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleExport('pdf')} className="gap-2">
          <FileText className="w-4 h-4" />
          <span>Standard Report (PDF)</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport('excel')} className="gap-2">
          <FileSpreadsheet className="w-4 h-4" />
          <span>Standard Report (Excel)</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
