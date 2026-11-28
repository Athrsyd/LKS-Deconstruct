import { describe, expect, it } from 'vitest';
import { normalizeAiError, stripMarkdownCodeFence } from '../services/aiService';

describe('aiService helpers', () => {
  it('membersihkan markdown code fence JSON dari respons AI', () => {
    const raw = '```json\n{"title":"Test"}\n```';
    expect(stripMarkdownCodeFence(raw)).toBe('{"title":"Test"}');
  });

  it('tidak salah mengklasifikasikan 401 Unauthorized meski URL mengandung /models/', () => {
    const err = normalizeAiError(
      new Error(
        'Error fetching from https://firebasevertexai.googleapis.com/v1beta/projects/lks-deconstruct/models/gemini-3.8-flash:generateContent: [401 Unauthorized] Firebase App Check token is invalid.',
      ),
    );
    expect(err.kind).toBe('auth');
    expect(err.message).toContain('401 Unauthorized');
    expect(err.message).toContain('Firebase App Check token is invalid.');
  });

  it('mengklasifikasikan error 403 API not enabled dengan tepat', () => {
    const err = normalizeAiError({
      code: 'ai/api-not-enabled',
      message: '[403 Forbidden] Firebase AI API is not enabled.',
      customErrorData: { status: 403 },
    });
    expect(err.kind).toBe('permission');
  });

  it('mengklasifikasikan error 404 model tidak ditemukan dengan tepat', () => {
    const err = normalizeAiError({
      message:
        'Error fetching from https://firebasevertexai.googleapis.com/v1beta/projects/x/models/foo:generateContent: [404 Not Found] models/foo is not found',
      customErrorData: { status: 404 },
    });
    expect(err.kind).toBe('model_unavailable');
  });

  it('mengklasifikasikan error 429 / quota dengan tepat', () => {
    const err = normalizeAiError(new Error('429 RESOURCE_EXHAUSTED: quota exceeded'));
    expect(err.kind).toBe('quota');
    expect(err.message).toContain('Coba Lagi');
  });

  it('mengklasifikasikan error jaringan dengan tepat', () => {
    const err = normalizeAiError(new Error('Failed to fetch'));
    expect(err.kind).toBe('network');
  });
});
