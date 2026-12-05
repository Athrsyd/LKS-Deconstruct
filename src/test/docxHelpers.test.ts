import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { extractTextFromDocumentXml, parseDocxArrayBuffer } from '../utils/docxHelpers';

const SAMPLE_DOCUMENT_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
      <w:r><w:t>Soal LKS Client-Side</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>
      <w:r><w:t>Gunakan HTML5 Canvas dan localStorage.</w:t></w:r>
    </w:p>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Fitur</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Bobot</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Timer Game</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>30%</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
  </w:body>
</w:document>`;

describe('docxHelpers', () => {
  it('mengekstrak heading, list, dan tabel dari document.xml', () => {
    const text = extractTextFromDocumentXml(SAMPLE_DOCUMENT_XML);
    expect(text).toContain('# Soal LKS Client-Side');
    expect(text).toContain('- Gunakan HTML5 Canvas dan localStorage.');
    expect(text).toContain('Fitur | Bobot');
    expect(text).toContain('Timer Game | 30%');
  });

  it('memparse file DOCX valid beserta gambar media di dalamnya', async () => {
    const zip = new JSZip();
    zip.file('word/document.xml', SAMPLE_DOCUMENT_XML);
    zip.file('word/media/mockup1.png', new Uint8Array(1500).fill(7));
    zip.file('word/media/tiny-icon.png', new Uint8Array(120).fill(1));

    const buffer = await zip.generateAsync({ type: 'uint8array' });
    const parsed = await parseDocxArrayBuffer(buffer);

    expect(parsed.text).toContain('Soal LKS Client-Side');
    expect(parsed.truncated).toBe(false);
    expect(parsed.embeddedImages).toHaveLength(1);
    expect(parsed.embeddedImages[0]).toMatchObject({
      fileName: 'mockup1.png',
      mimeType: 'image/png',
      sizeBytes: 1500,
    });
  });

  it('menolak archive yang bukan DOCX valid', async () => {
    const invalidBytes = new Uint8Array([1, 2, 3, 4]);
    await expect(parseDocxArrayBuffer(invalidBytes)).rejects.toThrow(/DOCX tidak valid/i);
  });

  it('menolak DOCX kosong tanpa teks maupun gambar', async () => {
    const zip = new JSZip();
    zip.file(
      'word/document.xml',
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hi</w:t></w:r></w:p></w:body></w:document>',
    );
    const buffer = await zip.generateAsync({ type: 'uint8array' });
    await expect(parseDocxArrayBuffer(buffer)).rejects.toThrow(/DOCX kosong/i);
  });
});
