import { NextRequest, NextResponse } from 'next/server';
import { analyzeDocumentText, createExtractedDocument } from '@/lib/claude';
import mammoth from 'mammoth';

export const runtime = 'nodejs';
export const maxDuration = 60; // Allow up to 60 seconds for document analysis

// Security constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB limit
const VALID_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;
const VALID_EXTENSIONS = ['pdf', 'docx'] as const;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // Security: Validate file size to prevent DoS attacks
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB.' },
        { status: 413 }
      );
    }

    // Security: Validate MIME type
    if (file.type && !VALID_MIME_TYPES.includes(file.type as typeof VALID_MIME_TYPES[number])) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload PDF or DOCX files.' },
        { status: 400 }
      );
    }

    const fileName = file.name;
    const extension = fileName.split('.').pop()?.toLowerCase();

    if (!extension || !VALID_EXTENSIONS.includes(extension as typeof VALID_EXTENSIONS[number])) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload PDF or DOCX files.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    let textContent: string;

    if (extension === 'docx') {
      // Parse DOCX and extract text
      // Convert ArrayBuffer to Buffer for mammoth
      const buffer = Buffer.from(arrayBuffer);
      const result = await mammoth.extractRawText({ buffer });
      textContent = result.value;
    } else {
      // For PDF, we'll rely on filename analysis for MVP
      // PDF text extraction will be added in future iteration
      textContent = `[PDF Document: ${fileName}] - This is a PDF file. Analyze based on the filename patterns.`;
    }

    // If no meaningful text content, provide filename hint to Claude
    if (!textContent.trim() || textContent.length < 20) {
      textContent = `[Document: ${fileName}] - Limited text content available. Analyze based on filename patterns for compliance document detection.`;
    }

    // Analyze the extracted text with Claude
    const extracted = await analyzeDocumentText(textContent, fileName);

    const document = createExtractedDocument(
      extracted,
      fileName,
      extension as 'pdf' | 'docx'
    );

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
