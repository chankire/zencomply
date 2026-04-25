import { NextRequest, NextResponse } from 'next/server';
import { analyzeDocument, analyzeDocumentPDF, analyzeDocumentText, createExtractedDocument } from '@/lib/claude';
import { cleanFolderName, fuzzyNameMatch } from '@/lib/name-matching';
import type { ExtractedDocument } from '@/types';
import mammoth from 'mammoth';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// ─── Audit logger ────────────────────────────────────────────────────────────
// Structured console logs — appear in Vercel Function Logs in real time.
// No PII: we log file type, size, folder hint (folder name only), and outcome.
// Searchable by [AUDIT] prefix in the Vercel dashboard.

function auditLog(event: string, data: Record<string, unknown>) {
  console.log(`[AUDIT] ${event}`, JSON.stringify({
    ts: new Date().toISOString(),
    env: process.env.VERCEL_ENV ?? 'local',
    ...data,
  }));
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

const VALID_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
] as const;

const VALID_EXTENSIONS = ['pdf', 'docx', 'png', 'jpg', 'jpeg'] as const;

/**
 * If the upload came from a named carer folder, attach the canonical folder name
 * and a fuzzy match level so the dashboard can group and flag documents correctly.
 */
function applyCanonicalName(
  document: ExtractedDocument,
  carerNameHint: string | null | undefined
): ExtractedDocument {
  if (!carerNameHint) return document;
  const canonical = cleanFolderName(carerNameHint);
  if (!canonical) return document;
  return {
    ...document,
    carerNameHint: canonical,
    nameMatchLevel: fuzzyNameMatch(document.personName, canonical),
  };
}

export async function POST(request: NextRequest) {
  const startMs = Date.now();

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const carerNameHint = formData.get('carerNameHint') as string | null;

    if (!file) {
      auditLog('UPLOAD_REJECTED', { reason: 'no_file' });
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      auditLog('UPLOAD_REJECTED', { reason: 'file_too_large', size: formatBytes(file.size) });
      return NextResponse.json({ error: 'File too large. Maximum size is 10MB.' }, { status: 413 });
    }

    // Validate MIME type (allow empty MIME for some browsers)
    if (file.type && !VALID_MIME_TYPES.includes(file.type as typeof VALID_MIME_TYPES[number])) {
      auditLog('UPLOAD_REJECTED', { reason: 'invalid_mime', mimeType: file.type });
      return NextResponse.json(
        { error: 'Invalid file type. Please upload PDF, DOCX, PNG, or JPG files.' },
        { status: 400 }
      );
    }

    const fileName = file.name;
    const extension = fileName.split('.').pop()?.toLowerCase();

    if (!extension || !VALID_EXTENSIONS.includes(extension as typeof VALID_EXTENSIONS[number])) {
      auditLog('UPLOAD_REJECTED', { reason: 'invalid_extension', extension });
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload PDF, DOCX, PNG, or JPG files.' },
        { status: 400 }
      );
    }

    // Log the incoming upload — no filename or PII, just metadata
    auditLog('UPLOAD_RECEIVED', {
      extension,
      mimeType: file.type || 'unknown',
      size: formatBytes(file.size),
      folderHint: carerNameHint ? 'yes' : 'no',  // don't log the actual folder name
    });

    const arrayBuffer = await file.arrayBuffer();
    const isImage = extension === 'png' || extension === 'jpg' || extension === 'jpeg';

    if (isImage) {
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      const mimeType: 'image/png' | 'image/jpeg' =
        file.type === 'image/png' ? 'image/png' : 'image/jpeg';

      const extracted = await analyzeDocument(base64, fileName, mimeType, carerNameHint ?? undefined);

      const fileType = mimeType === 'image/png' ? 'png' : 'jpg';
      const document = applyCanonicalName(
        createExtractedDocument(extracted, fileName, fileType as 'png' | 'jpg'),
        carerNameHint
      );

      auditLog('ANALYSIS_SUCCESS', {
        method: 'vision',
        extension,
        size: formatBytes(file.size),
        documentType: document.documentType,
        confidence: extracted.confidence,
        fraudRisk: extracted.fraudRiskLevel,
        nameMatch: document.nameMatchLevel ?? 'n/a',
        durationMs: Date.now() - startMs,
      });

      return NextResponse.json({ document });
    }

    if (extension === 'docx') {
      const buffer = Buffer.from(arrayBuffer);
      const result = await mammoth.extractRawText({ buffer });
      const textContent = result.value || `[Document: ${fileName}]`;
      const extracted = await analyzeDocumentText(textContent, fileName, carerNameHint ?? undefined);
      const document = applyCanonicalName(
        createExtractedDocument(extracted, fileName, 'docx'),
        carerNameHint
      );

      auditLog('ANALYSIS_SUCCESS', {
        method: 'text',
        extension: 'docx',
        size: formatBytes(file.size),
        documentType: document.documentType,
        confidence: extracted.confidence,
        fraudRisk: extracted.fraudRiskLevel,
        nameMatch: document.nameMatchLevel ?? 'n/a',
        durationMs: Date.now() - startMs,
      });

      return NextResponse.json({ document });
    }

    // PDF: try Claude native document API first, fall back to text extraction
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    try {
      const extracted = await analyzeDocumentPDF(base64, fileName, carerNameHint ?? undefined);
      const document = applyCanonicalName(
        createExtractedDocument(extracted, fileName, 'pdf'),
        carerNameHint
      );

      auditLog('ANALYSIS_SUCCESS', {
        method: 'pdf_native',
        extension: 'pdf',
        size: formatBytes(file.size),
        documentType: document.documentType,
        confidence: extracted.confidence,
        fraudRisk: extracted.fraudRiskLevel,
        nameMatch: document.nameMatchLevel ?? 'n/a',
        durationMs: Date.now() - startMs,
      });

      return NextResponse.json({ document });
    } catch (pdfError) {
      // Claude rejected the PDF — fall back to filename-based classification
      const pdfErrorMsg = pdfError instanceof Error ? pdfError.message : String(pdfError);
      auditLog('PDF_FALLBACK', {
        size: formatBytes(file.size),
        reason: pdfErrorMsg.substring(0, 120),
      });
      console.warn(`Claude PDF API failed for ${fileName}, falling back to filename classification:`, pdfError);

      const textContent = `[Document: ${fileName}] - PDF structure could not be read (may be redacted or password-protected). Please classify based on filename.${carerNameHint ? ` Carer name hint: ${carerNameHint}` : ''}`;
      const extracted = await analyzeDocumentText(textContent, fileName, carerNameHint ?? undefined);
      const document = applyCanonicalName(
        createExtractedDocument(extracted, fileName, 'pdf'),
        carerNameHint
      );

      auditLog('ANALYSIS_SUCCESS', {
        method: 'pdf_fallback',
        extension: 'pdf',
        size: formatBytes(file.size),
        documentType: document.documentType,
        confidence: extracted.confidence,
        fraudRisk: extracted.fraudRiskLevel,
        nameMatch: document.nameMatchLevel ?? 'n/a',
        durationMs: Date.now() - startMs,
      });

      return NextResponse.json({ document });
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error occurred';
    auditLog('ANALYSIS_ERROR', {
      error: errorMsg.substring(0, 200),
      durationMs: Date.now() - startMs,
    });
    console.error('Document analysis error:', error);
    return NextResponse.json(
      { error: `Failed to analyze document: ${errorMsg}` },
      { status: 500 }
    );
  }
}
