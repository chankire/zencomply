/**
 * Application Constants
 *
 * Centralized location for all magic numbers and configuration values.
 * This improves maintainability and makes the rationale behind values clear.
 */

// =============================================================================
// FILE UPLOAD CONSTANTS
// =============================================================================

/**
 * Maximum file size allowed for uploads (10MB)
 * Chosen to balance between allowing large compliance documents while
 * preventing DoS attacks and excessive API costs.
 */
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Maximum number of files that can be uploaded at once
 * Prevents overwhelming the API and ensures reasonable processing times.
 */
export const MAX_FILES_PER_UPLOAD = 50;

/**
 * Valid file extensions for compliance documents
 */
export const VALID_FILE_EXTENSIONS = ['pdf', 'docx', 'png', 'jpg', 'jpeg'] as const;

/**
 * Valid MIME types for compliance documents
 */
export const VALID_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
] as const;

// =============================================================================
// AI/CLAUDE CONSTANTS
// =============================================================================

/**
 * Maximum text length sent to Claude API for analysis
 * Balance between providing enough context and minimizing data transfer/costs.
 * 4000 characters is typically sufficient for compliance document extraction.
 */
export const MAX_TEXT_LENGTH = 4000;

/**
 * Claude model identifier
 * Using Claude Sonnet 4 for optimal balance of speed and accuracy
 */
export const CLAUDE_MODEL = 'claude-sonnet-4-20250514' as const;

// =============================================================================
// STORAGE CONSTANTS
// =============================================================================

/**
 * Current storage schema version
 * Used for data migration when schema changes
 */
export const STORAGE_VERSION = '1.0.0';

/**
 * localStorage key for main application data
 */
export const STORAGE_KEY = 'auditready_data';

/**
 * localStorage key for encryption key (stored in sessionStorage)
 */
export const SESSION_KEY_NAME = 'auditready_encryption_key';

// =============================================================================
// AUDIT LOG CONSTANTS
// =============================================================================

/**
 * Maximum number of audit log entries to retain
 * Prevents unbounded localStorage growth while maintaining sufficient history.
 * 10,000 entries at ~500 bytes each = ~5MB maximum.
 */
export const MAX_LOG_ENTRIES = 10000;

/**
 * localStorage key for audit logs
 */
export const AUDIT_LOG_KEY = 'auditready_audit_log';

/**
 * Current audit log schema version
 */
export const AUDIT_LOG_VERSION = '1.0.0';

// =============================================================================
// DATA RETENTION CONSTANTS
// =============================================================================

/**
 * Default data retention period in years
 * Based on Irish employment law recommendations for personnel records.
 */
export const RETENTION_PERIOD_YEARS = 7;

// =============================================================================
// COMPLIANCE STATUS CONSTANTS
// =============================================================================

/**
 * Default warning threshold in days before expiry
 * 30 days gives sufficient time to renew most certifications.
 */
export const DEFAULT_WARNING_DAYS = 30;

/**
 * Status priority order for sorting carers
 * Lower number = higher priority (shows first)
 */
export const STATUS_PRIORITY = {
  expired: 0,      // Most urgent - document has expired
  missing: 1,      // High priority - required document not on file
  expiring_soon: 2, // Warning - document expiring within threshold
  compliant: 3,    // Good - all documents valid
} as const;

// =============================================================================
// UI CONSTANTS
// =============================================================================

/**
 * Animation durations in milliseconds
 */
export const ANIMATION_DURATION = {
  fast: 150,
  normal: 300,
  slow: 500,
} as const;

/**
 * Debounce delays in milliseconds
 */
export const DEBOUNCE_DELAY = {
  search: 300,
  resize: 150,
} as const;

// =============================================================================
// API CONSTANTS
// =============================================================================

/**
 * Maximum API request duration in seconds
 * Allows sufficient time for document analysis while preventing hung requests.
 */
export const MAX_API_DURATION = 60;

/**
 * Number of files to process in parallel
 * Balance between throughput and rate limiting
 */
export const PARALLEL_UPLOAD_BATCH_SIZE = 3;
