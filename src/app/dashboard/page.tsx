'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { ComplianceMetrics } from '@/components/dashboard/ComplianceMetrics';
import { CarerTable } from '@/components/dashboard/CarerTable';
import { ExportButton } from '@/components/export/ExportButton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Carer, ComplianceMetrics as Metrics, ActionItem } from '@/types';
import { getCarers } from '@/lib/storage';
import { calculateMetrics, generateActionItems } from '@/lib/compliance-rules';
import { Upload, AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';
import { loadDemoData } from '@/lib/demo-data';

export default function DashboardPage() {
  const router = useRouter();
  const [carers, setCarers] = useState<Carer[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setIsLoading(true);
    try {
      const loadedCarers = getCarers();
      setCarers(loadedCarers);
      setMetrics(calculateMetrics(loadedCarers));
      setActionItems(generateActionItems(loadedCarers));
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadDemo = async () => {
    setIsLoading(true);
    await loadDemoData();
    loadData();
  };

  const urgentItems = actionItems.filter(i => i.priority === 'urgent');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="w-8 h-8 text-slate-400 animate-spin" />
          </div>
        </main>
      </div>
    );
  }

  if (carers.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-lg mx-auto text-center py-20">
            <div className="mx-auto w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-6">
              <Upload className="w-8 h-8 text-slate-400" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              No Documents Yet
            </h2>
            <p className="text-slate-600 mb-6">
              Upload compliance documents or load demo data to see your compliance dashboard.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={() => router.push('/')} className="gap-2">
                <Upload className="w-4 h-4" />
                Upload Documents
              </Button>
              <Button variant="outline" onClick={handleLoadDemo} className="gap-2">
                <Sparkles className="w-4 h-4" />
                Load Demo Data
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Compliance Dashboard
            </h1>
            <p className="text-slate-600 mt-1">
              Real-time overview of carer compliance status
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
            <ExportButton carers={carers} />
          </div>
        </div>

        {/* Urgent alerts */}
        {urgentItems.length > 0 && (
          <Alert variant="destructive" className="mb-6 border-red-300 bg-red-50">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Urgent Action Required</AlertTitle>
            <AlertDescription>
              <ul className="mt-2 space-y-1">
                {urgentItems.slice(0, 3).map((item, index) => (
                  <li key={index} className="text-sm">
                    <strong>{item.carerName}:</strong> {item.issue}
                  </li>
                ))}
                {urgentItems.length > 3 && (
                  <li className="text-sm text-red-700">
                    + {urgentItems.length - 3} more items requiring attention
                  </li>
                )}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Metrics */}
        {metrics && (
          <div className="mb-8">
            <ComplianceMetrics metrics={metrics} />
          </div>
        )}

        {/* Carers list */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Carer Compliance Status</CardTitle>
              <span className="text-sm text-slate-500">
                {carers.length} carers
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <CarerTable carers={carers} />
          </CardContent>
        </Card>

        {/* HIQA 2025-2026 Note */}
        <div className="mt-8 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
          <h3 className="font-semibold text-emerald-800 mb-2">
            HIQA 2025-2026 Compliance Notes
          </h3>
          <ul className="text-sm text-emerald-700 space-y-1">
            <li>• Home Support Services regulation coming into force - ensure all carers have required training</li>
            <li>• Garda Vetting re-vetting required every 3 years per National Vetting Bureau Acts</li>
            <li>• Safeguarding training mandatory under Draft National Standards for Home Support Services</li>
            <li>• New notification timelines require faster reporting to HIQA</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
