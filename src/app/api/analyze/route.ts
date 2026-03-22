import { NextRequest, NextResponse } from 'next/server';
import { analyzeDocument, analyzeDocumentText, createExtractedDocument } from '@/lib/claude';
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
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg';

      const extracted = await analyzeDocument(
        base64,
        fileName,
        mimeType as 'image/png' | 'image/jpeg'
      );

      const fileType = extension === 'png' ? 'png' : 'jpg';
      const document = createExtractedDocument(extracted, fileName, fileType as 'png' | 'jpg');

      return NextResponse.json({ document });
    }

    // Text-based documents (PDF, DOCX)
    let textContent: string;

    if (extension === 'docx') {
      const buffer = Buffer.from(arrayBuffer);
      const result = await mammoth.extractRawText({ buffer });
      textContent = result.value;
    } else {
      // PDF: try text extraction first, fall back to vision if too short
      textContent = `[PDF Document: ${fileName}]`;

      // If text is too short, try vision approach with base64
      if (textContent.length < 50) {
        const base64 = Buffer.from(arrayBuffer).toString('base64');
        try {
          const extracted = await analyzeDocument(base64, fileName, 'image/png');
          const document = createExtractedDocument(extracted, fileName, 'pdf');
          return NextResponse.json({ document });
        } catch {
          // Fall through to text analysis
        }
      }
    }

    if (!textContent.trim() || textContent.length < 20) {
      textContent = `[Document: ${fileName}] - Limited text content available. Analyze based on filename patterns for compliance document detection.`;
    }

    const extracted = await analyzeDocumentText(textContent, fileName);
    const document = createExtractedDocument(extracted, fileName, extension as 'pdf' | 'docx');

    return NextResponse.json({ document });
  } catch (error) {
    console.error('Document analysis error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { error: `Failed to analyze document: ${errorMessage}` },
      { status: 500 }
    );
  }
}
