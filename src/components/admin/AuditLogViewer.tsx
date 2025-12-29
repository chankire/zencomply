'use client';

import { useState, useEffect } from 'react';
import { Shield, Download, Filter, Search, Calendar, Trash2, Eye, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  getAuditLogs,
  exportAuditLogs,
  exportAuditLogsCSV,
  clearAuditLogs,
  getAuditLogStats,
  type AuditLogEntry,
  type AuditEventType,
} from '@/lib/audit-log';
import { format } from 'date-fns';

export function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLogEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEventType, setFilterEventType] = useState<AuditEventType | 'all'>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadLogs = async () => {
    setIsLoading(true);
    try {
      const [auditLogs, auditStats] = await Promise.all([
        getAuditLogs(),
        getAuditLogStats(),
      ]);
      setLogs(auditLogs);
      setFilteredLogs(auditLogs);
      setStats(auditStats);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    let filtered = logs;

    // Filter by event type
    if (filterEventType !== 'all') {
      filtered = filtered.filter(log => log.eventType === filterEventType);
    }

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        log =>
          log.description.toLowerCase().includes(term) ||
          log.eventType.toLowerCase().includes(term) ||
          log.dataSubject?.toLowerCase().includes(term)
      );
    }

    setFilteredLogs(filtered);
  }, [logs, filterEventType, searchTerm]);

  const handleExportJSON = async () => {
    const json = await exportAuditLogs();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await loadLogs();
  };

  const handleExportCSV = async () => {
    const csv = await exportAuditLogsCSV();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    await loadLogs();
  };

  const handleClearLogs = async () => {
    if (
      window.confirm(
        'Are you sure you want to clear audit logs? This action cannot be undone.\n\n' +
        'Note: The last entry (this clearing action) will be retained for accountability.'
      )
    ) {
      const reason = window.prompt('Enter reason for clearing logs:');
      if (reason) {
        await clearAuditLogs(reason);
        await loadLogs();
      }
    }
  };

  const getEventTypeColor = (eventType: AuditEventType) => {
    if (eventType.includes('ERROR') || eventType.includes('ERASURE')) {
      return 'text-red-600 bg-red-50';
    }
    if (eventType.includes('EXPORT') || eventType.includes('ACCESS')) {
      return 'text-blue-600 bg-blue-50';
    }
    if (eventType.includes('CONSENT')) {
      return 'text-purple-600 bg-purple-50';
    }
    if (eventType.includes('UPLOAD') || eventType.includes('ANALYZED')) {
      return 'text-green-600 bg-green-50';
    }
    return 'text-gray-600 bg-gray-50';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-600" />
            Audit Logs
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            GDPR Article 5(2) - Accountability & Processing Records
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={loadLogs} className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Download className="w-4 h-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportJSON}>
                Export as JSON
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportCSV}>
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            onClick={handleClearLogs}
            className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </Button>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Entries</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.totalEntries}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Data Subjects</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stats.dataSubjects.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Date Range</CardTitle>
            </CardHeader>
            <CardContent>
              {stats.dateRange ? (
                <div className="text-sm text-gray-600">
                  {format(new Date(stats.dateRange.earliest), 'MMM d, yyyy')} -{' '}
                  {format(new Date(stats.dateRange.latest), 'MMM d, yyyy')}
                </div>
              ) : (
                <div className="text-sm text-gray-500">No logs yet</div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search logs..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Filter className="w-4 h-4" />
              {filterEventType === 'all' ? 'All Events' : filterEventType}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-96 overflow-y-auto">
            <DropdownMenuItem onClick={() => setFilterEventType('all')}>
              All Events
            </DropdownMenuItem>
            {stats &&
              Object.keys(stats.eventTypeCounts).map((type: string) => (
                <DropdownMenuItem
                  key={type}
                  onClick={() => setFilterEventType(type as AuditEventType)}
                >
                  {type} ({stats.eventTypeCounts[type as AuditEventType]})
                </DropdownMenuItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
          <CardDescription>
            Showing {filteredLogs.length} of {logs.length} log entries
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Shield className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No audit logs found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLogs.map(log => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedLog(log)}
                >
                  <Calendar className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${getEventTypeColor(
                          log.eventType
                        )}`}
                      >
                        {log.eventType}
                      </span>
                      <span className="text-xs text-gray-500">
                        {format(new Date(log.timestamp), 'MMM d, yyyy HH:mm:ss')}
                      </span>
                    </div>
                    <p className="text-sm text-gray-900">{log.description}</p>
                    {log.dataSubject && (
                      <p className="text-xs text-gray-600 mt-1">
                        Data Subject: {log.dataSubject}
                      </p>
                    )}
                  </div>
                  <Button variant="ghost" size="sm" className="flex-shrink-0">
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Log Detail Dialog */}
      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Audit Log Details</DialogTitle>
            <DialogDescription>
              {selectedLog && format(new Date(selectedLog.timestamp), 'PPpp')}
            </DialogDescription>
          </DialogHeader>

          {selectedLog && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-1">Event Type</h4>
                <span
                  className={`text-sm px-2 py-1 rounded-full font-medium ${getEventTypeColor(
                    selectedLog.eventType
                  )}`}
                >
                  {selectedLog.eventType}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-1">Description</h4>
                <p className="text-sm text-gray-900">{selectedLog.description}</p>
              </div>

              {selectedLog.dataSubject && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-1">Data Subject</h4>
                  <p className="text-sm text-gray-900">{selectedLog.dataSubject}</p>
                </div>
              )}

              {selectedLog.details && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-1">Details</h4>
                  <pre className="text-xs bg-gray-50 p-3 rounded-lg overflow-x-auto">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              )}

              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-1">User Agent</h4>
                <p className="text-xs text-gray-600 break-all">
                  {selectedLog.userAgent || 'N/A'}
                </p>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-1">Log ID</h4>
                <p className="text-xs text-gray-600 font-mono">{selectedLog.id}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
