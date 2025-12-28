'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { DropZone } from '@/components/upload/DropZone';
import { FileList } from '@/components/upload/FileList';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { UploadProgress, ExtractedDocument } from '@/types';
import { addDocuments, clearStorage, hasDemoData } from '@/lib/storage';
import { ArrowRight, Sparkles, Clock, Shield, FileSearch, Trash2, Database } from 'lucide-react';
import { loadDemoData } from '@/lib/demo-data';

export default function UploadPage() {
  const router = useRouter();
  const [files, setFiles] = useState<UploadProgress[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);

  const handleFilesSelected = useCallback(async (selectedFiles: File[]) => {
    // Create upload progress entries
    const newFiles: UploadProgress[] = selectedFiles.map(file => ({
      fileId: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      fileName: file.name,
      status: 'pending',
      progress: 0,
    }));

    setFiles(prev => [...prev, ...newFiles]);
    setIsProcessing(true);

    // Process files sequentially to avoid rate limiting
    const processedDocs: ExtractedDocument[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const fileId = newFiles[i].fileId;

      try {
        // Update status to uploading
        setFiles(prev =>
          prev.map(f =>
            f.fileId === fileId
              ? { ...f, status: 'uploading', progress: 30 }
              : f
          )
        );

        // Create form data
        const formData = new FormData();
        formData.append('file', file);

        // Update status to processing
        setFiles(prev =>
          prev.map(f =>
            f.fileId === fileId
              ? { ...f, status: 'processing', progress: 60 }
              : f
          )
        );

        // Send to API
        const response = await fetch('/api/analyze', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Analysis failed');
        }

        const { document } = await response.json();
        processedDocs.push(document);

        // Update status to complete
        setFiles(prev =>
          prev.map(f =>
            f.fileId === fileId
              ? { ...f, status: 'complete', progress: 100, document }
              : f
          )
        );

        setProcessedCount(prev => prev + 1);
      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);

        setFiles(prev =>
          prev.map(f =>
            f.fileId === fileId
              ? {
                ...f,
                status: 'error',
                progress: 0,
                error: error instanceof Error ? error.message : 'Failed to process file',
              }
              : f
          )
        );
      }
    }

    // Save all processed documents
    if (processedDocs.length > 0) {
      addDocuments(processedDocs);
    }

    setIsProcessing(false);
  }, []);

  const handleRemoveFile = useCallback((fileId: string) => {
    setFiles(prev => prev.filter(f => f.fileId !== fileId));
  }, []);

  const handleViewDashboard = useCallback(() => {
    router.push('/dashboard');
  }, [router]);

  const handleLoadDemoData = useCallback(async () => {
    setIsLoadingDemo(true);
    try {
      await loadDemoData();
      router.push('/dashboard');
    } catch (error) {
      console.error('Failed to load demo data:', error);
    } finally {
      setIsLoadingDemo(false);
    }
  }, [router]);

  const handleClearData = useCallback(() => {
    clearStorage();
    setFiles([]);
    setProcessedCount(0);
  }, []);

  const completedFiles = files.filter(f => f.status === 'complete');
  const hasData = hasDemoData() || completedFiles.length > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero section */}
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Upload Compliance Documents
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Drop your carer HR files and let AI extract compliance data instantly.
            <br />
            <span className="text-emerald-600 font-medium">45 minutes → 5 minutes per file.</span>
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          {/* Upload zone */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <DropZone
                onFilesSelected={handleFilesSelected}
                disabled={isProcessing}
              />
            </CardContent>
          </Card>

          {/* File list */}
          {files.length > 0 && (
            <Card className="mb-6">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Processing Documents</CardTitle>
                  <span className="text-sm text-slate-500">
                    {completedFiles.length} of {files.length} complete
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <FileList files={files} onRemove={handleRemoveFile} />

                {completedFiles.length > 0 && !isProcessing && (
                  <div className="mt-4 pt-4 border-t flex justify-end">
                    <Button onClick={handleViewDashboard} className="gap-2">
                      View Dashboard
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Demo data section */}
          <Card className="border-dashed border-2 border-slate-300 bg-slate-50/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Database className="w-5 h-5 text-slate-500" />
                Demo Mode
              </CardTitle>
              <CardDescription>
                Load sample data to see AuditReady in action
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={handleLoadDemoData}
                  disabled={isLoadingDemo}
                  className="gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  {isLoadingDemo ? 'Loading...' : 'Load Demo Data (8 Documents)'}
                </Button>

                {hasData && (
                  <>
                    <Button
                      variant="outline"
                      onClick={handleViewDashboard}
                      className="gap-2"
                    >
                      <ArrowRight className="w-4 h-4" />
                      Go to Dashboard
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={handleClearData}
                      className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      Clear Data
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Features */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                <Clock className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">97% Time Savings</h3>
              <p className="text-sm text-slate-600">
                From 45 minutes to 5 minutes per carer file
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                <FileSearch className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">AI-Powered Extraction</h3>
              <p className="text-sm text-slate-600">
                Automatically detects document types and dates
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                <Shield className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="font-semibold text-slate-900 mb-1">HIQA 2025-2026 Ready</h3>
              <p className="text-sm text-slate-600">
                Built for upcoming home support regulations
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
