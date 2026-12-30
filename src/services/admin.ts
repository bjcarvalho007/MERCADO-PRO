import {
  collection,
  collectionGroup,
  getDocs,
  deleteDoc,
  doc,
  limit,
  query,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { isAdminEmail, reloadCurrentAuthUser } from './auth';
import { normalizeInviteCode } from './cloudSync';
import { ShoppingHistoryRecord, ShoppingList, UserProfile } from '../types';

export interface AdminUserRecord extends UserProfile {
  updatedAt?: number;
  createdAt?: number;
}

export interface AdminUsernameClaim {
  uid: string;
  username: string;
  displayName: string;
  createdAt?: number;
}

export interface AdminInviteRecord {
  inviteCode: string;
  listId: string;
  listName: string;
  ownerId: string;
  createdAt?: number;
}

export interface AdminHistoryRecord extends ShoppingHistoryRecord {
  _ownerUid?: string;
}

export interface AdminPrivateListRecord extends ShoppingList {
  _ownerUid?: string;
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
  sharedLists: ShoppingList[];
  privateLists: AdminPrivateListRecord[];
  history: AdminHistoryRecord[];
  invites: AdminInviteRecord[];
  errorCode: AdminFetchErrorCode;
  errorMessage?: string;
  fetchedAt: number;
}

const MAX_ADMIN_PULL = 500;

function extractOwnerUidFromPath(path: string): string | undefined {
  const match = path.match(/^users\/([^/]+)\//);
  return match?.[1];
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  const empty: AdminDashboardData = {
    users: [],
    usernames: [],
    sharedLists: [],
    privateLists: [],
    history: [],
    invites: [],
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

  // Ensure token freshness in case the admin just verified their email
  try {
    const refreshed = await reloadCurrentAuthUser();
    if (!refreshed.emailVerified) {
      return {
        ...empty,
        errorCode: 'not_verified',
        errorMessage:
          'Confirme o e-mail bjcarvalho007@gmail.com para liberar a leitura completa dos dados no Firebase.',
      };
    }
    await currentUser.getIdToken(true);
  } catch {
    // Proceed — if offline or transient error, Firestore calls below report clearly
  }

  try {
    const [
      usersSnap,
      usernamesSnap,
      sharedListsSnap,
      invitesSnap,
      privateListsSnap,
      historySnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(MAX_ADMIN_PULL))),
      getDocs(query(collection(db, 'usernames'), limit(MAX_ADMIN_PULL))),
      getDocs(query(collection(db, 'sharedLists'), limit(MAX_ADMIN_PULL))),
      getDocs(query(collection(db, 'invites'), limit(MAX_ADMIN_PULL))),
      getDocs(query(collectionGroup(db, 'lists'), limit(MAX_ADMIN_PULL))),
      getDocs(query(collectionGroup(db, 'history'), limit(MAX_ADMIN_PULL))),
    ]);

    const users: AdminUserRecord[] = usersSnap.docs
      .map(d => ({ ...(d.data() as AdminUserRecord), id: d.id }))
      .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));

    const usernames: AdminUsernameClaim[] = usernamesSnap.docs
      .map(d => d.data() as AdminUsernameClaim)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const sharedLists: ShoppingList[] = sharedListsSnap.docs
      .map(d => d.data() as ShoppingList)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    const invites: AdminInviteRecord[] = invitesSnap.docs
      .map(d => d.data() as AdminInviteRecord)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const privateLists: AdminPrivateListRecord[] = privateListsSnap.docs
      .map(d => ({
        ...(d.data() as ShoppingList),
        _ownerUid: extractOwnerUidFromPath(d.ref.path) || (d.data() as ShoppingList).ownerId,
      }))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    const history: AdminHistoryRecord[] = historySnap.docs
      .map(d => ({
        ...(d.data() as ShoppingHistoryRecord),
        _ownerUid: extractOwnerUidFromPath(d.ref.path),
      }))
      .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

    return {
      users,
      usernames,
      sharedLists,
      privateLists,
      history,
      invites,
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
          'Publique as regras atualizadas (firestore.rules) no Firebase Console para ativar a visão completa de administrador.',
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

export async function adminDeleteSharedList(listId: string, inviteCode?: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !isAdminEmail(currentUser.email)) {
    throw new Error('Acesso restrito ao administrador BJC.');
  }
  await deleteDoc(doc(db, 'sharedLists', listId));
  if (inviteCode) {
    await deleteDoc(doc(db, 'invites', normalizeInviteCode(inviteCode))).catch(() => {});
  }
}
