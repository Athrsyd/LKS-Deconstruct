import { describe, expect, it } from 'vitest';
import { getCompetencyWeightMeta, getLessonPassingScore } from '../utils/formatters';
import {
  isSubmissionPassed,
  readSubmissionFiles,
  resolveCodeLanguage,
} from '../utils/submissionHelpers';

describe('submissionHelpers & KKM', () => {
  it('memetakan bobot kompetensi AI ke nilai KKM yang benar', () => {
    expect(getCompetencyWeightMeta('fundamental').kkm).toBe(85);
    expect(getCompetencyWeightMeta('important').kkm).toBe(80);
    expect(getCompetencyWeightMeta('standard').kkm).toBe(75);
    expect(getLessonPassingScore({ competencyWeight: 'fundamental' })).toBe(85);
    expect(getLessonPassingScore({ passingScore: 80, competencyWeight: 'standard' })).toBe(80);
  });

  it('menentukan kelulusan berdasarkan perbandingan skor dan KKM', () => {
    expect(isSubmissionPassed(85, 85)).toBe(true);
    expect(isSubmissionPassed(84, 85)).toBe(false);
    expect(isSubmissionPassed(80, 80)).toBe(true);
    expect(isSubmissionPassed(75, 75)).toBe(true);
    expect(isSubmissionPassed(74, 75)).toBe(false);
  });

  it('mengenali ekstensi file kode yang relevan dan menolak format lain', () => {
    expect(resolveCodeLanguage('index.html')).toBe('html');
    expect(resolveCodeLanguage('styles.css')).toBe('css');
    expect(resolveCodeLanguage('app.js')).toBe('js');
    expect(resolveCodeLanguage('notes.txt')).toBeNull();
  });

  it('menerima pengumpulan hanya file relevan (misal 1 file HTML saja)', async () => {
    const htmlFile = new File(['<main><h1>Judul</h1></main>'], 'index.html', {
      type: 'text/html',
    });
    const res = await readSubmissionFiles([htmlFile]);
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.files).toHaveLength(1);
      expect(res.files[0]).toEqual({
        name: 'index.html',
        language: 'html',
        content: '<main><h1>Judul</h1></main>',
      });
    }
  });

  it('menolak file yang bukan .html, .css, atau .js', async () => {
    const invalid = new File(['hello'], 'readme.md', { type: 'text/markdown' });
    const res = await readSubmissionFiles([invalid]);
    expect(res.valid).toBe(false);
  });
});
