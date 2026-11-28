import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { ModuleDoc } from '../types/domain';

export function useModules(userId: string | undefined) {
  const [modules, setModules] = useState<ModuleDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setModules([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const modulesQuery = query(
      collection(db, 'users', userId, 'modules'),
      orderBy('updatedAt', 'desc'),
    );

    const unsubscribe = onSnapshot(
      modulesQuery,
      (snapshot) => {
        const docs: ModuleDoc[] = snapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<ModuleDoc, 'id'>),
        }));
        setModules(docs);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err.message || 'Gagal memuat daftar modul.');
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [userId]);

  return { modules, loading, error };
}
