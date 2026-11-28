import {
  collection,
  doc,
  getDocs,
  increment,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { COMPETENCY_KKM_MAP } from '../config/ai';
import type { DeconstructedModulePayload } from '../schemas/moduleSchema';
import type {
  FinalChecklistItem,
  LessonDoc,
  ModuleStatus,
  SourceType,
} from '../types/domain';

function padLessonId(order: number): string {
  return `lesson-${String(order).padStart(2, '0')}`;
}

export async function createDeconstructedModule(params: {
  userId: string;
  sourceType: SourceType;
  payload: DeconstructedModulePayload;
}): Promise<string> {
  const { userId, sourceType, payload } = params;
  const modulesCol = collection(db, 'users', userId, 'modules');
  const moduleRef = doc(modulesCol);
  const userRef = doc(db, 'users', userId);

  const finalChecklist: FinalChecklistItem[] = payload.finalChecklist.map((text, idx) => ({
    id: `fc-${idx + 1}`,
    text,
    done: false,
  }));

  const batch = writeBatch(db);

  batch.set(moduleRef, {
    title: payload.title,
    sourceType,
    rawSummary: payload.rawSummary,
    techFocus: payload.techFocus,
    difficulty: payload.difficulty,
    totalLessons: payload.lessons.length,
    completedLessons: 0,
    status: 'not_started' satisfies ModuleStatus,
    finalChecklist,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  payload.lessons.forEach((lesson, idx) => {
    const order = idx + 1;
    const lessonRef = doc(db, 'users', userId, 'modules', moduleRef.id, 'lessons', padLessonId(order));
    const lessonData: Omit<LessonDoc, 'id'> = {
      order,
      title: lesson.title,
      category: lesson.category,
      competencyWeight: lesson.competencyWeight,
      passingScore: COMPETENCY_KKM_MAP[lesson.competencyWeight],
      estimatedMinutes: lesson.estimatedMinutes,
      status: order === 1 ? 'active' : 'locked',
      conceptOverview: lesson.conceptOverview,
      keyKeywords: lesson.keyKeywords,
      miniChallenge: lesson.miniChallenge,
      acceptanceCriteria: lesson.acceptanceCriteria.map((label, cIdx) => ({
        id: `ac-${cIdx + 1}`,
        label,
        checked: false,
      })),
      userNotes: '',
      savedHints: [],
    };
    batch.set(lessonRef, lessonData);
  });

  batch.set(
    userRef,
    {
      stats: {
        totalModules: increment(1),
      },
    },
    { merge: true },
  );

  await batch.commit();
  return moduleRef.id;
}

export async function deleteModuleWithLessons(params: {
  userId: string;
  moduleId: string;
  completedLessonsCount: number;
}): Promise<void> {
  const { userId, moduleId, completedLessonsCount } = params;
  const lessonsCol = collection(db, 'users', userId, 'modules', moduleId, 'lessons');
  const lessonDocs = await getDocs(lessonsCol);

  const batch = writeBatch(db);
  lessonDocs.forEach((lessonSnap) => {
    batch.delete(lessonSnap.ref);
  });

  const moduleRef = doc(db, 'users', userId, 'modules', moduleId);
  batch.delete(moduleRef);

  const userRef = doc(db, 'users', userId);
  batch.set(
    userRef,
    {
      stats: {
        totalModules: increment(-1),
        ...(completedLessonsCount > 0 ? { completedLessons: increment(-completedLessonsCount) } : {}),
      },
    },
    { merge: true },
  );

  await batch.commit();
}

export async function updateFinalChecklist(params: {
  userId: string;
  moduleId: string;
  finalChecklist: FinalChecklistItem[];
  allLessonsCompleted: boolean;
}): Promise<void> {
  const { userId, moduleId, finalChecklist, allLessonsCompleted } = params;
  const allFinalDone = finalChecklist.length > 0 && finalChecklist.every((item) => item.done);
  const nextStatus: ModuleStatus =
    allLessonsCompleted && allFinalDone ? 'mastered' : 'in_progress';

  const moduleRef = doc(db, 'users', userId, 'modules', moduleId);
  const batch = writeBatch(db);
  batch.update(moduleRef, {
    finalChecklist,
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}
