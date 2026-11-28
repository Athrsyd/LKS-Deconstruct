import { describe, expect, it } from 'vitest';
import { computeNextProgressionState } from '../services/lessonService';
import type { LessonDoc } from '../types/domain';

function makeLesson(order: number, status: LessonDoc['status']): LessonDoc {
  return {
    id: `lesson-0${order}`,
    order,
    title: `Lesson ${order}`,
    category: 'JS',
    estimatedMinutes: 20,
    status,
    conceptOverview: 'Ringkasan konsep lesson',
    keyKeywords: ['DOM'],
    miniChallenge: 'Buat komponen test',
    acceptanceCriteria: [{ id: 'ac-1', label: 'Berjalan baik', checked: true }],
    userNotes: '',
    savedHints: [],
  };
}

describe('computeNextProgressionState', () => {
  it('membuka lesson berikutnya yang masih locked dan menghitung progres', () => {
    const lessons = [
      makeLesson(1, 'active'),
      makeLesson(2, 'locked'),
      makeLesson(3, 'locked'),
    ];

    const state = computeNextProgressionState(lessons, 'lesson-01');
    expect(state.wasAlreadyCompleted).toBe(false);
    expect(state.nextLockedLesson?.id).toBe('lesson-02');
    expect(state.nextCompletedCount).toBe(1);
  });

  it('tidak menggandakan jumlah selesai saat meninjau lesson yang sudah completed', () => {
    const lessons = [
      makeLesson(1, 'completed'),
      makeLesson(2, 'active'),
      makeLesson(3, 'locked'),
    ];

    const state = computeNextProgressionState(lessons, 'lesson-01');
    expect(state.wasAlreadyCompleted).toBe(true);
    expect(state.nextCompletedCount).toBe(1);
  });

  it('mengembalikan nextLockedLesson undefined jika semua lesson sudah terbuka', () => {
    const lessons = [
      makeLesson(1, 'completed'),
      makeLesson(2, 'completed'),
      makeLesson(3, 'active'),
    ];

    const state = computeNextProgressionState(lessons, 'lesson-03');
    expect(state.nextLockedLesson).toBeUndefined();
    expect(state.nextCompletedCount).toBe(3);
  });
});
