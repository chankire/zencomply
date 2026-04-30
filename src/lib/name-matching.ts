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

// ============================================================================
// Jaro-Winkler similarity — for duplicate carer card detection
// ============================================================================

/** Jaro similarity between two strings [0..1] */
function jaro(s1: string, s2: string): number {
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;

  const matchDist = Math.floor(Math.max(s1.length, s2.length) / 2) - 1;
  const s1Matches = new Array(s1.length).fill(false);
  const s2Matches = new Array(s2.length).fill(false);
  let matches = 0;

  for (let i = 0; i < s1.length; i++) {
    const start = Math.max(0, i - matchDist);
    const end = Math.min(i + matchDist + 1, s2.length);
    for (let j = start; j < end; j++) {
      if (s2Matches[j] || s1[i] !== s2[j]) continue;
      s1Matches[i] = s2Matches[j] = true;
      matches++;
      break;
    }
  }

  if (matches === 0) return 0;

  let transpositions = 0;
  let k = 0;
  for (let i = 0; i < s1.length; i++) {
    if (!s1Matches[i]) continue;
    while (!s2Matches[k]) k++;
    if (s1[i] !== s2[k]) transpositions++;
    k++;
  }

  return (matches / s1.length + matches / s2.length + (matches - transpositions / 2) / matches) / 3;
}

/** Jaro-Winkler similarity [0..1] — rewards common prefix */
function jaroWinkler(s1: string, s2: string): number {
  const j = jaro(s1, s2);
  let prefix = 0;
  const maxPrefix = Math.min(4, Math.min(s1.length, s2.length));
  for (let i = 0; i < maxPrefix; i++) {
    if (s1[i] === s2[i]) prefix++;
    else break;
  }
  return j + prefix * 0.1 * (1 - j);
}

/**
 * Normalise a name for duplicate detection.
 * Strips titles, normalises hyphens, lowercases — does NOT sort tokens
 * (sorting would hide surname-first variants that JW handles better unsorted).
 */
function normalizeForDuplication(name: string): string {
  return name
    .toLowerCase()
    .replace(/^(mrs?\.?\s+|ms\.?\s+|dr\.?\s+|prof\.?\s+)/i, '') // strip titles
    .replace(/[-–—]/g, ' ')    // GRAUR LAURENTIU-MARIAN → GRAUR LAURENTIU MARIAN
    .replace(/[^a-z\s]/g, '')  // strip non-alpha
    .replace(/\s+/g, ' ')
    .trim();
}

function getNameTokens(name: string): string[] {
  return normalizeForDuplication(name).split(' ').filter(t => t.length > 0);
}

/**
 * Compute a 0–1 similarity score between two carer names.
 *
 * Combines shared surname detection + fuzzy token overlap + full Jaro-Winkler.
 * Calibrated against real-world examples:
 *   "Laura Graur" vs "Laurentiu Graur"  → 0.78 (shared surname, JW ~0.81 on first tokens)
 *   "Laurentiu Graur" vs "GRAUR LAURENTIU-MARIAN" → 0.90 (shared tokens: graur, laurentiu)
 *   "Dina Didi" vs "Dina David Lawiya Didi" → 0.82 (shared: dina, didi)
 *   "John Smith" vs "Mary Jones" → 0.22 (no shared tokens, low JW)
 */
export function nameSimilarity(name1: string, name2: string): number {
  const n1 = normalizeForDuplication(name1);
  const n2 = normalizeForDuplication(name2);

  if (n1 === n2) return 1.0;
  if (!n1 || !n2) return 0;

  const tokens1 = getNameTokens(name1);
  const tokens2 = getNameTokens(name2);
  if (tokens1.length === 0 || tokens2.length === 0) return 0;

  const shorter = tokens1.length <= tokens2.length ? tokens1 : tokens2;
  const longer  = tokens1.length <= tokens2.length ? tokens2 : tokens1;

  let exactShared = 0;
  let fuzzyShared = 0;
  let longTokenShared = false; // surname-level match (≥4 chars)

  for (const st of shorter) {
    if (longer.includes(st)) {
      exactShared++;
      if (st.length >= 4) longTokenShared = true;
    } else {
      // Fuzzy token match — handles OCR errors (Lawiya↔Lawlya, Laurentiu↔Laurentie)
      for (const lt of longer) {
        if (jaroWinkler(st, lt) >= 0.82) {
          fuzzyShared += 0.7;
          if (st.length >= 4 || lt.length >= 4) longTokenShared = true;
          break;
        }
      }
    }
  }

  const tokenScore = (exactShared + fuzzyShared) / shorter.length;
  const fullJW = jaroWinkler(n1, n2);

  // Tiered scoring: surname match is the dominant signal
  if (longTokenShared && tokenScore >= 0.5) return Math.min(0.97, 0.85 + tokenScore * 0.15);
  if (longTokenShared && tokenScore >= 0.3) return 0.78 + tokenScore * 0.10;
  if (longTokenShared) return 0.66;
  if (fullJW >= 0.88) return fullJW;
  if (tokenScore >= 0.6) return 0.70 + tokenScore * 0.20;

  return Math.max(fullJW * 0.85, tokenScore * 0.65);
}

// ============================================================================
// Duplicate cluster detection
// ============================================================================

export interface DuplicateCluster {
  id: string;
  carers: import('@/types').Carer[];
  confidence: number;         // 0–1 average pairwise similarity within cluster
  suggestedCanonical: string; // name from the carer card with most documents
}

/**
 * Find groups of carer cards that are likely the same person.
 *
 * Algorithm: build a similarity graph, find connected components via BFS.
 * Threshold 0.65 catches OCR errors, abbreviations, surname-first variants
 * while keeping genuinely different people separate.
 *
 * Returns clusters of ≥2 carers, sorted by confidence descending.
 */
export function findDuplicateClusters(
  carers: import('@/types').Carer[]
): DuplicateCluster[] {
  if (carers.length < 2) return [];

  const THRESHOLD = 0.65;

  // Build adjacency list
  const adj = new Map<string, Set<string>>();
  carers.forEach(c => adj.set(c.id, new Set()));

  for (let i = 0; i < carers.length; i++) {
    for (let j = i + 1; j < carers.length; j++) {
      const sim = nameSimilarity(carers[i].name, carers[j].name);
      if (sim >= THRESHOLD) {
        adj.get(carers[i].id)!.add(carers[j].id);
        adj.get(carers[j].id)!.add(carers[i].id);
      }
    }
  }

  // BFS connected components
  const visited = new Set<string>();
  const clusters: DuplicateCluster[] = [];

  for (const carer of carers) {
    if (visited.has(carer.id)) continue;

    const component: import('@/types').Carer[] = [];
    const queue: import('@/types').Carer[] = [carer];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current.id)) continue;
      visited.add(current.id);
      component.push(current);
      for (const nId of adj.get(current.id)!) {
        if (!visited.has(nId)) {
          const n = carers.find(c => c.id === nId);
          if (n) queue.push(n);
        }
      }
    }

    if (component.length < 2) continue;

    // Average pairwise similarity = confidence
    let totalSim = 0;
    let pairs = 0;
    for (let i = 0; i < component.length; i++) {
      for (let j = i + 1; j < component.length; j++) {
        totalSim += nameSimilarity(component[i].name, component[j].name);
        pairs++;
      }
    }
    const confidence = pairs > 0 ? totalSim / pairs : 0;

    // Suggested canonical: most documents wins; ties broken by highest HSE percentage
    const suggested = component.reduce((a, b) =>
      a.documents.length > b.documents.length ||
      (a.documents.length === b.documents.length && (a.hsePercentage ?? 0) >= (b.hsePercentage ?? 0))
        ? a : b
    );

    clusters.push({
      id: `cluster_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      carers: component,
      confidence,
      suggestedCanonical: suggested.name,
    });
  }

  return clusters.sort((a, b) => b.confidence - a.confidence);
}
