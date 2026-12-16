import "server-only";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ExtractedDocumentText {
  text: string;
  pageCount: number | null;
}

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractTextFromUploadedFile(
  file: File
): Promise<ExtractedDocumentText> {
  if (file.size === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File size exceeds the 5 MB limit.");
  }

  const filename = file.name.toLowerCase();
  const isPdf =
    file.type === "application/pdf" || filename.endsWith(".pdf");
  const isPlainText =
    file.type.startsWith("text/") ||
    filename.endsWith(".txt") ||
    filename.endsWith(".md");

  if (!isPdf && !isPlainText) {
    throw new Error(
      "Unsupported file type. Please upload a .pdf, .txt, or .md file."
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (isPlainText) {
    const decoded = normalizeExtractedText(new TextDecoder("utf-8").decode(bytes));
    if (decoded.length < 20) {
      throw new Error("The uploaded text file has too little readable content.");
    }
    return { text: decoded, pageCount: null };
  }

  // Verify PDF header bytes (%PDF-)
  const header = new TextDecoder("ascii").decode(bytes.slice(0, 5));
  if (header !== "%PDF-") {
    throw new Error("Invalid PDF file.");
  }

  const pdf = await getDocumentProxy(bytes);
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  const normalized = normalizeExtractedText(text);

  if (normalized.length < 20) {
    throw new Error(
      "Could not extract readable text from this PDF (it may be a scanned image). Please paste the text directly."
    );
  }

  return { text: normalized, pageCount: totalPages };
}
