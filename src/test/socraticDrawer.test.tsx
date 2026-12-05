import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clampMentorDrawerWidth,
  MENTOR_DRAWER_DEFAULT_WIDTH,
  MENTOR_DRAWER_MAX_WIDTH,
  MENTOR_DRAWER_MIN_WIDTH,
  SocraticDrawer,
} from '../components/workspace/SocraticDrawer';
import type { LessonDoc } from '../types/domain';

const mockLesson: LessonDoc = {
  id: 'lesson-01',
  order: 1,
  title: 'Struktur HTML & Event Delegation',
  category: 'HTML',
  estimatedMinutes: 25,
  status: 'active',
  conceptOverview: 'Mengelola struktur semantik HTML dan event delegation.',
  keyKeywords: ['section', 'addEventListener'],
  miniChallenge: 'Buat list item interaktif dengan tombol hapus.',
  acceptanceCriteria: [
    { id: 'ac-1', label: 'Struktur HTML semantik', checked: false },
    { id: 'ac-2', label: 'Tombol hapus menghapus item yang tepat', checked: false },
  ],
  userNotes: '',
  savedHints: [
    {
      level: 1,
      content: 'Gunakan elemen semantik dan atribut data pada tombol.',
      generatedCode: [
        {
          label: 'index.html',
          language: 'html',
          code: '<section class="board">\n  <button data-delete="1">Hapus</button>\n</section>',
        },
        {
          label: 'app.js',
          language: 'js',
          code: "container.addEventListener('click', (e) => {\n  const btn = e.target.closest('[data-delete]');\n});",
        },
      ],
      createdAt: '2026-12-05T10:00:00.000Z',
    },
    {
      level: 2,
      content: 'Clue lama tanpa generatedCode tetap tampil tanpa error.',
      createdAt: '2026-12-05T10:05:00.000Z',
    },
  ],
};

describe('SocraticDrawer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark', 'gameful');
  });

  it('menampilkan kode HTML berwarna dengan background selalu dark di tema apapun dan tombol salin bekerja', async () => {
    document.documentElement.classList.add('gameful');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const { container } = render(
      <SocraticDrawer
        isOpen={true}
        userId="user-1"
        moduleId="mod-1"
        moduleTitle="LKS Todo App"
        lesson={mockLesson}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText('Source Code Referensi AI')).toBeInTheDocument();
    expect(screen.getByText('index.html')).toBeInTheDocument();
    expect(screen.getByText('app.js')).toBeInTheDocument();
    expect(screen.getByText('Clue lama tanpa generatedCode tetap tampil tanpa error.')).toBeInTheDocument();

    const preBlocks = container.querySelectorAll('pre[data-code-theme="always-dark"]');
    expect(preBlocks).toHaveLength(2);
    expect(preBlocks[0].className).toContain('bg-zinc-950');

    // Pastikan token HTML terwarnai
    const htmlTagSpan = screen.getAllByText('section')[0];
    expect(htmlTagSpan.className).toContain('text-rose-400');
    const htmlAttrSpan = screen.getByText('class');
    expect(htmlAttrSpan.className).toContain('text-amber-300');
    const htmlStrSpan = screen.getByText('"board"');
    expect(htmlStrSpan.className).toContain('text-emerald-400');

    fireEvent.click(screen.getByRole('button', { name: 'Salin kode app.js' }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "container.addEventListener('click', (e) => {\n  const btn = e.target.closest('[data-delete]');\n});",
      );
      expect(screen.getByText('Tersalin')).toBeInTheDocument();
    });
  });

  it('mengizinkan penyesuaian lebar sidebar mentor lewat drag, keyboard, dan reset klik ganda', () => {
    render(
      <SocraticDrawer
        isOpen={true}
        userId="user-1"
        moduleId="mod-1"
        moduleTitle="LKS Todo App"
        lesson={mockLesson}
        onClose={() => {}}
      />,
    );

    const separator = screen.getByRole('separator', {
      name: 'Sesuaikan lebar sidebar Socratic Mentor',
    });
    expect(separator).toHaveAttribute('aria-valuenow', String(MENTOR_DRAWER_DEFAULT_WIDTH));

    // Geser handle ke kiri (clientX berkurang 80px -> lebar bertambah 80px)
    fireEvent.pointerDown(separator, { clientX: 600 });
    fireEvent.pointerMove(window, { clientX: 520 });
    fireEvent.pointerUp(window);

    expect(separator).toHaveAttribute('aria-valuenow', String(MENTOR_DRAWER_DEFAULT_WIDTH + 80));

    // Keyboard ArrowRight mempersempit 24px
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator).toHaveAttribute(
      'aria-valuenow',
      String(MENTOR_DRAWER_DEFAULT_WIDTH + 80 - 24),
    );

    // Double click mereset ke lebar default
    fireEvent.doubleClick(separator);
    expect(separator).toHaveAttribute('aria-valuenow', String(MENTOR_DRAWER_DEFAULT_WIDTH));
  });

  it('membatasi lebar drawer mentor sesuai batas aman minimum dan maksimum', () => {
    expect(clampMentorDrawerWidth(100, 1280)).toBe(MENTOR_DRAWER_MIN_WIDTH);
    expect(clampMentorDrawerWidth(2000, 1280)).toBe(MENTOR_DRAWER_MAX_WIDTH);
    expect(clampMentorDrawerWidth(700, 500)).toBe(468);
  });
});
