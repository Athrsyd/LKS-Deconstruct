import { describe, expect, it } from 'vitest';
import { formatBytes, validateIngestionFile } from '../utils/fileHelpers';

describe('validateIngestionFile', () => {
  it('menerima file PDF di bawah batas 4.5 MB', () => {
    const res = validateIngestionFile({
      name: 'soal-lks.pdf',
      type: 'application/pdf',
      size: 2 * 1024 * 1024,
    });
    expect(res).toEqual({ valid: true, mimeType: 'application/pdf' });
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
