import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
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
