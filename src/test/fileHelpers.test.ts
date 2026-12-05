import { describe, expect, it } from 'vitest';
import { DOCX_MIME_TYPE } from '../config/ai';
import {
  formatBytes,
  validateAttachmentImages,
  validateIngestionFile,
} from '../utils/fileHelpers';

describe('validateIngestionFile', () => {
  it('menerima file PDF di bawah batas 4.5 MB', () => {
    const res = validateIngestionFile({
      name: 'soal-lks.pdf',
      type: 'application/pdf',
      size: 2 * 1024 * 1024,
    });
    expect(res).toEqual({ valid: true, mimeType: 'application/pdf' });
  });

  it('menerima file DOCX dengan MIME resmi maupun fallback ekstensi', () => {
    const withMime = validateIngestionFile({
      name: 'modul-lks.docx',
      type: DOCX_MIME_TYPE,
      size: 300 * 1024,
    });
    expect(withMime).toEqual({ valid: true, mimeType: DOCX_MIME_TYPE });

    const withEmptyMime = validateIngestionFile({
      name: 'modul-lks.docx',
      type: '',
      size: 300 * 1024,
    });
    expect(withEmptyMime).toEqual({ valid: true, mimeType: DOCX_MIME_TYPE });
  });

  it('menerima file gambar PNG dengan fallback ekstensi jika MIME kosong', () => {
    const res = validateIngestionFile({
      name: 'mockup.png',
      type: '',
      size: 512 * 1024,
    });
    expect(res).toEqual({ valid: true, mimeType: 'image/png' });
  });

  it('menolak file yang melebihi batas 4.5 MB', () => {
    const res = validateIngestionFile({
      name: 'modul-besar.pdf',
      type: 'application/pdf',
      size: 5 * 1024 * 1024,
    });
    expect(res.valid).toBe(false);
  });

  it('menolak format file yang tidak didukung', () => {
    const res = validateIngestionFile({
      name: 'archive.zip',
      type: 'application/zip',
      size: 1024,
    });
    expect(res.valid).toBe(false);
  });

  it('menolak file kosong 0 byte', () => {
    const res = validateIngestionFile({
      name: 'kosong.pdf',
      type: 'application/pdf',
      size: 0,
    });
    expect(res.valid).toBe(false);
  });

  it('memformat ukuran byte dengan benar', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
  });
});

describe('validateAttachmentImages', () => {
  it('menerima lampiran foto valid hingga batas 4 foto', () => {
    const res = validateAttachmentImages(
      [
        { name: 'mockup-1.png', type: 'image/png', size: 120 * 1024 },
        { name: 'mockup-2.jpg', type: '', size: 220 * 1024 },
      ],
      2,
    );
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.files).toHaveLength(2);
      expect(res.files[1].mimeType).toBe('image/jpeg');
    }
  });

  it('menolak jika jumlah foto melebihi batas 4', () => {
    const res = validateAttachmentImages(
      [
        { name: 'a.png', type: 'image/png', size: 1024 },
        { name: 'b.png', type: 'image/png', size: 1024 },
      ],
      3,
    );
    expect(res.valid).toBe(false);
  });

  it('menolak file non-gambar di lampiran foto', () => {
    const res = validateAttachmentImages([
      { name: 'catatan.pdf', type: 'application/pdf', size: 2048 },
    ]);
    expect(res.valid).toBe(false);
  });
});
