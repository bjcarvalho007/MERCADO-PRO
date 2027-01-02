import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  sendPasswordResetEmail,
  verifyBeforeUpdateEmail,
  sendEmailVerification,
  reload,
  deleteUser,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { doc, getDoc, deleteDoc, runTransaction, updateDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile } from '../types';
import { DEFAULT_USER } from './storage';
import { clearCloudUserData } from './cloudSync';

const SYNTHETIC_DOMAIN = 'usuarios.mercadopro.app';
export const ADMIN_EMAIL = 'bjcarvalho007@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function isCurrentUserAdmin(): boolean {
  return isAdminEmail(auth.currentUser?.email);
}

export async function sendAdminEmailVerification(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Entre na sua conta primeiro.');
  try {
    await sendEmailVerification(user);
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function reloadCurrentAuthUser(): Promise<{
  email: string;
  emailVerified: boolean;
}> {
  const user = auth.currentUser;
  if (!user) return { email: '', emailVerified: false };
  await reload(user);
  return {
    email: auth.currentUser?.email || '',
    emailVerified: Boolean(auth.currentUser?.emailVerified),
  };
}

export function isValidRealEmail(raw: string): boolean {
  const email = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !email.endsWith(`@${SYNTHETIC_DOMAIN}`);
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9._-]/g, '');
}

export function validateUsername(raw: string): { valid: boolean; normalized: string; message?: string } {
  const normalized = normalizeUsername(raw);
  if (!normalized) {
    return { valid: false, normalized, message: 'Digite um nome de usuário.' };
  }
  if (normalized.length < 3) {
    return { valid: false, normalized, message: 'Use pelo menos 3 letras ou números.' };
  }
  if (normalized.length > 24) {
    return { valid: false, normalized, message: 'Use no máximo 24 caracteres.' };
  }
  if (!/^[a-z0-9._-]+$/.test(normalized)) {
    return { valid: false, normalized, message: 'Use apenas letras, números, ponto, traço ou underline.' };
  }
  return { valid: true, normalized };
}

export function usernameToSyntheticEmail(normalizedUsername: string): string {
  return `${normalizedUsername}@${SYNTHETIC_DOMAIN}`;
}

export function formatFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  const msg = error instanceof Error ? error.message : String(error);

  if (msg.includes('ACCOUNT_REVOKED_BY_ADMIN')) {
    return 'Esta conta foi excluída pelo administrador.';
  }
  if (code === 'auth/email-already-in-use' || msg.includes('USERNAME_TAKEN')) {
    return msg.includes('USERNAME_TAKEN')
      ? 'Esse nome de usuário já está em uso. Escolha outro nome!'
      : 'Esse e-mail já está cadastrado. Acesse a aba "Já tenho conta" para entrar ou recuperar a senha!';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'E-mail/usuário ou senha incorretos. Confira e tente novamente.';
  }
  if (code === 'auth/weak-password') {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'Por segurança, confirme sua senha atual ou entre novamente na conta para alterar a senha.';
  }
  if (code === 'auth/invalid-email') {
    return 'Digite um endereço de e-mail válido.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Muitas tentativas seguidas. Aguarde um instante e tente novamente.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Ative "E-mail/senha" em Firebase Console → Authentication → Método de login para liberar o cadastro.';
  }
  if (
    code === 'auth/invalid-api-key' ||
    code === 'auth/api-key-not-valid' ||
    code === 'auth/api-key-expired' ||
    msg.includes('API key not valid') ||
    msg.includes('api-key-not-valid')
  ) {
    return 'A chave da API do Firebase está inválida, expirada ou bloqueada para este domínio. Confira a apiKey no Console do Firebase (Configurações do projeto → Seus apps) e na Vercel.';
  }
  if (code === 'auth/network-request-failed' || msg.includes('offline')) {
    return 'Sem conexão com a internet no momento. Verifique sua rede e tente novamente.';
  }
  if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
    return 'Falta publicar as regras do Firestore no Firebase Console (arquivo firestore.rules).';
  }
  if (msg.includes('database') && msg.includes('not found')) {
    return 'Crie o banco em Firebase Console → Firestore Database → Criar banco de dados.';
  }
  return 'Não foi possível concluir agora. Verifique sua conexão e tente novamente.';
}

export async function checkUsernameAvailability(
  rawUsername: string
): Promise<{ status: 'available' | 'taken' | 'invalid' | 'error'; normalized: string; message?: string }> {
  const validation = validateUsername(rawUsername);
  if (!validation.valid) {
    return { status: 'invalid', normalized: validation.normalized, message: validation.message };
  }

  try {
    const snap = await getDoc(doc(db, 'usernames', validation.normalized));
    if (snap.exists()) {
      return {
        status: 'taken',
        normalized: validation.normalized,
        message: `@${validation.normalized} já está em uso. Escolha outro nome!`,
      };
    }
    return {
      status: 'available',
      normalized: validation.normalized,
      message: `@${validation.normalized} está disponível!`,
    };
  } catch (error) {
    return {
      status: 'error',
      normalized: validation.normalized,
      message: formatFirebaseAuthError(error),
    };
  }
}

export interface RegisterResult {
  firebaseUser: User;
  profile: UserProfile;
}

export async function registerWithUsername(
  rawUsername: string,
  displayName: string,
  password: string,
  localPreferences?: Partial<UserProfile>,
  rawEmail?: string
): Promise<RegisterResult> {
  const validation = validateUsername(rawUsername);
  if (!validation.valid) {
    throw new Error(validation.message || 'Nome de usuário inválido.');
  }

  const cleanEmail = (rawEmail || '').trim().toLowerCase();
  if (!cleanEmail || !isValidRealEmail(cleanEmail)) {
    throw new Error('Digite um e-mail válido (ex: voce@gmail.com) para proteger e recuperar sua conta.');
  }

  const cleanDisplayName = (displayName.trim() || rawUsername.trim()).slice(0, 40);
  if (!password || password.length < 6) {
    throw new Error('A senha precisa ter pelo menos 6 caracteres.');
  }

  const usernameKey = validation.normalized;

  // Fast pre-check before creating Auth account
  try {
    const existingClaim = await getDoc(doc(db, 'usernames', usernameKey));
    if (existingClaim.exists()) {
      throw new Error('USERNAME_TAKEN');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      throw new Error('Esse nome de usuário já está em uso. Escolha outro nome!');
    }
    // Surface permission/setup errors clearly instead of silently creating orphaned auth accounts
    throw new Error(formatFirebaseAuthError(err));
  }

  let firebaseUser: User;
  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    firebaseUser = credential.user;
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }

  const profile: UserProfile = {
    ...DEFAULT_USER,
    theme: localPreferences?.theme || DEFAULT_USER.theme,
    fontSize: localPreferences?.fontSize || DEFAULT_USER.fontSize,
    avatar: localPreferences?.avatar || DEFAULT_USER.avatar,
    soundEnabled: localPreferences?.soundEnabled ?? DEFAULT_USER.soundEnabled,
    soundTheme: localPreferences?.soundTheme || DEFAULT_USER.soundTheme,
    notificationsEnabled: localPreferences?.notificationsEnabled ?? DEFAULT_USER.notificationsEnabled,
    budgetAlert90: localPreferences?.budgetAlert90 ?? DEFAULT_USER.budgetAlert90,
    budgetAlert100: localPreferences?.budgetAlert100 ?? DEFAULT_USER.budgetAlert100,
    id: firebaseUser.uid,
    username: usernameKey,
    name: cleanDisplayName,
    email: cleanEmail,
  };

  try {
    await runTransaction(db, async transaction => {
      const claimRef = doc(db, 'usernames', usernameKey);
      const claimSnap = await transaction.get(claimRef);
      if (claimSnap.exists()) {
        throw new Error('USERNAME_TAKEN');
      }

      transaction.set(claimRef, {
        uid: firebaseUser.uid,
        username: usernameKey,
        displayName: cleanDisplayName,
        createdAt: Date.now(),
      });

      const now = Date.now();
      const userRef = doc(db, 'users', firebaseUser.uid);
      transaction.set(userRef, {
        ...profile,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
        lastSeenAt: now,
        loginCount: 1,
        appUsed: false,
        lastDevice: detectDeviceLabel(),
        hasLists: false,
        privateListsCount: 0,
        sharedListsCount: 0,
        activeListsCount: 0,
        completedListsCount: 0,
      });
    });

    await updateProfile(firebaseUser, { displayName: cleanDisplayName }).catch(() => {
      // Optional metadata mirror
    });

    return { firebaseUser, profile };
  } catch (err) {
    // Roll back the freshly created Auth user if claiming the unique username failed
    await deleteUser(firebaseUser).catch(() => {
      // Ignore cleanup failure
    });
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function loginWithUsername(
  identifier: string,
  password: string
): Promise<RegisterResult> {
  const trimmed = identifier.trim();
  if (!trimmed) {
    throw new Error('Digite seu e-mail ou nome de usuário.');
  }
  if (!password) {
    throw new Error('Digite sua senha.');
  }

  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  let authEmail: string;
  let fallbackUsername = '';

  if (looksLikeEmail) {
    authEmail = trimmed.toLowerCase();
  } else {
    const cleaned = trimmed.replace(/^@/, '');
    const validation = validateUsername(cleaned);
    if (!validation.valid) {
      throw new Error(validation.message || 'Digite um e-mail válido ou seu @usuário.');
    }
    fallbackUsername = validation.normalized;
    authEmail = usernameToSyntheticEmail(validation.normalized);
  }

  try {
    const credential = await signInWithEmailAndPassword(auth, authEmail, password);
    const firebaseUser = credential.user;

    // Reject login immediately if the account was deleted/revoked by the admin
    if (!isAdminEmail(firebaseUser.email)) {
      try {
        const revokedSnap = await getDoc(doc(db, 'revokedUsers', firebaseUser.uid));
        if (revokedSnap.exists()) {
          await signOut(auth).catch(() => {});
          throw new Error('ACCOUNT_REVOKED_BY_ADMIN');
        }
      } catch (revErr) {
        if (revErr instanceof Error && revErr.message === 'ACCOUNT_REVOKED_BY_ADMIN') {
          throw revErr;
        }
      }
    }

    const profileSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
    let profile: UserProfile;

    if (profileSnap.exists()) {
      const data = profileSnap.data() as Partial<UserProfile>;
      profile = {
        ...DEFAULT_USER,
        ...data,
        id: firebaseUser.uid,
        username: data.username || fallbackUsername || undefined,
        name: data.name || firebaseUser.displayName || fallbackUsername || firebaseUser.email?.split('@')[0] || 'Usuário',
        email: data.email || (firebaseUser.email && !firebaseUser.email.endsWith(`@${SYNTHETIC_DOMAIN}`) ? firebaseUser.email : ''),
      };
    } else {
      profile = {
        ...DEFAULT_USER,
        id: firebaseUser.uid,
        username: fallbackUsername || undefined,
        name: firebaseUser.displayName || fallbackUsername || firebaseUser.email?.split('@')[0] || 'Usuário',
        email: firebaseUser.email && !firebaseUser.email.endsWith(`@${SYNTHETIC_DOMAIN}`) ? firebaseUser.email : '',
      };
    }

    // Record privacy-safe login timestamp & device label
    const now = Date.now();
    const prevCount =
      profileSnap.exists() && typeof profileSnap.data()?.loginCount === 'number'
        ? (profileSnap.data()?.loginCount as number)
        : 0;
    const nextLoginMeta = {
      lastLoginAt: now,
      lastSeenAt: now,
      loginCount: prevCount + 1,
      lastDevice: detectDeviceLabel(),
    };
    profile = { ...profile, ...nextLoginMeta };
    if (profileSnap.exists()) {
      updateDoc(doc(db, 'users', firebaseUser.uid), nextLoginMeta).catch(() => {});
    }

    return { firebaseUser, profile };
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export function detectDeviceLabel(): string {
  if (typeof window === 'undefined') return 'Web';
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true;
  if (isStandalone) return 'App Instalado (PWA)';
  const ua = (window.navigator.userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'iPhone / iPad';
  if (/android/.test(ua)) return 'Celular Android';
  if (/mobile/.test(ua)) return 'Celular';
  return 'Computador';
}

export async function syncClaimDisplayName(username: string, displayName: string): Promise<void> {
  const normalized = normalizeUsername(username);
  if (!normalized || !auth.currentUser) return;
  try {
    await updateDoc(doc(db, 'usernames', normalized), {
      displayName: displayName.trim().slice(0, 40) || normalized,
    });
  } catch {
    // Non-blocking metadata update
  }
}

export async function changeUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Entre na sua conta para alterar a senha.');
  }
  if (!currentPassword) {
    throw new Error('Digite sua senha atual.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('A nova senha precisa ter pelo menos 6 caracteres.');
  }
  if (currentPassword === newPassword) {
    throw new Error('A nova senha deve ser diferente da senha atual.');
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      throw new Error('Senha atual incorreta. Confira e tente novamente.');
    }
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function sendRealPasswordResetEmail(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Digite um e-mail válido (ex: voce@email.com).');
  }
  if (email.endsWith(`@${SYNTHETIC_DOMAIN}`)) {
    throw new Error('Informe seu e-mail pessoal real, não o @usuário interno.');
  }

  try {
    await sendPasswordResetEmail(auth, email);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    // Keep generic behavior for user-not-found to prevent account enumeration
    if (code === 'auth/user-not-found') {
      return;
    }
    throw new Error(formatFirebaseAuthError(err));
  }
}

export function isSyntheticAuthEmail(): boolean {
  const email = auth.currentUser?.email || '';
  return email.endsWith(`@${SYNTHETIC_DOMAIN}`);
}

export function getAuthEmail(): string {
  const email = auth.currentUser?.email || '';
  return email.endsWith(`@${SYNTHETIC_DOMAIN}`) ? '' : email;
}

/**
 * Starts a secure email change/binding flow for both legacy synthetic accounts and regular accounts.
 * Requires current password re-authentication and sends a verification link to the new email via
 * Firebase Auth's verifyBeforeUpdateEmail (works with email enumeration protection enabled).
 */
export async function requestEmailChange(
  currentPassword: string,
  rawNewEmail: string
): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Entre na sua conta para adicionar ou alterar o e-mail.');
  }
  if (!currentPassword) {
    throw new Error('Digite sua senha atual para confirmar a alteração.');
  }

  const cleanEmail = rawNewEmail.trim().toLowerCase();
  if (!cleanEmail || !isValidRealEmail(cleanEmail)) {
    throw new Error('Digite um e-mail pessoal válido (ex: voce@gmail.com).');
  }
  if (cleanEmail === user.email.toLowerCase()) {
    throw new Error('Esse já é o seu e-mail atual.');
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await verifyBeforeUpdateEmail(user, cleanEmail);
    return cleanEmail;
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      throw new Error('Senha atual incorreta. Confira e tente novamente.');
    }
    if (code === 'auth/email-already-in-use') {
      throw new Error('Esse e-mail já está em uso em outra conta. Escolha outro endereço.');
    }
    if (code === 'auth/invalid-email') {
      throw new Error('Digite um endereço de e-mail válido.');
    }
    if (code === 'auth/requires-recent-login') {
      throw new Error('Por segurança, confirme sua senha atual ou entre novamente na conta.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Muitas tentativas seguidas. Aguarde um instante e tente novamente.');
    }
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function refreshCurrentAuthEmail(): Promise<{
  email: string;
  isSynthetic: boolean;
  requiresRelogin?: boolean;
}> {
  const user = auth.currentUser;
  if (!user) {
    return { email: '', isSynthetic: false, requiresRelogin: true };
  }
  try {
    await reload(user);
    const current = auth.currentUser?.email || '';
    const isSynth = current.endsWith(`@${SYNTHETIC_DOMAIN}`);
    return {
      email: isSynth ? '' : current,
      isSynthetic: isSynth,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/user-token-expired' || code === 'auth/invalid-user-token') {
      return { email: '', isSynthetic: false, requiresRelogin: true };
    }
    throw new Error(formatFirebaseAuthError(err));
  }
}

/**
 * Permanently deletes the current user's account, cloud data, username claim, and Firebase Auth record.
 * Strictly verifies the user's current password on Firebase Auth before deleting anything.
 */
export async function deleteUserAccount(
  currentPassword: string,
  username?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Entre na sua conta para excluir.');
  }
  if (!currentPassword) {
    throw new Error('Digite sua senha atual para confirmar a exclusão da conta.');
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      throw new Error('Senha incorreta. Não foi possível excluir a conta.');
    }
    throw new Error(formatFirebaseAuthError(err));
  }

  const uid = user.uid;

  // Clean up user-owned cloud data (private lists, owned shared lists + invites, history)
  try {
    await clearCloudUserData(uid);
  } catch {
    // Proceed so user account deletion isn't blocked if subcollections are already empty
  }

  // Delete catalogPrefs and profile document
  await deleteDoc(doc(db, 'users', uid, 'meta', 'catalogPrefs')).catch(() => {});
  await deleteDoc(doc(db, 'users', uid)).catch(() => {});

  // Free unique @username reservation
  if (username) {
    const normalized = normalizeUsername(username);
    if (normalized) {
      await deleteDoc(doc(db, 'usernames', normalized)).catch(() => {});
    }
  }

  // Finally delete the Firebase Auth account permanently
  try {
    await deleteUser(user);
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}
