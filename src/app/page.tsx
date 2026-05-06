'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Header } from '@/components/Header';
import { DropZone } from '@/components/upload/DropZone';
import { FileList } from '@/components/upload/FileList';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GlassCard, GlassCardContent, GlassCardDescription, GlassCardHeader, GlassCardTitle } from '@/components/ui/glass-card';
import { UploadProgress, ExtractedDocument } from '@/types';
import { addDocuments, clearStorage, hasDemoData } from '@/lib/storage';
import { storeFileForPreview } from '@/lib/file-store';
import { ArrowRight, Sparkles, Clock, Shield, FileSearch, Trash2, Database, Zap, AlertCircle, User, X } from 'lucide-react';
import { loadDemoData } from '@/lib/demo-data';
import { isDemoUser, getCurrentUser } from '@/lib/demo-auth';
import { OnboardingWizard, useOnboarding } from '@/components/onboarding/OnboardingWizard';
import { CarerCombobox, StaffMember } from '@/components/upload/CarerCombobox';

export default function UploadPage() {
  const router = useRouter();
  const { show: showOnboarding, dismiss: dismissOnboarding } = useOnboarding();
  const [files, setFiles] = useState<UploadProgress[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [hasExistingData, setHasExistingData] = useState(false);
  const [showDemoWarning, setShowDemoWarning] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  // Check for existing data, user type, and fetch org staff list on mount
  useEffect(() => {
    hasDemoData().then(setHasExistingData);
    setIsDemo(isDemoUser());

    // Fetch org-specific carer name list (returns empty array if not authorised)
    const user = getCurrentUser();
    if (user?.email) {
      fetch('/api/staff-names', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      })
        .then(r => r.json())
        .then(data => {
          if (Array.isArray(data.carers) && data.carers.length > 0) {
            setStaffList(data.carers as StaffMember[]);
          }
        })
        .catch(() => { /* non-critical — falls back to free-text input */ });
    }
  }, []);

  const processFiles = useCallback(async (selectedFiles: File[], carerNameHint?: string) => {
    // Create upload progress entries
    const newFiles: UploadProgress[] = selectedFiles.map(file => ({
      fileId: `${Date.now()}_${globalThis.crypto.randomUUID().substring(0, 8)}`,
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
        // manualCarerName → set only when user typed a name (used for grouping + mismatch)
        // folderHint      → auto-detected from folder drop (Claude extraction context only)
        const formData = new FormData();
        formData.append('file', file);
        const manualName = carerName.trim();
        const isManual = !!manualName;
        if (isManual) {
          formData.append('manualCarerName', manualName);
        } else if (carerNameHint) {
          // Folder-derived hint: Claude context only, not for grouping
          formData.append('folderHint', carerNameHint);
        }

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
          // Vercel infrastructure may return plain-text errors (e.g. 413 Entity Too Large)
          // before our code runs — handle non-JSON responses gracefully
          const contentType = response.headers.get('content-type') ?? '';
          let errorMessage = `Analysis failed (${response.status})`;
          if (contentType.includes('application/json')) {
            try {
              const err = await response.json();
              errorMessage = err.error || errorMessage;
            } catch { /* ignore */ }
          } else if (response.status === 413) {
            errorMessage = 'File too large — please keep files under 4.5 MB. Compress the PDF before uploading.';
          } else if (response.status === 504 || response.status === 502) {
            errorMessage = 'Processing timed out — the document may be too complex. Try a smaller file.';
          }
          throw new Error(errorMessage);
        }

        const { document } = await response.json();
        processedDocs.push(document);

        // Persist each document immediately so dashboard sees it even if user
        // navigates away before the full batch completes (fixes data loss race condition)
        await addDocuments([document]);
        setHasExistingData(true);

        // Store file in memory for preview on dashboard (session only, not persisted)
        try { await storeFileForPreview(document.id, file); } catch { /* non-critical */ }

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

    setIsProcessing(false);
  }, []);

  // Carer name entered manually before upload — takes priority over folder name
  const [carerName, setCarerName] = useState('');
  const [pendingCarerHint, setPendingCarerHint] = useState<string | undefined>();

  const handleFilesSelected = useCallback(async (selectedFiles: File[], carerNameHint?: string) => {
    // Manual carer name always wins over folder-derived hint
    const effectiveHint = carerName.trim() || carerNameHint;
    if (hasExistingData) {
      setPendingFiles(selectedFiles);
      setPendingCarerHint(effectiveHint);
      setShowDemoWarning(true);
    } else {
      await processFiles(selectedFiles, effectiveHint);
    }
  }, [carerName, hasExistingData, processFiles]);

  const handleReplaceAndUpload = useCallback(async () => {
    setShowDemoWarning(false);
    await clearStorage();
    setHasExistingData(false);
    await processFiles(pendingFiles, pendingCarerHint);
    setPendingFiles([]);
    setPendingCarerHint(undefined);
  }, [pendingFiles, pendingCarerHint, processFiles]);

  const handleAddAlongside = useCallback(async () => {
    setShowDemoWarning(false);
    await processFiles(pendingFiles, pendingCarerHint);
    setPendingFiles([]);
    setPendingCarerHint(undefined);
  }, [pendingFiles, pendingCarerHint, processFiles]);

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

  const handleClearData = useCallback(async () => {
    await clearStorage();
    setFiles([]);
    setProcessedCount(0);
    setHasExistingData(false);
  }, []);

  const completedFiles = files.filter(f => f.status === 'complete');
  const hasData = hasExistingData || completedFiles.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <Header />

      {/* First-time onboarding wizard — shows once per account */}
      {showOnboarding && <OnboardingWizard onDismiss={dismissOnboarding} />}

      {/* Demo data warning dialog */}
      {showDemoWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
          >
            <div className="flex items-start gap-4 mb-5">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Demo data is loaded</h3>
                <p className="text-sm text-gray-600">
                  There is existing data in the system. Would you like to replace it with your real documents, or add alongside the existing data?
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Button onClick={handleReplaceAndUpload} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                Replace with real documents
              </Button>
              <Button variant="outline" onClick={handleAddAlongside} className="w-full">
                Add alongside existing data
              </Button>
              <Button variant="ghost" onClick={() => { setShowDemoWarning(false); setPendingFiles([]); }} className="w-full text-gray-500">
                Cancel
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium mb-6"
          >
            <Zap className="w-4 h-4" />
            Save 97% of Audit Time
          </motion.div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 tracking-tight">
            HSE Compliance
            <br />
            <span className="bg-gradient-to-r from-sky-500 to-blue-600 bg-clip-text text-transparent">
              Made Simple
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Upload carer documents and let AI instantly verify HSE compliance.
            <br />
            <span className="text-blue-600 font-semibold">From 45 minutes to 5 minutes per carer audit.</span>
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          {/* Upload zone */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <GlassCard className="mb-8">
              <GlassCardContent className="pt-6 pb-8">
                {/* Step 1: Select carer before upload */}
                <div className={`mb-6 rounded-xl border-2 p-4 transition-colors ${carerName.trim() ? 'border-blue-400 bg-blue-50' : 'border-dashed border-slate-300 bg-slate-50'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs font-bold">1</span>
                    </div>
                    <label className="text-sm font-bold text-slate-800">
                      {staffList.length > 0 ? 'Select the carer' : 'Enter the carer’s name'}
                    </label>
                    <span className="text-xs text-slate-400 font-normal">(then drop their documents below)</span>
                  </div>

                  {staffList.length > 0 ? (
                    /* Org staff list loaded — show searchable combobox */
                    <CarerCombobox
                      staffList={staffList}
                      value={carerName}
                      onChange={setCarerName}
                      disabled={isProcessing}
                    />
                  ) : (
                    /* No staff list — free-text fallback */
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={carerName}
                        onChange={e => setCarerName(e.target.value)}
                        placeholder="e.g. Brigid O'Sullivan"
                        disabled={isProcessing}
                        className="w-full pl-9 pr-10 py-3 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                      />
                      {carerName && (
                        <button
                          onClick={() => setCarerName('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          title="Clear carer name"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}

                  {carerName.trim() ? (
                    <p className="mt-2 text-xs text-blue-700 font-medium flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block" />
                      All documents uploaded below will be grouped under <strong>&ldquo;{carerName.trim()}&rdquo;</strong>
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      {staffList.length > 0
                        ? `Select a carer from your ${staffList.length}-person staff list before uploading.`
                        : 'Without a name, documents are grouped by the name ZenComply finds inside each file.'}
                    </p>
                  )}
                </div>

                <DropZone
                  onFilesSelected={handleFilesSelected}
                  disabled={isProcessing}
                />
              </GlassCardContent>
            </GlassCard>
          </motion.div>

          {/* File list */}
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <GlassCard className="mb-8">
                <GlassCardHeader>
                  <div className="flex items-center justify-between">
                    <GlassCardTitle>Processing Documents</GlassCardTitle>
                    <span className="text-sm text-gray-500 font-medium">
                      {completedFiles.length} of {files.length} complete
                    </span>
                  </div>
                </GlassCardHeader>
                <GlassCardContent>
                  <FileList files={files} onRemove={handleRemoveFile} />

                  {completedFiles.length > 0 && !isProcessing && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mt-6 pt-6 border-t border-gray-200/50 flex justify-end"
                    >
                      <Button onClick={handleViewDashboard} size="lg" className="gap-2">
                        View Dashboard
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </motion.div>
                  )}
                </GlassCardContent>
              </GlassCard>
            </motion.div>
          )}

          {/* Demo data section — visible to demo admin only */}
          {isDemo && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <GlassCard className="border-2 border-dashed border-emerald-300/50 bg-gradient-to-br from-emerald-50/50 to-white/50">
                <GlassCardHeader>
                  <GlassCardTitle className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-emerald-600" />
                    Demo Mode
                  </GlassCardTitle>
                  <GlassCardDescription>
                    Load sample data with 5 carers at different HSE compliance tiers
                  </GlassCardDescription>
                </GlassCardHeader>
                <GlassCardContent>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="outline"
                      onClick={handleLoadDemoData}
                      disabled={isLoadingDemo}
                      size="lg"
                      className="gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      {isLoadingDemo ? 'Loading...' : 'Load Demo Data'}
                    </Button>

                    {hasData && (
                      <>
                        <Button
                          variant="outline"
                          onClick={handleViewDashboard}
                          size="lg"
                          className="gap-2"
                        >
                          <ArrowRight className="w-4 h-4" />
                          Go to Dashboard
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={handleClearData}
                          size="lg"
                          className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                          Clear Data
                        </Button>
                      </>
                    )}
                  </div>
                </GlassCardContent>
              </GlassCard>
            </motion.div>
          )}

          {/* Go to dashboard shortcut for real users with existing data */}
          {!isDemo && hasData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex justify-center gap-3"
            >
              <Button variant="outline" onClick={handleViewDashboard} size="lg" className="gap-2">
                <ArrowRight className="w-4 h-4" />
                Go to Dashboard
              </Button>
              <Button
                variant="ghost"
                onClick={handleClearData}
                size="lg"
                className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
                Clear Data
              </Button>
            </motion.div>
          )}

          {/* Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6"
          >
            <GlassCard hover={true} gradient="emerald" className="text-center">
              <GlassCardContent className="pt-8 pb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.6, type: "spring" }}
                  className="mx-auto w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mb-4"
                >
                  <Clock className="w-7 h-7 text-emerald-600" />
                </motion.div>
                <h3 className="font-bold text-gray-900 mb-2 text-lg">97% Time Savings</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Automated extraction and compliance checking
                </p>
              </GlassCardContent>
            </GlassCard>

            <GlassCard hover={true} gradient="blue" className="text-center">
              <GlassCardContent className="pt-8 pb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.7, type: "spring" }}
                  className="mx-auto w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mb-4"
                >
                  <FileSearch className="w-7 h-7 text-blue-600" />
                </motion.div>
                <h3 className="font-bold text-gray-900 mb-2 text-lg">AI-Powered Extraction</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Automatically detects document types and dates
                </p>
              </GlassCardContent>
            </GlassCard>

            <GlassCard hover={true} gradient="purple" className="text-center">
              <GlassCardContent className="pt-8 pb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.8, type: "spring" }}
                  className="mx-auto w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center mb-4"
                >
                  <Shield className="w-7 h-7 text-purple-600" />
                </motion.div>
                <h3 className="font-bold text-gray-900 mb-2 text-lg">HSE Audit V3.5 Ready</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  7 scored sections, 40+ questions, 5-tier scoring
                </p>
              </GlassCardContent>
            </GlassCard>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
