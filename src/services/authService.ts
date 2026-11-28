import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../config/firebase';
import type { UserProfile } from '../types/domain';

export async function ensureUserProfile(user: User, fallbackName?: string): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    const profile: Omit<UserProfile, 'createdAt'> & { createdAt: ReturnType<typeof serverTimestamp> } = {
      displayName: user.displayName || fallbackName || user.email?.split('@')[0] || 'Peserta LKS',
      email: user.email || '',
      createdAt: serverTimestamp(),
      stats: {
        totalModules: 0,
        completedLessons: 0,
      },
    };
    await setDoc(userRef, profile);
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserProfile(credential.user);
  return credential.user;
}

export async function registerWithEmail(
  displayName: string,
  email: string,
  password: string,
): Promise<User> {
  const cleanName = displayName.trim();
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName });
  }
  await ensureUserProfile(credential.user, cleanName);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function mapAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi tidak valid. Periksa kembali kredensial Anda.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum proses selesai.';
    case 'auth/popup-blocked':
      return 'Popup login Google diblokir oleh browser. Izinkan popup lalu coba lagi.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah saat menghubungi layanan autentikasi.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Tunggu beberapa saat sebelum mencoba lagi.';
    case 'auth/operation-not-allowed':
      return 'Metode login ini belum diaktifkan di Firebase Console (Authentication → Sign-in method).';
    default:
      return (error as Error)?.message || 'Terjadi kesalahan saat memproses autentikasi.';
  }
}
