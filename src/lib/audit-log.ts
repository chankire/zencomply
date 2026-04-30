/**
 * Audit Logging for GDPR Article 5(2) Accountability
 *
 * Required under GDPR to demonstrate compliance with data protection principles.
 * Logs are encrypted and stored separately from main application data.
 */

import { encryptData, decryptData, isEncryptionAvailable } from './encryption';

const AUDIT_LOG_KEY = 'auditready_audit_log';
const MAX_LOG_ENTRIES = 10000; // Prevent unbounded growth

/**
 * Audit event types
 */
export type AuditEventType =
  | 'DOCUMENT_UPLOADED'
  | 'DOCUMENT_ANALYZED'
  | 'DOCUMENT_DELETED'
  | 'CARER_DELETED'
  | 'CARER_MERGED'
  | 'DATA_EXPORTED'
  | 'DATA_CLEARED'
  | 'DATA_IMPORTED'
  | 'PRIVACY_CONSENT_GIVEN'
  | 'PRIVACY_CONSENT_WITHDRAWN'
  | 'SUBJECT_ACCESS_REQUEST'
  | 'DATA_RECTIFICATION'
  | 'DATA_ERASURE'
  | 'DEMO_DATA_LOADED'
  | 'ENCRYPTION_KEY_GENERATED'
  | 'ENCRYPTION_KEY_CLEARED'
  | 'RETENTION_POLICY_APPLIED'
  | 'AUDIT_LOG_EXPORTED'
  | 'AUDIT_LOG_CLEARED';

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  timestamp: string;
  eventType: AuditEventType;
  description: string;
  details?: Record<string, unknown>;
  userAgent?: string;
  ipAddress?: string; // Not collected by default for privacy
  dataSubject?: string; // Person name if applicable
}

/**
 * Audit log storage structure
 */
interface AuditLogStorage {
  entries: AuditLogEntry[];
  created: string;
  lastUpdated: string;
  version: string;
}

const AUDIT_VERSION = '1.0.0';

/**
 * Get all audit log entries (decrypted)
 */
export async function getAuditLogs(): Promise<AuditLogEntry[]> {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const rawData = localStorage.getItem(AUDIT_LOG_KEY);
    if (!rawData) {
      return [];
    }

    let jsonData: string;
    if (isEncryptionAvailable()) {
      try {
        jsonData = await decryptData(rawData);
      } catch (error) {
        console.error('Failed to decrypt audit logs:', error);
        return [];
      }
    } else {
      jsonData = rawData;
    }

    const storage: AuditLogStorage = JSON.parse(jsonData);
    return storage.entries || [];
  } catch (error) {
    console.error('Failed to read audit logs:', error);
    return [];
  }
}

/**
 * Save audit logs (encrypted)
 */
async function saveAuditLogs(entries: AuditLogEntry[]): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    const storage: AuditLogStorage = {
      entries,
      created: localStorage.getItem(`${AUDIT_LOG_KEY}_created`) || new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      version: AUDIT_VERSION,
    };

    const jsonData = JSON.stringify(storage);

    let dataToStore: string;
    if (isEncryptionAvailable()) {
      dataToStore = await encryptData(jsonData);
    } else {
      console.warn('⚠️ Audit logs stored unencrypted - encryption not available');
      dataToStore = jsonData;
    }

    localStorage.setItem(AUDIT_LOG_KEY, dataToStore);

    // Store creation timestamp separately (unencrypted) for metadata
    if (!localStorage.getItem(`${AUDIT_LOG_KEY}_created`)) {
      localStorage.setItem(`${AUDIT_LOG_KEY}_created`, new Date().toISOString());
    }
  } catch (error) {
    console.error('Failed to save audit logs:', error);
    throw new Error('Failed to save audit log entry');
  }
}

/**
 * Log an audit event
 */
export async function logAuditEvent(
  eventType: AuditEventType,
  description: string,
  options?: {
    details?: Record<string, unknown>;
    dataSubject?: string;
  }
): Promise<void> {
  try {
    const entries = await getAuditLogs();

    const newEntry: AuditLogEntry = {
      id: `audit_${Date.now()}_${globalThis.crypto.randomUUID().substring(0, 8)}`,
      timestamp: new Date().toISOString(),
      eventType,
      description,
      details: options?.details,
      dataSubject: options?.dataSubject,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    };

    entries.push(newEntry);

    // Enforce max entries (FIFO)
    if (entries.length > MAX_LOG_ENTRIES) {
      entries.splice(0, entries.length - MAX_LOG_ENTRIES);
    }

    await saveAuditLogs(entries);
  } catch (error) {
    // Audit logging failure should not break application
    console.error('Failed to log audit event:', error);
  }
}

/**
 * Export audit logs as JSON
 */
export async function exportAuditLogs(): Promise<string> {
  const entries = await getAuditLogs();

  await logAuditEvent('AUDIT_LOG_EXPORTED', 'Audit logs exported for review', {
    details: { entryCount: entries.length },
  });

  return JSON.stringify(entries, null, 2);
}

/**
 * Escape a value for CSV to prevent CSV injection attacks
 * Properly escapes quotes and handles formula injection
 */
function escapeCSVValue(value: string): string {
  // Convert to string and escape double quotes by doubling them
  const escaped = String(value).replace(/"/g, '""');
  // Prevent formula injection by prefixing with single quote if starts with =, +, -, @, \t, \r
  const sanitized = /^[=+\-@\t\r]/.test(escaped) ? `'${escaped}` : escaped;
  return `"${sanitized}"`;
}

/**
 * Export audit logs as CSV
 */
export async function exportAuditLogsCSV(): Promise<string> {
  const entries = await getAuditLogs();

  const headers = ['ID', 'Timestamp', 'Event Type', 'Description', 'Data Subject', 'User Agent'];
  const rows = entries.map(entry => [
    entry.id,
    entry.timestamp,
    entry.eventType,
    entry.description,
    entry.dataSubject || 'N/A',
    entry.userAgent || 'N/A',
  ]);

  const csv = [
    headers.map(h => escapeCSVValue(h)).join(','),
    ...rows.map(row => row.map(cell => escapeCSVValue(cell)).join(',')),
  ].join('\n');

  await logAuditEvent('AUDIT_LOG_EXPORTED', 'Audit logs exported as CSV', {
    details: { entryCount: entries.length, format: 'CSV' },
  });

  return csv;
}

/**
 * Clear audit logs (with audit entry!)
 */
export async function clearAuditLogs(reason?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    // Log the clearing action before clearing
    await logAuditEvent('AUDIT_LOG_CLEARED', `Audit logs cleared: ${reason || 'No reason provided'}`);

    // Get the final log
    const entries = await getAuditLogs();
    const lastEntry = entries[entries.length - 1];

    // Clear the logs but keep the last entry (the clearing event)
    await saveAuditLogs([lastEntry]);

    localStorage.removeItem(`${AUDIT_LOG_KEY}_created`);
  } catch (error) {
    console.error('Failed to clear audit logs:', error);
  }
}

/**
 * Get audit logs for a specific data subject (person)
 */
export async function getAuditLogsByDataSubject(personName: string): Promise<AuditLogEntry[]> {
  const allLogs = await getAuditLogs();
  return allLogs.filter(entry => entry.dataSubject === personName);
}

/**
 * Get audit logs by event type
 */
export async function getAuditLogsByEventType(eventType: AuditEventType): Promise<AuditLogEntry[]> {
  const allLogs = await getAuditLogs();
  return allLogs.filter(entry => entry.eventType === eventType);
}

/**
 * Get audit logs within a date range
 */
export async function getAuditLogsByDateRange(
  startDate: Date,
  endDate: Date
): Promise<AuditLogEntry[]> {
  const allLogs = await getAuditLogs();
  return allLogs.filter(entry => {
    const entryDate = new Date(entry.timestamp);
    return entryDate >= startDate && entryDate <= endDate;
  });
}

/**
 * Get audit log statistics
 */
export async function getAuditLogStats(): Promise<{
  totalEntries: number;
  eventTypeCounts: Record<AuditEventType, number>;
  dateRange: { earliest: string; latest: string } | null;
  dataSubjects: string[];
}> {
  const allLogs = await getAuditLogs();

  const eventTypeCounts: Record<string, number> = {};
  const dataSubjects = new Set<string>();

  allLogs.forEach(entry => {
    eventTypeCounts[entry.eventType] = (eventTypeCounts[entry.eventType] || 0) + 1;
    if (entry.dataSubject) {
      dataSubjects.add(entry.dataSubject);
    }
  });

  const dateRange = allLogs.length > 0
    ? {
        earliest: allLogs[0].timestamp,
        latest: allLogs[allLogs.length - 1].timestamp,
      }
    : null;

  return {
    totalEntries: allLogs.length,
    eventTypeCounts: eventTypeCounts as Record<AuditEventType, number>,
    dateRange,
    dataSubjects: Array.from(dataSubjects),
  };
}
