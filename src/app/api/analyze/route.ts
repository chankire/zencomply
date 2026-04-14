import { NextRequest, NextResponse } from 'next/server';
import { analyzeDocument, analyzeDocumentPDF, analyzeDocumentText, createExtractedDocument } from '@/lib/claude';
import mammoth from 'mammoth';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const VALID_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
] as const;

const VALID_EXTENSIONS = ['pdf', 'docx', 'png', 'jpg', 'jpeg'] as const;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const carerNameHint = formData.get('carerNameHint') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File too large. Maximum size is 10MB.' }, { status: 413 });
    }

    // Validate MIME type (allow empty MIME for some browsers)
    if (file.type && !VALID_MIME_TYPES.includes(file.type as typeof VALID_MIME_TYPES[number])) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload PDF, DOCX, PNG, or JPG files.' },
        { status: 400 }
      );
    }

    const fileName = file.name;
    const extension = fileName.split('.').pop()?.toLowerCase();

    if (!extension || !VALID_EXTENSIONS.includes(extension as typeof VALID_EXTENSIONS[number])) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload PDF, DOCX, PNG, or JPG files.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const isImage = extension === 'png' || extension === 'jpg' || extension === 'jpeg';

    if (isImage) {
      // Image files → use Claude vision API
      // Use actual file.type (may differ from extension when client-side compression converts PNG→JPEG)
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      const mimeType: 'image/png' | 'image/jpeg' =
        file.type === 'image/png' ? 'image/png' : 'image/jpeg';

      const extracted = await analyzeDocument(base64, fileName, mimeType, carerNameHint ?? undefined);

      const fileType = mimeType === 'image/png' ? 'png' : 'jpg';
      const document = createExtractedDocument(extracted, fileName, fileType as 'png' | 'jpg');

      return NextResponse.json({ document });
    }

    if (extension === 'docx') {
      const buffer = Buffer.from(arrayBuffer);
      const result = await mammoth.extractRawText({ buffer });
      const textContent = result.value || `[Document: ${fileName}]`;
      const extracted = await analyzeDocumentText(textContent, fileName, carerNameHint ?? undefined);
      const document = createExtractedDocument(extracted, fileName, 'docx');
      return NextResponse.json({ document });
    }

    // PDF: try Claude native document API first, fall back to text extraction
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    try {
      const extracted = await analyzeDocumentPDF(base64, fileName, carerNameHint ?? undefined);
      const document = createExtractedDocument(extracted, fileName, 'pdf');
      return NextResponse.json({ document });
    } catch (pdfError) {
      // Claude rejected the PDF (e.g. corrupted/redacted) — fall back to filename-based classification
      console.warn(`Claude PDF API failed for ${fileName}, falling back to filename classification:`, pdfError);
      const textContent = `[Document: ${fileName}] - PDF structure could not be read (may be redacted or password-protected). Please classify based on filename.${carerNameHint ? ` Carer name hint: ${carerNameHint}` : ''}`;
      const extracted = await analyzeDocumentText(textContent, fileName, carerNameHint ?? undefined);
      const document = createExtractedDocument(extracted, fileName, 'pdf');
      return NextResponse.json({ document });
    }
  } catch (error) {
    console.error('Document analysis error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { error: `Failed to analyze document: ${errorMessage}` },
      { status: 500 }
    );
  }
}
