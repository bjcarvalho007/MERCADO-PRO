import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { isAdminEmail, reloadCurrentAuthUser } from './auth';
import { BroadcastMessage, UserProfile } from '../types';

export interface AdminUserRecord extends UserProfile {
  createdAt?: number;
  updatedAt?: number;
  lastLoginAt?: number;
  lastSeenAt?: number;
  loginCount?: number;
  appUsed?: boolean;
  lastDevice?: string;
  hasLists?: boolean;
  privateListsCount?: number;
  sharedListsCount?: number;
  activeListsCount?: number;
  completedListsCount?: number;
}

export interface AdminUsernameClaim {
  uid: string;
  username: string;
  displayName: string;
  createdAt?: number;
}

export type AdminFetchErrorCode =
  | 'unauthorized'
  | 'not_verified'
  | 'permission_denied'
  | 'network'
  | null;

export interface AdminDashboardData {
  users: AdminUserRecord[];
  usernames: AdminUsernameClaim[];
  broadcasts: BroadcastMessage[];
  errorCode: AdminFetchErrorCode;
  errorMessage?: string;
  fetchedAt: number;
}

const MAX_ADMIN_PULL = 500;

/**
 * Privacy-first admin fetch:
 * Reads ONLY public username claims, user summary metadata (logins, device,
 * whether the user has lists & counts — NEVER items, prices, budgets or history),
 * and global broadcasts sent by the admin.
 */
export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  const empty: AdminDashboardData = {
    users: [],
    usernames: [],
    broadcasts: [],
    errorCode: null,
    fetchedAt: Date.now(),
  };

  const currentUser = auth.currentUser;
  if (!currentUser || !isAdminEmail(currentUser.email)) {
    return {
      ...empty,
      errorCode: 'unauthorized',
      errorMessage: 'Acesso restrito exclusivamente ao administrador BJC.',
    };
  }

  try {
    const refreshed = await reloadCurrentAuthUser();
    if (!refreshed.emailVerified) {
      return {
        ...empty,
        errorCode: 'not_verified',
        errorMessage:
          'Confirme o e-mail bjcarvalho007@gmail.com para liberar o painel administrativo no Firebase.',
      };
    }
    await currentUser.getIdToken(true);
  } catch {
    // Proceed — Firestore calls below report clearly if blocked or offline
  }

  try {
    const [usersSnap, usernamesSnap, broadcastsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(MAX_ADMIN_PULL))),
      getDocs(query(collection(db, 'usernames'), limit(MAX_ADMIN_PULL))),
      getDocs(query(collection(db, 'broadcasts'), orderBy('createdAt', 'desc'), limit(50))).catch(
        () => null
      ),
    ]);

    const users: AdminUserRecord[] = usersSnap.docs
      .map(d => ({ ...(d.data() as AdminUserRecord), id: d.id }))
      .sort(
        (a, b) =>
          (b.lastSeenAt || b.lastLoginAt || b.updatedAt || b.createdAt || 0) -
          (a.lastSeenAt || a.lastLoginAt || a.updatedAt || a.createdAt || 0)
      );

    const usernames: AdminUsernameClaim[] = usernamesSnap.docs
      .map(d => d.data() as AdminUsernameClaim)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const broadcasts: BroadcastMessage[] = broadcastsSnap
      ? broadcastsSnap.docs.map(d => d.data() as BroadcastMessage)
      : [];

    return {
      users,
      usernames,
      broadcasts,
      errorCode: null,
      fetchedAt: Date.now(),
    };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    if (
      code === 'permission-denied' ||
      msg.includes('Missing or insufficient permissions') ||
      msg.includes('permission-denied')
    ) {
      return {
        ...empty,
        errorCode: 'permission_denied',
        errorMessage:
          'Publique as regras atualizadas (firestore.rules) no Firebase Console para ativar o painel administrativo.',
      };
    }
    return {
      ...empty,
      errorCode: 'network',
      errorMessage:
        'Não foi possível carregar os dados administrativos agora. Verifique sua conexão e tente novamente.',
    };
  }
}

/**
 * Deletes a user's app account records from Firestore and immediately revokes their access
 * via /revokedUsers/{uid}. Note: removing the raw Firebase Auth email/password credential
 * of another user requires Firebase Admin SDK or Firebase Console → Authentication.
 */
export async function adminDeleteUserAccount(
  targetUser: AdminUserRecord,
  usernameClaim?: string
): Promise<{ deletedUsername: boolean; deletedProfile: boolean; deletedCatalogPrefs: boolean }> {
  const currentUser = auth.currentUser;
  if (!currentUser || !isAdminEmail(currentUser.email)) {
    throw new Error('Apenas o administrador BJC pode excluir contas.');
  }

  if (targetUser.id === currentUser.uid || isAdminEmail(targetUser.email)) {
    throw new Error('Por segurança, a conta do administrador BJC não pode ser excluída por aqui.');
  }

  try {
    await currentUser.getIdToken(true);
  } catch {
    // Continue; Firestore will surface permission/network errors clearly
  }

  const normalizedHandle = (usernameClaim || targetUser.username || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();

  // 1) Write revocation tombstone first so the user is kicked out right away
  try {
    await setDoc(doc(db, 'revokedUsers', targetUser.id), {
      uid: targetUser.id,
      username: normalizedHandle || '',
      email: (targetUser.email || '').slice(0, 120),
      deletedAt: Date.now(),
      deletedBy: currentUser.email || 'admin',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      throw new Error(
        'Publique o arquivo firestore.rules atualizado no Firebase Console para habilitar a exclusão de contas pelo admin.'
      );
    }
    throw new Error('Não foi possível revogar a conta agora. Verifique sua conexão e tente novamente.');
  }

  let deletedProfile = false;
  let deletedUsername = false;
  let deletedCatalogPrefs = false;

  // 2) Delete user profile doc
  try {
    await deleteDoc(doc(db, 'users', targetUser.id));
    deletedProfile = true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      throw new Error(
        'Publique o arquivo firestore.rules atualizado no Firebase Console para concluir a exclusão do perfil.'
      );
    }
  }

  // 3) Free @username claim
  if (normalizedHandle) {
    try {
      await deleteDoc(doc(db, 'usernames', normalizedHandle));
      deletedUsername = true;
    } catch {
      // Non-fatal if claim doc was already absent
    }
  }

  // 4) Remove catalogPrefs doc (blind delete — admin never reads its contents)
  try {
    await deleteDoc(doc(db, 'users', targetUser.id, 'meta', 'catalogPrefs'));
    deletedCatalogPrefs = true;
  } catch {
    // Non-fatal if doc doesn't exist
  }

  return { deletedUsername, deletedProfile, deletedCatalogPrefs };
}

