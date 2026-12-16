export interface TextChunk {
  chunkIndex: number;
  sectionTitle: string | null;
  content: string;
  tokenEstimate: number;
}

export interface ChunkTextOptions {
  maxChars?: number;
  overlapChars?: number;
  minChunkChars?: number;
}

const KNOWN_SECTION_HEADINGS =
  /^(?:summary|profile|objective|experience|work\s+experience|professional\s+experience|projects|technical\s+skills|skills|education|certifications|achievements|publications|responsibilities|requirements|qualifications|preferred\s+qualifications|about\s+the\s+role|overview|architecture|trade-?offs|best\s+practices):?$/i;

function detectSectionHeading(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 90) return null;

  const mdMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
  if (mdMatch) {
    return mdMatch[1].trim().slice(0, 120);
  }

  if (KNOWN_SECTION_HEADINGS.test(trimmed)) {
    return trimmed.replace(/:$/, "").trim();
  }

  // Short ALL-CAPS standalone heading (e.g., "SYSTEM ARCHITECTURE")
  if (
    trimmed.length >= 4 &&
    trimmed.length <= 50 &&
    /^[A-Z0-9][A-Z0-9\s/&,-]+:?$/.test(trimmed) &&
    /[A-Z]{3}/.test(trimmed)
  ) {
    return trimmed.replace(/:$/, "").trim();
  }

  return null;
}

interface SectionBlock {
  sectionTitle: string | null;
  text: string;
}

function splitIntoSections(rawText: string): SectionBlock[] {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const lines = normalized.split("\n");
  const sections: SectionBlock[] = [];
  let currentTitle: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    const joined = buffer.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    if (joined) {
      sections.push({ sectionTitle: currentTitle, text: joined });
    }
    buffer = [];
  };

  for (const line of lines) {
    const heading = detectSectionHeading(line);
    if (heading) {
      flush();
      currentTitle = heading;
    } else {
      buffer.push(line);
    }
  }
  flush();

  return sections;
}

function findSplitBoundary(text: string, start: number, maxEnd: number): number {
  if (maxEnd >= text.length) return text.length;

  const window = text.slice(start, maxEnd);
  const paragraphBreak = window.lastIndexOf("\n\n");
  if (paragraphBreak > window.length * 0.45) {
    return start + paragraphBreak;
  }

  const sentenceBreak = Math.max(
    window.lastIndexOf(". "),
    window.lastIndexOf(".\n"),
    window.lastIndexOf("? "),
    window.lastIndexOf("! ")
  );
  if (sentenceBreak > window.length * 0.45) {
    return start + sentenceBreak + 1;
  }

  const lineBreak = window.lastIndexOf("\n");
  if (lineBreak > window.length * 0.5) {
    return start + lineBreak;
  }

  const spaceBreak = window.lastIndexOf(" ");
  if (spaceBreak > window.length * 0.5) {
    return start + spaceBreak;
  }

  return maxEnd;
}

/**
 * Split document text into section-aware overlapping chunks suitable for
 * hybrid vector + full-text retrieval.
 */
export function chunkDocumentText(
  rawText: string,
  options: ChunkTextOptions = {}
): TextChunk[] {
  const maxChars = options.maxChars ?? 1200;
  const overlapChars = Math.min(options.overlapChars ?? 180, Math.floor(maxChars / 3));
  const minChunkChars = options.minChunkChars ?? 40;

  const sections = splitIntoSections(rawText);
  const chunks: TextChunk[] = [];

  for (const section of sections) {
    const text = section.text;
    if (text.length <= maxChars) {
      if (text.length >= minChunkChars || sections.length === 1) {
        chunks.push({
          chunkIndex: chunks.length,
          sectionTitle: section.sectionTitle,
          content: text,
          tokenEstimate: Math.ceil(text.length / 4),
        });
      }
      continue;
    }

    let start = 0;
    while (start < text.length) {
      const targetEnd = Math.min(start + maxChars, text.length);
      const end = findSplitBoundary(text, start, targetEnd);
      const slice = text.slice(start, end).trim();

      if (slice.length >= minChunkChars || chunks.length === 0) {
        chunks.push({
          chunkIndex: chunks.length,
          sectionTitle: section.sectionTitle,
          content: slice,
          tokenEstimate: Math.ceil(slice.length / 4),
        });
      }

      if (end >= text.length) break;
      const nextStart = Math.max(end - overlapChars, start + 1);
      start = nextStart;
    }
  }

  return chunks;
}
