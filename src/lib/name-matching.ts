// Canonical carer name matching utilities.
// Used to group documents from the same folder under one canonical identity
// and to detect significant name mismatches (wrong person's document in a folder).

// ============================================================================
// Folder name cleaning
// ============================================================================

/**
 * Extract a clean human-readable name from a folder name.
 *
 * OneTouch folders follow the pattern:
 *   "363 Jerry O Gorman 27-10-2022"
 *    ^-- ref  ^-- name  ^-- start date
 *
 * We strip the leading numeric ref and the trailing date, returning "Jerry O Gorman".
 *
 * Examples:
 *   "363 Jerry O Gorman 27-10-2022"  → "Jerry O Gorman"
 *   "0042_Jane_Doe"                  → "Jane Doe"
 *   "Sarah Murphy"                   → "Sarah Murphy"
 *   "42. Tom O'Brien 01/02/2020"     → "Tom O'Brien"
 */
export function cleanFolderName(folderName: string): string {
  let name = folderName.trim();

  // Strip leading numeric reference (e.g. "363 ", "0042_", "42. ", "42-")
  name = name.replace(/^\d+[\s_.\-]+/, '');

  // Strip trailing date patterns: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD
  name = name.replace(/\s+\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/, '');
  name = name.replace(/\s+\d{4}[-/]\d{1,2}[-/]\d{1,2}$/, '');

  // Replace underscores/hyphens used as word separators with spaces
  name = name.replace(/[_]/g, ' ');

  // Collapse multiple spaces
  name = name.replace(/\s+/g, ' ').trim();

  return name;
}

// ============================================================================
// Fuzzy name matching
// ============================================================================

/**
 * Normalise a name for comparison:
 *   - Lowercase
 *   - Strip apostrophes, hyphens, and punctuation (O'Gorman → ogorman)
 *   - Collapse whitespace
 *   - Sort tokens alphabetically (handles reversed first/last name)
 */
function normaliseForMatch(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')   // strip punctuation (incl. apostrophes)
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

/** Levenshtein edit distance between two strings. */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  // Build (m+1) × (n+1) DP table
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/** Similarity ratio [0..1] between two strings (1 = identical). */
function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

export type NameMatchLevel = 'match' | 'likely' | 'mismatch';

/**
 * Compare a document's extracted person name against the canonical folder name.
 *
 * Returns:
 *   'match'    — same person, minor variation  (O'Gorman ↔ O Gorman, typo, middle name)
 *   'likely'   — probably same person but noticeable discrepancy (nickname, abbreviation)
 *   'mismatch' — significantly different — likely a wrong person's document in the folder
 *
 * Similarity thresholds (tuned for Irish names with apostrophes, prefixes, spacing):
 *   ≥ 0.85 → match
 *   ≥ 0.55 → likely
 *   < 0.55 → mismatch
 *
 * An empty extracted name (Claude could not find a name on the document) is
 * treated as 'likely' — we don't flag it as a mismatch because many docs
 * legitimately have no visible name field.
 */
export function fuzzyNameMatch(
  extractedName: string,
  canonicalName: string
): NameMatchLevel {
  if (!extractedName || !canonicalName) return 'likely';

  const a = normaliseForMatch(extractedName);
  const b = normaliseForMatch(canonicalName);

  if (a === b) return 'match';

  const sim = similarity(a, b);

  if (sim >= 0.85) return 'match';
  if (sim >= 0.55) return 'likely';
  return 'mismatch';
}
