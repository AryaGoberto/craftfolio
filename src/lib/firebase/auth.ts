import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/config";

export interface AuthUserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export function toAuthUserProfile(user: User): AuthUserProfile {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
  };
}

function requireAuth() {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error(
      "Firebase belum dikonfigurasi. Lengkapi variabel NEXT_PUBLIC_FIREBASE_* di .env.local terlebih dahulu."
    );
  }
  return auth;
}

export async function signInWithGoogle(): Promise<AuthUserProfile> {
  const auth = requireAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  return toAuthUserProfile(result.user);
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<AuthUserProfile> {
  const auth = requireAuth();
  const result = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  const trimmedName = displayName?.trim();
  if (trimmedName) {
    await updateProfile(result.user, { displayName: trimmedName });
  }
  return {
    uid: result.user.uid,
    email: result.user.email,
    displayName: trimmedName || result.user.displayName,
    photoURL: result.user.photoURL,
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthUserProfile> {
  const auth = requireAuth();
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toAuthUserProfile(result.user);
}

export async function resetPassword(email: string): Promise<void> {
  const auth = requireAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logOut(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function getCurrentUserIdToken(): Promise<string | null> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

export type AuthProviderKind = "google" | "password";

/** Mendeteksi metode login yang terhubung pada akun Firebase Auth saat ini. */
export function getCurrentUserAuthProviders(): AuthProviderKind[] {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;
  if (!user) return [];

  const providers: AuthProviderKind[] = [];
  for (const info of user.providerData) {
    if (info.providerId === "google.com" && !providers.includes("google")) {
      providers.push("google");
    } else if (
      info.providerId === "password" &&
      !providers.includes("password")
    ) {
      providers.push("password");
    }
  }
  return providers;
}

/** Re-autentikasi via popup Google sebelum aksi sensitif (hapus akun). */
export async function reauthenticateWithGoogle(): Promise<void> {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk kembali.");
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  await reauthenticateWithPopup(user, provider);
}

/** Re-autentikasi via Email & Password sebelum aksi sensitif (hapus akun). */
export async function reauthenticateWithPassword(
  password: string
): Promise<void> {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error("Akun email tidak ditemukan. Silakan masuk kembali.");
  }
  const credential = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, credential);
}

/** Menghapus akun Firebase Auth saat ini secara permanen. */
export async function deleteCurrentAuthAccount(): Promise<void> {
  const auth = requireAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk kembali.");
  }
  await deleteUser(user);
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Email atau kata sandi tidak cocok. Periksa kembali data Anda.";
    case "auth/invalid-email":
      return "Format alamat email tidak valid.";
    case "auth/email-already-in-use":
      return "Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk atau Google.";
    case "auth/weak-password":
      return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Jendela login Google ditutup sebelum proses selesai.";
    case "auth/popup-blocked":
      return "Popup login diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan login. Tunggu beberapa menit lalu coba kembali.";
    case "auth/network-request-failed":
      return "Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.";
    case "auth/operation-not-allowed":
      return "Metode login ini belum diaktifkan di Firebase Console (Authentication → Sign-in method).";
    case "auth/unauthorized-domain":
      return "Domain ini belum terdaftar di Authorized Domains pada Firebase Console.";
    case "auth/requires-recent-login":
      return "Demi keamanan, verifikasi ulang identitas Anda terlebih dahulu sebelum menghapus akun.";
    case "auth/user-mismatch":
      return "Akun Google yang dipilih tidak cocok dengan akun yang sedang masuk. Pilih akun yang sama.";
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return "Terjadi kendala saat autentikasi. Silakan coba lagi.";
  }
}
