import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { LessonDoc, ModuleDoc } from '../types/domain';

export function useModuleDetail(userId: string | undefined, moduleId: string | undefined) {
  const [moduleData, setModuleData] = useState<ModuleDoc | null>(null);
  const [lessons, setLessons] = useState<LessonDoc[]>([]);
  const [loadingModule, setLoadingModule] = useState(true);
  const [loadingLessons, setLoadingLessons] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !moduleId) {
      setModuleData(null);
      setLessons([]);
      setLoadingModule(false);
      setLoadingLessons(false);
      return;
    }

    setLoadingModule(true);
    setLoadingLessons(true);
    setError(null);

    const moduleRef = doc(db, 'users', userId, 'modules', moduleId);
    const lessonsQuery = query(
      collection(db, 'users', userId, 'modules', moduleId, 'lessons'),
      orderBy('order', 'asc'),
    );

    const unsubModule = onSnapshot(
      moduleRef,
      (snap) => {
        if (snap.exists()) {
          setModuleData({
            id: snap.id,
            ...(snap.data() as Omit<ModuleDoc, 'id'>),
          });
        } else {
          setModuleData(null);
        }
        setLoadingModule(false);
      },
      (err) => {
        setError(err.message || 'Gagal memuat modul.');
        setLoadingModule(false);
      },
    );

    const unsubLessons = onSnapshot(
      lessonsQuery,
      (snap) => {
        const docs: LessonDoc[] = snap.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<LessonDoc, 'id'>),
        }));
        setLessons(docs);
        setLoadingLessons(false);
      },
      (err) => {
        setError(err.message || 'Gagal memuat daftar micro-lessons.');
        setLoadingLessons(false);
      },
    );

    return () => {
      unsubModule();
      unsubLessons();
    };
  }, [userId, moduleId]);

  return {
    moduleData,
    lessons,
    loading: loadingModule || loadingLessons,
    error,
  };
}
