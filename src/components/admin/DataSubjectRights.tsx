'use client';

import { useState, useEffect } from 'react';
import { UserCheck, Download, Trash2, FileSearch, Edit, AlertTriangle, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  generateSubjectAccessRequest,
  exportPersonalDataPortable,
  erasePersonalData,
  getAllDataSubjects,
  type SubjectAccessRequestResponse,
} from '@/lib/data-subject-rights';
import { format } from 'date-fns';

export function DataSubjectRights() {
  const [dataSubjects, setDataSubjects] = useState<any[]>([]);
  const [selectedPerson, setSelectedPerson] = useState('');
  const [sarResponse, setSarResponse] = useState<SubjectAccessRequestResponse | null>(null);
  const [showSAR, setShowSAR] = useState(false);
  const [showErasure, setShowErasure] = useState(false);
  const [erasureReason, setErasureReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadDataSubjects = async () => {
    setIsLoading(true);
    try {
      const subjects = await getAllDataSubjects();
      setDataSubjects(subjects);
    } catch (error) {
      console.error('Failed to load data subjects:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDataSubjects();
  }, []);

  const handleSubjectAccessRequest = async (personName: string) => {
    setIsLoading(true);
    try {
      const response = await generateSubjectAccessRequest(personName);
      setSarResponse(response);
      setSelectedPerson(personName);
      setShowSAR(true);
    } catch (error) {
      console.error('Failed to generate SAR:', error);
      alert('Failed to generate Subject Access Request');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportPortable = async (personName: string) => {
    setIsLoading(true);
    try {
      const json = await exportPersonalDataPortable(personName);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `personal-data-${personName.replace(/\s+/g, '-')}-${format(
        new Date(),
        'yyyy-MM-dd'
      )}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export data:', error);
      alert('Failed to export personal data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleErasure = async () => {
    if (!erasureReason.trim()) {
      alert('Please provide a reason for erasure');
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to PERMANENTLY DELETE all data for ${selectedPerson}?\n\n` +
        'This action cannot be undone.\n\n' +
        'Audit logs will be retained for accountability purposes.'
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await erasePersonalData(selectedPerson, erasureReason);
      alert(
        `Data erasure completed:\n\n` +
        `Documents deleted: ${result.documentsDeleted}\n` +
        `Audit logs retained: ${result.auditLogsRetained} (for accountability)`
      );
      setShowErasure(false);
      setErasureReason('');
      await loadDataSubjects();
    } catch (error) {
      console.error('Failed to erase data:', error);
      alert('Failed to erase personal data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadSAR = () => {
    if (!sarResponse) return;

    const json = JSON.stringify(sarResponse, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SAR-${sarResponse.dataSubject.replace(/\s+/g, '-')}-${format(
      new Date(sarResponse.requestDate),
      'yyyy-MM-dd'
    )}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <UserCheck className="w-6 h-6 text-emerald-600" />
          Data Subject Rights (DSR)
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          GDPR Articles 15-22 - Manage data subject requests
        </p>
      </div>

      {/* Info Alert */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertTitle>GDPR Data Subject Rights</AlertTitle>
        <AlertDescription className="text-sm">
          Data subjects have the right to access, rectify, erase, restrict, and port their data.
          All actions are logged for accountability (GDPR Article 5(2)).
        </AlertDescription>
      </Alert>

      {/* Data Subjects List */}
      <Card>
        <CardHeader>
          <CardTitle>Data Subjects in System</CardTitle>
          <CardDescription>
            {dataSubjects.length} individuals with personal data stored
          </CardDescription>
        </CardHeader>
        <CardContent>
          {dataSubjects.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <UserCheck className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No data subjects found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dataSubjects.map(subject => (
                <div
                  key={subject.normalizedName}
                  className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{subject.name}</h3>
                    <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-600">
                      <span>{subject.documentCount} documents</span>
                      <span>•</span>
                      <span>
                        Oldest: {format(new Date(subject.oldestDocument), 'MMM d, yyyy')}
                      </span>
                      <span>•</span>
                      <span>
                        Newest: {format(new Date(subject.newestDocument), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSubjectAccessRequest(subject.name)}
                      disabled={isLoading}
                      className="gap-2"
                    >
                      <FileSearch className="w-4 h-4" />
                      SAR
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportPortable(subject.name)}
                      disabled={isLoading}
                      className="gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Export
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedPerson(subject.name);
                        setShowErasure(true);
                      }}
                      disabled={isLoading}
                      className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      Erase
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Subject Access Request Dialog */}
      <Dialog open={showSAR} onOpenChange={setShowSAR}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Subject Access Request (SAR)</DialogTitle>
            <DialogDescription>
              GDPR Article 15 - Right of Access for {selectedPerson}
            </DialogDescription>
          </DialogHeader>

          {sarResponse && (
            <div className="space-y-6">
              {/* Personal Data Section */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Personal Data</h3>
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <div className="text-xs text-blue-600 font-medium mb-1">Documents</div>
                      <div className="text-2xl font-bold text-blue-900">
                        {sarResponse.personalData.documents.length}
                      </div>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <div className="text-xs text-green-600 font-medium mb-1">Audit Logs</div>
                      <div className="text-2xl font-bold text-green-900">
                        {sarResponse.personalData.auditLogs.length}
                      </div>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-lg">
                      <div className="text-xs text-purple-600 font-medium mb-1">Compliance</div>
                      <div className="text-lg font-bold text-purple-900">
                        {sarResponse.personalData.compliance?.overallStatus || 'N/A'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Processing Information */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Processing Information</h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-700 mb-1">Purposes</h4>
                    <ul className="list-disc ml-5 text-gray-600 space-y-0.5">
                      {sarResponse.dataProcessingInfo.purposes.map((purpose, i) => (
                        <li key={i}>{purpose}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-gray-700 mb-1">Legal Basis</h4>
                    <ul className="list-disc ml-5 text-gray-600 space-y-0.5">
                      {sarResponse.dataProcessingInfo.legalBasis.map((basis, i) => (
                        <li key={i}>{basis}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-gray-700 mb-1">Recipients</h4>
                    <ul className="list-disc ml-5 text-gray-600 space-y-0.5">
                      {sarResponse.dataProcessingInfo.recipients.map((recipient, i) => (
                        <li key={i}>{recipient}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-gray-700 mb-1">Retention Period</h4>
                    <p className="text-gray-600">{sarResponse.dataProcessingInfo.retentionPeriod}</p>
                  </div>
                </div>
              </div>

              {/* Data Subject Rights */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Your Rights</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {sarResponse.dataProcessingInfo.dataSubjectRights.map((right, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 bg-gray-50 rounded">
                      <Shield className="w-3 h-3 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700">{right}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSAR(false)}>
              Close
            </Button>
            <Button onClick={handleDownloadSAR} className="gap-2">
              <Download className="w-4 h-4" />
              Download SAR
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Erasure Dialog */}
      <Dialog open={showErasure} onOpenChange={setShowErasure}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              Erase Personal Data
            </DialogTitle>
            <DialogDescription>
              GDPR Article 17 - Right to Erasure ("Right to be Forgotten")
            </DialogDescription>
          </DialogHeader>

          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Permanent Deletion</AlertTitle>
            <AlertDescription className="text-sm">
              This will permanently delete all documents for <strong>{selectedPerson}</strong>.
              Audit logs will be retained for accountability purposes.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                Reason for Erasure <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="e.g., Data subject request, No longer necessary for processing..."
                value={erasureReason}
                onChange={e => setErasureReason(e.target.value)}
              />
              <p className="text-xs text-gray-500 mt-1">
                Required for audit trail and legal compliance
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowErasure(false);
                setErasureReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleErasure}
              disabled={isLoading || !erasureReason.trim()}
              className="gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Erase Data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
