import { NextRequest, NextResponse } from 'next/server';
import { analyzeDocumentText, createExtractedDocument } from '@/lib/claude';
import mammoth from 'mammoth';

export const runtime = 'nodejs';
export const maxDuration = 60; // Allow up to 60 seconds for document analysis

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

    const fileName = file.name;
    const extension = fileName.split('.').pop()?.toLowerCase();

    if (!extension || !['pdf', 'docx'].includes(extension)) {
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
