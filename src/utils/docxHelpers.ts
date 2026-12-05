import JSZip from 'jszip';
import {
  MAX_DOCX_EMBEDDED_IMAGES,
  MAX_INGESTION_FILE_BYTES,
  MAX_INGESTION_TEXT_CHARS,
} from '../config/ai';
import type { EncodedFilePayload } from './fileHelpers';

export interface ParsedDocxContent {
  text: string;
  embeddedImages: EncodedFilePayload[];
  truncated: boolean;
}

const MEDIA_IMAGE_EXTENSIONS: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

function getAttrValue(element: Element, attrLocalName: string): string {
  for (const attr of Array.from(element.attributes)) {
    if (attr.localName === attrLocalName) {
      return attr.value;
    }
  }
  return '';
}

function getDirectChildByLocalName(parent: Element, localName: string): Element | undefined {
  for (const child of Array.from(parent.children)) {
    if (child.localName === localName) {
      return child;
    }
  }
  return undefined;
}

function extractInlineText(node: Element): string {
  let out = '';
  for (const child of Array.from(node.children)) {
    switch (child.localName) {
      case 't':
      case 'delText':
        out += child.textContent ?? '';
        break;
      case 'tab':
        out += ' ';
        break;
      case 'br':
      case 'cr':
        out += '\n';
        break;
      default:
        out += extractInlineText(child);
        break;
    }
  }
  return out;
}

function formatParagraph(paragraph: Element): string {
  const pPr = getDirectChildByLocalName(paragraph, 'pPr');
  let prefix = '';

  if (pPr) {
    const pStyle = getDirectChildByLocalName(pPr, 'pStyle');
    const styleVal = pStyle ? getAttrValue(pStyle, 'val') : '';
    const headingMatch = styleVal.match(/^Heading([1-6])$/i);
    if (headingMatch) {
      prefix = `${'#'.repeat(Number(headingMatch[1]))} `;
    } else if (getDirectChildByLocalName(pPr, 'numPr')) {
      prefix = '- ';
    }
  }

  const rawText = extractInlineText(paragraph)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();

  if (!rawText) return '';
  return `${prefix}${rawText}`;
}

function formatTable(table: Element): string {
  const rows: string[] = [];
  for (const child of Array.from(table.children)) {
    if (child.localName !== 'tr') continue;
    const cells: string[] = [];
    for (const cell of Array.from(child.children)) {
      if (cell.localName !== 'tc') continue;
      const cellParagraphs: string[] = [];
      for (const p of Array.from(cell.children)) {
        if (p.localName === 'p') {
          const line = formatParagraph(p);
          if (line) cellParagraphs.push(line);
        } else if (p.localName === 'tbl') {
          const nested = formatTable(p);
          if (nested) cellParagraphs.push(nested);
        }
      }
      cells.push(cellParagraphs.join(' / '));
    }
    if (cells.some((c) => c.length > 0)) {
      rows.push(cells.join(' | '));
    }
  }
  return rows.join('\n');
}

export function extractTextFromDocumentXml(xmlString: string): string {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'application/xml');
  if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Struktur XML di dalam dokumen DOCX tidak dapat diurai.');
  }

  const root = xmlDoc.documentElement;
  const body = getDirectChildByLocalName(root, 'body') ?? root;
  const blocks: string[] = [];

  for (const child of Array.from(body.children)) {
    if (child.localName === 'p') {
      const formatted = formatParagraph(child);
      if (formatted) blocks.push(formatted);
    } else if (child.localName === 'tbl') {
      const tableText = formatTable(child);
      if (tableText) blocks.push(tableText);
    }
  }

  return blocks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}

export async function parseDocxArrayBuffer(
  data: ArrayBuffer | Uint8Array,
): Promise<ParsedDocxContent> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new Error('File DOCX tidak valid atau rusak. Pastikan file berformat .docx (bukan .doc lama).');
  }

  const documentEntry = zip.file('word/document.xml');
  if (!documentEntry) {
    throw new Error('Isi dokumen DOCX tidak ditemukan (word/document.xml hilang).');
  }

  const xmlString = await documentEntry.async('string');
  const fullText = extractTextFromDocumentXml(xmlString);
  const truncated = fullText.length > MAX_INGESTION_TEXT_CHARS;
  const text = truncated ? fullText.slice(0, MAX_INGESTION_TEXT_CHARS) : fullText;

  const mediaEntries = Object.values(zip.files)
    .filter((entry) => !entry.dir && /^word\/media\/.+\.(png|jpe?g|webp)$/i.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, MAX_DOCX_EMBEDDED_IMAGES);

  const embeddedImages: EncodedFilePayload[] = [];
  for (const entry of mediaEntries) {
    const ext = entry.name.split('.').pop()?.toLowerCase() ?? '';
    const mimeType = MEDIA_IMAGE_EXTENSIONS[ext];
    if (!mimeType) continue;

    const bytes = await entry.async('uint8array');
    if (bytes.byteLength < 1024 || bytes.byteLength > MAX_INGESTION_FILE_BYTES) {
      continue;
    }

    const base64 = await entry.async('base64');
    const fileName = entry.name.split('/').pop() || 'docx-image';
    embeddedImages.push({
      base64,
      mimeType,
      sizeBytes: bytes.byteLength,
      fileName,
    });
  }

  if (text.trim().length < 20 && embeddedImages.length === 0) {
    throw new Error(
      'Dokumen DOCX kosong atau teks tidak cukup untuk dianalisis (minimal 20 karakter atau disertai gambar).',
    );
  }

  return {
    text,
    embeddedImages,
    truncated,
  };
}

export async function parseDocxFile(file: File): Promise<ParsedDocxContent> {
  const buffer = await file.arrayBuffer();
  return parseDocxArrayBuffer(buffer);
}
