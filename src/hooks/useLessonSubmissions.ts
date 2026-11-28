import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { LessonSubmissionDoc } from '../types/domain';

export function useLessonSubmissions(
  userId: string | undefined,
  moduleId: string | undefined,
  lessonId: string | undefined,
) {
  const [submissions, setSubmissions] = useState<LessonSubmissionDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !moduleId || !lessonId) {
      setSubmissions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const submissionsQuery = query(
      collection(
        db,
        'users',
        userId,
        'modules',
        moduleId,
        'lessons',
        lessonId,
        'submissions',
      ),
      orderBy('createdAt', 'desc'),
    );

    const unsubscribe = onSnapshot(
      submissionsQuery,
      (snap) => {
        const docs: LessonSubmissionDoc[] = snap.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<LessonSubmissionDoc, 'id'>),
        }));
        setSubmissions(docs);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [userId, moduleId, lessonId]);

  return { submissions, loading };
}
