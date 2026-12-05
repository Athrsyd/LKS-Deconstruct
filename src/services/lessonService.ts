import {
  collection,
  doc,
  increment,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type {
  AcceptanceCriterion,
  AiGeneratedCodeSnippet,
  HintLevel,
  LessonDoc,
  ModuleStatus,
  SavedHint,
  SubmissionGradeResult,
  SubmittedCodeFile,
} from '../types/domain';
import { isSubmissionPassed } from '../utils/submissionHelpers';

export function computeNextProgressionState(
  lessons: LessonDoc[],
  targetLessonId: string,
): {
  currentLesson: LessonDoc | undefined;
  nextLockedLesson: LessonDoc | undefined;
  wasAlreadyCompleted: boolean;
  nextCompletedCount: number;
} {
  const sorted = [...lessons].sort((a, b) => a.order - b.order);
  const currentIndex = sorted.findIndex((l) => l.id === targetLessonId);
  const currentLesson = currentIndex >= 0 ? sorted[currentIndex] : undefined;
  const wasAlreadyCompleted = currentLesson?.status === 'completed';

  const nextLockedLesson =
    currentIndex >= 0
      ? sorted.slice(currentIndex + 1).find((l) => l.status === 'locked')
      : undefined;

  const completedIds = new Set(
    sorted.filter((l) => l.status === 'completed').map((l) => l.id),
  );
  if (currentLesson) {
    completedIds.add(currentLesson.id);
  }

  return {
    currentLesson,
    nextLockedLesson,
    wasAlreadyCompleted,
    nextCompletedCount: completedIds.size,
  };
}

export async function updateAcceptanceCriteria(params: {
  userId: string;
  moduleId: string;
  lessonId: string;
  acceptanceCriteria: AcceptanceCriterion[];
  currentModuleStatus: ModuleStatus;
}): Promise<void> {
  const { userId, moduleId, lessonId, acceptanceCriteria, currentModuleStatus } = params;
  const lessonRef = doc(db, 'users', userId, 'modules', moduleId, 'lessons', lessonId);
  const moduleRef = doc(db, 'users', userId, 'modules', moduleId);

  const batch = writeBatch(db);
  batch.update(lessonRef, { acceptanceCriteria });
  batch.update(moduleRef, {
    ...(currentModuleStatus === 'not_started' ? { status: 'in_progress' } : {}),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function completeLessonAndUnlockNext(params: {
  userId: string;
  moduleId: string;
  lessons: LessonDoc[];
  currentLessonId: string;
  currentModuleStatus: ModuleStatus;
}): Promise<{ unlockedLessonId: string | null }> {
  const { userId, moduleId, lessons, currentLessonId, currentModuleStatus } = params;
  const progression = computeNextProgressionState(lessons, currentLessonId);
  if (!progression.currentLesson) {
    throw new Error('Lesson tidak ditemukan.');
  }

  const batch = writeBatch(db);
  const currentLessonRef = doc(
    db,
    'users',
    userId,
    'modules',
    moduleId,
    'lessons',
    currentLessonId,
  );
  batch.update(currentLessonRef, { status: 'completed' });

  let unlockedLessonId: string | null = null;
  if (progression.nextLockedLesson) {
    unlockedLessonId = progression.nextLockedLesson.id;
    const nextLessonRef = doc(
      db,
      'users',
      userId,
      'modules',
      moduleId,
      'lessons',
      progression.nextLockedLesson.id,
    );
    batch.update(nextLessonRef, { status: 'active' });
  }

  const moduleRef = doc(db, 'users', userId, 'modules', moduleId);
  batch.update(moduleRef, {
    completedLessons: progression.nextCompletedCount,
    status: currentModuleStatus === 'mastered' ? 'mastered' : 'in_progress',
    updatedAt: serverTimestamp(),
  });

  if (!progression.wasAlreadyCompleted) {
    const userRef = doc(db, 'users', userId);
    batch.set(
      userRef,
      {
        stats: {
          completedLessons: increment(1),
        },
      },
      { merge: true },
    );
  }

  await batch.commit();
  return { unlockedLessonId };
}

export async function saveLessonNotes(params: {
  userId: string;
  moduleId: string;
  lessonId: string;
  userNotes: string;
}): Promise<void> {
  const { userId, moduleId, lessonId, userNotes } = params;
  const lessonRef = doc(db, 'users', userId, 'modules', moduleId, 'lessons', lessonId);
  await updateDoc(lessonRef, { userNotes });
}

export async function saveLessonHint(params: {
  userId: string;
  moduleId: string;
  lessonId: string;
  existingHints: SavedHint[];
  level: HintLevel;
  content: string;
  generatedCode?: AiGeneratedCodeSnippet[];
}): Promise<SavedHint[]> {
  const { userId, moduleId, lessonId, existingHints, level, content, generatedCode } = params;
  const newHint: SavedHint = {
    level,
    content,
    ...(generatedCode && generatedCode.length > 0 ? { generatedCode } : {}),
    createdAt: new Date().toISOString(),
  };

  const filtered = existingHints.filter((item) => item.level !== level);
  const nextHints = [...filtered, newHint].sort((a, b) => a.level - b.level);

  const lessonRef = doc(db, 'users', userId, 'modules', moduleId, 'lessons', lessonId);
  await updateDoc(lessonRef, { savedHints: nextHints });
  return nextHints;
}

export async function saveLessonSubmission(params: {
  userId: string;
  moduleId: string;
  lessonId: string;
  kkm: number;
  model: string;
  files: SubmittedCodeFile[];
  grade: SubmissionGradeResult;
  alreadyPassed?: boolean;
  currentModuleStatus: ModuleStatus;
}): Promise<{ submissionId: string; passed: boolean }> {
  const {
    userId,
    moduleId,
    lessonId,
    kkm,
    model,
    files,
    grade,
    alreadyPassed = false,
    currentModuleStatus,
  } = params;

  const passed = isSubmissionPassed(grade.score, kkm);
  const submissionsCol = collection(
    db,
    'users',
    userId,
    'modules',
    moduleId,
    'lessons',
    lessonId,
    'submissions',
  );
  const submissionRef = doc(submissionsCol);
  const lessonRef = doc(db, 'users', userId, 'modules', moduleId, 'lessons', lessonId);
  const moduleRef = doc(db, 'users', userId, 'modules', moduleId);

  const batch = writeBatch(db);
  batch.set(submissionRef, {
    score: grade.score,
    kkm,
    passed,
    summary: grade.summary,
    criteriaEvaluation: grade.criteriaEvaluation,
    strengths: grade.strengths,
    improvements: grade.improvements,
    files,
    model,
    createdAt: serverTimestamp(),
  });

  batch.update(lessonRef, {
    latestScore: grade.score,
    passedSubmission: alreadyPassed || passed,
    submissionCount: increment(1),
  });

  batch.update(moduleRef, {
    ...(currentModuleStatus === 'not_started' ? { status: 'in_progress' } : {}),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
  return { submissionId: submissionRef.id, passed };
}
