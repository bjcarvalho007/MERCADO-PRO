import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  runTransaction,
  query,
  where,
  limit,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, stripUndefined } from './firebase';
import {
  ShoppingList,
  ShoppingHistoryRecord,
  UserProfile,
  CatalogItem,
  ActivityLogItem,
  ListMember,
  CategoryDefinition,
  DirectListInvite,
} from '../types';
import { INITIAL_CATALOG } from '../data/catalog';

const MAX_LISTS_PULL = 100;
const MAX_HISTORY_PULL = 100;
const MAX_AVATAR_BYTES = 135000;
const MAX_RECENT_ACTIVITY = 30;

export interface CloudUserSnapshot {
  profile: UserProfile | null;
  lists: ShoppingList[];
  history: ShoppingHistoryRecord[];
  catalogPrefs: {
    favoriteIds: string[];
    customItems: CatalogItem[];
  } | null;
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16);
}

export function safeAvatarForCloud(avatar?: string): string {
  if (!avatar) return 'avatar_cart';
  if (avatar.length > MAX_AVATAR_BYTES) return 'avatar_cart';
  return avatar;
}

export function sanitizeProfileForCloud(profile: UserProfile): UserProfile & { updatedAt: number } {
  return stripUndefined({
    ...profile,
    avatar: safeAvatarForCloud(profile.avatar),
    name: (profile.name || '').slice(0, 60),
    email: (profile.email || '').slice(0, 120),
    updatedAt: Date.now(),
  });
}

export function createActivityEntry(
  listId: string,
  user: UserProfile,
  action: ActivityLogItem['action'],
  details: string
): ActivityLogItem {
  return {
    id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    listId,
    userName: user.name?.trim() || user.username || 'Alguém',
    userAvatar: safeAvatarForCloud(user.avatar),
    action,
    details: details.slice(0, 140),
    timestamp: Date.now(),
  };
}

export function appendActivity(
  list: ShoppingList,
  entry?: ActivityLogItem | null
): ActivityLogItem[] {
  const existing = Array.isArray(list.recentActivity) ? list.recentActivity : [];
  if (!entry) return existing.slice(0, MAX_RECENT_ACTIVITY);
  return [entry, ...existing.filter(a => a.id !== entry.id)].slice(0, MAX_RECENT_ACTIVITY);
}

function buildSharedListPayload(
  list: ShoppingList,
  actorUid: string,
  actorProfile?: UserProfile,
  activityEntry?: ActivityLogItem | null
): ShoppingList {
  const ownerId = list.ownerId && list.ownerId !== 'usr_me' ? list.ownerId : actorUid;
  const inviteCode = normalizeInviteCode(list.inviteCode || `MP-${Math.floor(1000 + Math.random() * 9000)}`);
  const existingMemberIds = Array.isArray(list.memberIds) ? list.memberIds.filter(Boolean) : [];
  const memberIdsSet = new Set<string>([ownerId, ...existingMemberIds]);
  if (actorUid) memberIdsSet.add(actorUid);
  const memberIds = Array.from(memberIdsSet).slice(0, 20);

  const existingMembers = Array.isArray(list.members) ? list.members : [];
  const normalizedMembers: ListMember[] = existingMembers
    .map(m => ({
      ...m,
      id: m.id === 'usr_me' ? ownerId : m.id,
      avatar: safeAvatarForCloud(m.avatar),
      name: (m.name || 'Usuário').slice(0, 60),
    }))
    .filter((m, idx, arr) => arr.findIndex(x => x.id === m.id) === idx);

  if (actorUid && actorProfile && !normalizedMembers.some(m => m.id === actorUid)) {
    normalizedMembers.push({
      id: actorUid,
      name: (actorProfile.name?.trim() || actorProfile.username || 'Usuário').slice(0, 60),
      avatar: safeAvatarForCloud(actorProfile.avatar),
      role: actorUid === ownerId ? 'owner' : 'editor',
      joinedAt: Date.now(),
    });
  } else if (actorUid && actorProfile) {
    const idx = normalizedMembers.findIndex(m => m.id === actorUid);
    if (idx !== -1) {
      normalizedMembers[idx] = {
        ...normalizedMembers[idx],
        name: (actorProfile.name?.trim() || actorProfile.username || normalizedMembers[idx].name).slice(0, 60),
        avatar: safeAvatarForCloud(actorProfile.avatar),
      };
    }
  }

  return stripUndefined({
    ...list,
    ownerId,
    isShared: true,
    inviteCode,
    name: (list.name || 'Lista').slice(0, 100),
    memberIds,
    members: normalizedMembers.slice(0, 20),
    recentActivity: appendActivity(list, activityEntry),
    items: list.items.slice(0, 400),
    updatedAt: list.updatedAt || Date.now(),
  });
}

export async function pushProfileToCloud(uid: string, profile: UserProfile): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload = sanitizeProfileForCloud({ ...profile, id: uid });
    await setDoc(doc(db, 'users', uid), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushUserUsageSummary(
  uid: string,
  summary: {
    hasLists?: boolean;
    privateListsCount?: number;
    sharedListsCount?: number;
    activeListsCount?: number;
    completedListsCount?: number;
    appUsed?: boolean;
    lastSeenAt?: number;
    lastDevice?: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), stripUndefined({ ...summary }));
  } catch {
    // Non-blocking privacy-safe summary sync
  }
}

export interface PushListOptions {
  cleanupShared?: boolean;
  cleanupPrivate?: boolean;
}

export async function pushListToCloud(
  uid: string,
  list: ShoppingList,
  actorProfile?: UserProfile,
  activityEntry?: ActivityLogItem | null,
  options?: PushListOptions
): Promise<void> {
  if (list.isShared) {
    const path = `sharedLists/${list.id}`;
    try {
      const payload = buildSharedListPayload(list, uid, actorProfile, activityEntry);
      await setDoc(doc(db, 'sharedLists', list.id), payload);
      // Ensure short invite code lookup exists for QR/link joining without blocking list sync
      if (payload.ownerId === uid) {
        setDoc(doc(db, 'invites', payload.inviteCode), {
          listId: payload.id,
          ownerId: uid,
          listName: payload.name,
          inviteCode: payload.inviteCode,
          createdAt: payload.createdAt || Date.now(),
        }).catch(() => {});
      }
      // Clean up private copy only when transitioning private -> shared
      if (options?.cleanupPrivate) {
        deleteDoc(doc(db, 'users', uid, 'lists', list.id)).catch(() => {});
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return;
  }

  const path = `users/${uid}/lists/${list.id}`;
  try {
    const safeList = stripUndefined({
      ...list,
      ownerId: uid,
      isShared: false,
      name: (list.name || 'Lista').slice(0, 100),
      items: list.items.slice(0, 400),
      recentActivity: appendActivity(list, activityEntry),
      updatedAt: list.updatedAt || Date.now(),
    });
    // Write directly without batch-deleting non-existent sharedLists/invites docs
    // (deleting a missing doc fails Firestore rules where resource.data.ownerId is checked)
    await setDoc(doc(db, 'users', uid, 'lists', list.id), safeList);
    if (options?.cleanupShared) {
      deleteDoc(doc(db, 'sharedLists', list.id)).catch(() => {});
      if (list.inviteCode) {
        deleteDoc(doc(db, 'invites', normalizeInviteCode(list.inviteCode))).catch(() => {});
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteListFromCloud(uid: string, list: Pick<ShoppingList, 'id' | 'isShared' | 'inviteCode' | 'ownerId'>): Promise<void> {
  const path = list.isShared ? `sharedLists/${list.id}` : `users/${uid}/lists/${list.id}`;
  try {
    if (list.isShared) {
      const isCreator = list.ownerId === uid || !list.ownerId || list.ownerId === 'usr_me';
      if (!isCreator) {
        throw new Error('NOT_LIST_OWNER');
      }
      await deleteDoc(doc(db, 'sharedLists', list.id));
      if (list.inviteCode) {
        deleteDoc(doc(db, 'invites', normalizeInviteCode(list.inviteCode))).catch(() => {});
      }
      // Also clean up any stray private doc
      await deleteDoc(doc(db, 'users', uid, 'lists', list.id)).catch(() => {});
    } else {
      await deleteDoc(doc(db, 'users', uid, 'lists', list.id));
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_LIST_OWNER') {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function joinSharedListByCode(
  rawCode: string,
  uid: string,
  userProfile: UserProfile
): Promise<ShoppingList> {
  const code = normalizeInviteCode(rawCode);
  if (!code || code.length < 4) {
    throw new Error('Digite um código de convite válido (ex: MP-7892).');
  }

  const inviteSnap = await getDoc(doc(db, 'invites', code));
  if (!inviteSnap.exists()) {
    throw new Error(`Não encontramos nenhuma lista compartilhada com o código "${code}".`);
  }

  const { listId } = inviteSnap.data() as { listId: string };
  if (!listId) {
    throw new Error('Convite inválido ou expirado.');
  }

  const listRef = doc(db, 'sharedLists', listId);
  const memberName = (userProfile.name?.trim() || userProfile.username || 'Novo Membro').slice(0, 60);
  const memberAvatar = safeAvatarForCloud(userProfile.avatar);

  const joinedList = await runTransaction(db, async transaction => {
    const snap = await transaction.get(listRef);
    if (!snap.exists()) {
      throw new Error('Essa lista compartilhada não existe mais.');
    }

    const current = snap.data() as ShoppingList;
    const currentMemberIds = Array.isArray(current.memberIds) ? current.memberIds : [current.ownerId];
    const currentMembers = Array.isArray(current.members) ? current.members : [];

    if (currentMemberIds.includes(uid)) {
      return current;
    }

    if (currentMemberIds.length >= 20) {
      throw new Error('Esta lista atingiu o limite máximo de participantes.');
    }

    const joinActivity = createActivityEntry(
      listId,
      userProfile,
      'join_list',
      `Entrou na lista "${current.name}"`
    );

    const nextMemberIds = [...currentMemberIds, uid];
    const nextMembers: ListMember[] = [
      ...currentMembers.filter(m => m.id !== uid),
      {
        id: uid,
        name: memberName,
        avatar: memberAvatar,
        role: 'editor',
        joinedAt: Date.now(),
      },
    ];
    const nextActivity = appendActivity(current, joinActivity);
    const updatedAt = Date.now();

    transaction.update(listRef, {
      memberIds: nextMemberIds,
      members: nextMembers,
      recentActivity: nextActivity,
      updatedAt,
    });

    return {
      ...current,
      memberIds: nextMemberIds,
      members: nextMembers,
      recentActivity: nextActivity,
      updatedAt,
    };
  });

  return joinedList;
}

export async function pushHistoryToCloud(uid: string, record: ShoppingHistoryRecord): Promise<void> {
  const path = `users/${uid}/history/${record.id}`;
  try {
    const safeRecord = stripUndefined({
      ...record,
      name: (record.name || 'Compra').slice(0, 100),
      items: record.items.slice(0, 400),
    });
    await setDoc(doc(db, 'users', uid, 'history', record.id), safeRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHistoryFromCloud(uid: string, recordId: string): Promise<void> {
  const path = `users/${uid}/history/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'history', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function pushCatalogPrefsToCloud(uid: string, catalog: CatalogItem[]): Promise<void> {
  const path = `users/${uid}/meta/catalogPrefs`;
  try {
    const staticById = new Map(INITIAL_CATALOG.map(c => [c.id, c]));
    const favoriteIds = catalog.filter(c => c.isFavorite).map(c => c.id).slice(0, 500);
    // Keep both brand-new custom products AND built-in products edited by the user
    const customItems = catalog
      .filter(c => {
        const base = staticById.get(c.id);
        if (!base) return true;
        return (
          c.name !== base.name ||
          c.category !== base.category ||
          c.defaultUnit !== base.defaultUnit ||
          (c.subcategory || '') !== (base.subcategory || '') ||
          c.defaultPrice !== base.defaultPrice
        );
      })
      .slice(0, 300)
      .map(item => stripUndefined(item));

    await setDoc(doc(db, 'users', uid, 'meta', 'catalogPrefs'), {
      favoriteIds,
      customItems,
      updatedAt: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushCustomCategoriesToCloud(
  uid: string,
  categories: CategoryDefinition[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const safeCategories = categories.slice(0, 60).map((cat, idx) =>
      stripUndefined({
        id: String(cat.id || '').slice(0, 64),
        name: String(cat.name || '').slice(0, 40),
        iconName: String(cat.iconName || 'ShoppingBag').slice(0, 32),
        color: String(cat.color || '#16A36A').slice(0, 16),
        order: typeof cat.order === 'number' ? cat.order : 100 + idx,
        subcategories: Array.isArray(cat.subcategories) ? cat.subcategories.slice(0, 10) : [],
      })
    );
    await setDoc(
      doc(db, 'users', uid),
      {
        customCategories: safeCategories,
        updatedAt: Date.now(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function mergeCatalogWithCloudPrefs(
  cloudPrefs: CloudUserSnapshot['catalogPrefs']
): CatalogItem[] {
  if (!cloudPrefs) {
    return INITIAL_CATALOG.map(item => ({ ...item, isFavorite: false }));
  }

  const favSet = new Set(cloudPrefs.favoriteIds || []);
  const staticIds = new Set(INITIAL_CATALOG.map(c => c.id));
  const overridesById = new Map<string, CatalogItem>();
  const pureCustomItems: CatalogItem[] = [];

  (cloudPrefs.customItems || []).forEach(item => {
    const normalized: CatalogItem = {
      ...item,
      isFavorite: favSet.has(item.id) || Boolean(item.isFavorite),
    };
    if (staticIds.has(item.id)) {
      overridesById.set(item.id, normalized);
    } else {
      pureCustomItems.push(normalized);
    }
  });

  const baseItems = INITIAL_CATALOG.map(item => {
    const override = overridesById.get(item.id);
    if (override) {
      return { ...item, ...override, isFavorite: favSet.has(item.id) || Boolean(override.isFavorite) };
    }
    return { ...item, isFavorite: favSet.has(item.id) };
  });

  return [...pureCustomItems, ...baseItems];
}

export interface RealtimeSubscriptionHandlers {
  onProfile: (profile: UserProfile | null, hasPendingWrites: boolean) => void;
  onPrivateLists: (lists: ShoppingList[], hasPendingWrites: boolean) => void;
  onSharedLists: (lists: ShoppingList[], hasPendingWrites: boolean) => void;
  onHistory: (history: ShoppingHistoryRecord[], hasPendingWrites: boolean) => void;
  onCatalogPrefs: (
    prefs: CloudUserSnapshot['catalogPrefs'],
    hasPendingWrites: boolean
  ) => void;
  onError: (err: unknown) => void;
}

/**
 * Subscribes to all user collections in real time with Firestore offline cache.
 * Changes made offline are written to IndexedDB and automatically synced on reconnect.
 */
export function subscribeToUserRealtimeData(
  uid: string,
  handlers: RealtimeSubscriptionHandlers
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      { includeMetadataChanges: true },
      snap => {
        handlers.onProfile(
          snap.exists() ? (snap.data() as UserProfile) : null,
          snap.metadata.hasPendingWrites
        );
      },
      err => handlers.onError(err)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'lists'), limit(MAX_LISTS_PULL)),
      { includeMetadataChanges: true },
      snap => {
        const listData = snap.docs
          .map(d => d.data() as ShoppingList)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        handlers.onPrivateLists(listData, snap.metadata.hasPendingWrites);
      },
      err => handlers.onError(err)
    )
  );

  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'sharedLists'),
        where('memberIds', 'array-contains', uid),
        limit(MAX_LISTS_PULL)
      ),
      { includeMetadataChanges: true },
      snap => {
        const sharedData = snap.docs
          .map(d => d.data() as ShoppingList)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        handlers.onSharedLists(sharedData, snap.metadata.hasPendingWrites);
      },
      err => handlers.onError(err)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'history'), limit(MAX_HISTORY_PULL)),
      { includeMetadataChanges: true },
      snap => {
        const historyData = snap.docs
          .map(d => d.data() as ShoppingHistoryRecord)
          .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
        handlers.onHistory(historyData, snap.metadata.hasPendingWrites);
      },
      err => handlers.onError(err)
    )
  );

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'meta', 'catalogPrefs'),
      { includeMetadataChanges: true },
      snap => {
        handlers.onCatalogPrefs(
          snap.exists()
            ? (snap.data() as { favoriteIds: string[]; customItems: CatalogItem[] })
            : null,
          snap.metadata.hasPendingWrites
        );
      },
      err => handlers.onError(err)
    )
  );

  return () => {
    unsubs.forEach(u => u());
  };
}

export async function pullAllUserData(uid: string): Promise<CloudUserSnapshot> {
  try {
    const [profileSnap, privateListsSnap, sharedListsSnap, historySnap, prefsSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDocs(query(collection(db, 'users', uid, 'lists'), limit(MAX_LISTS_PULL))),
      getDocs(query(collection(db, 'sharedLists'), where('memberIds', 'array-contains', uid), limit(MAX_LISTS_PULL))),
      getDocs(query(collection(db, 'users', uid, 'history'), limit(MAX_HISTORY_PULL))),
      getDoc(doc(db, 'users', uid, 'meta', 'catalogPrefs')),
    ]);

    const profile = profileSnap.exists() ? (profileSnap.data() as UserProfile) : null;
    const privateLists = privateListsSnap.docs.map(d => d.data() as ShoppingList);
    const sharedLists = sharedListsSnap.docs.map(d => d.data() as ShoppingList);
    const mergedMap = new Map<string, ShoppingList>();
    [...privateLists, ...sharedLists].forEach(l => mergedMap.set(l.id, l));
    const lists = Array.from(mergedMap.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    const history = historySnap.docs
      .map(d => d.data() as ShoppingHistoryRecord)
      .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
    const catalogPrefs = prefsSnap.exists()
      ? (prefsSnap.data() as { favoriteIds: string[]; customItems: CatalogItem[] })
      : null;

    return { profile, lists, history, catalogPrefs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }
}

export async function migrateLocalDataToCloudIfEmpty(
  uid: string,
  userProfile: UserProfile,
  localLists: ShoppingList[],
  localHistory: ShoppingHistoryRecord[],
  localCatalog: CatalogItem[]
): Promise<void> {
  if (localLists.length === 0 && localHistory.length === 0) {
    const hasFavs = localCatalog.some(c => c.isFavorite);
    if (!hasFavs) return;
  }

  const batch = writeBatch(db);
  for (const list of localLists.slice(0, 50)) {
    if (list.isShared) {
      const payload = buildSharedListPayload(list, uid, userProfile);
      batch.set(doc(db, 'sharedLists', payload.id), payload);
      batch.set(doc(db, 'invites', payload.inviteCode), {
        listId: payload.id,
        ownerId: uid,
        listName: payload.name,
        inviteCode: payload.inviteCode,
        createdAt: payload.createdAt || Date.now(),
      });
    } else {
      batch.set(
        doc(db, 'users', uid, 'lists', list.id),
        stripUndefined({
          ...list,
          ownerId: uid,
          name: (list.name || 'Lista').slice(0, 100),
          items: list.items.slice(0, 400),
          updatedAt: list.updatedAt || Date.now(),
        })
      );
    }
  }
  for (const rec of localHistory.slice(0, 50)) {
    batch.set(
      doc(db, 'users', uid, 'history', rec.id),
      stripUndefined({
        ...rec,
        name: (rec.name || 'Compra').slice(0, 100),
        items: rec.items.slice(0, 400),
      })
    );
  }
  const staticIds = new Set(INITIAL_CATALOG.map(c => c.id));
  const favoriteIds = localCatalog.filter(c => c.isFavorite).map(c => c.id).slice(0, 500);
  const customItems = localCatalog.filter(c => !staticIds.has(c.id)).slice(0, 300).map(item => stripUndefined(item));
  batch.set(doc(db, 'users', uid, 'meta', 'catalogPrefs'), {
    favoriteIds,
    customItems,
    updatedAt: Date.now(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function clearCloudUserData(uid: string): Promise<void> {
  try {
    const [listsSnap, sharedSnap, historySnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'lists'), limit(MAX_LISTS_PULL))),
      getDocs(query(collection(db, 'sharedLists'), where('ownerId', '==', uid), limit(MAX_LISTS_PULL))),
      getDocs(query(collection(db, 'users', uid, 'history'), limit(MAX_HISTORY_PULL))),
    ]);

    const inviteCodesToDelete: string[] = [];
    const batch = writeBatch(db);
    listsSnap.docs.forEach(d => batch.delete(d.ref));
    sharedSnap.docs.forEach(d => {
      const data = d.data() as ShoppingList;
      batch.delete(d.ref);
      if (data.inviteCode) {
        inviteCodesToDelete.push(normalizeInviteCode(data.inviteCode));
      }
    });
    historySnap.docs.forEach(d => batch.delete(d.ref));
    batch.set(doc(db, 'users', uid, 'meta', 'catalogPrefs'), {
      favoriteIds: [],
      customItems: [],
      updatedAt: Date.now(),
    });
    await batch.commit();

    // Clean up invites separately so a missing invite doc never aborts the batch
    await Promise.all(
      inviteCodesToDelete.map(code => deleteDoc(doc(db, 'invites', code)).catch(() => {}))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

export function normalizeInviteUsername(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '');
}

export interface FoundUsernameAccount {
  uid: string;
  username: string;
  displayName: string;
}

export async function lookupUserByUsername(
  rawUsername: string
): Promise<FoundUsernameAccount> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Conecte-se à internet para buscar e convidar pelo @usuario.');
  }

  const normalized = normalizeInviteUsername(rawUsername);
  if (!normalized || normalized.length < 3 || normalized.length > 24 || !/^[a-z0-9._-]+$/.test(normalized)) {
    throw new Error('Digite um @usuario válido (mínimo 3 letras/números, sem espaços).');
  }

  const snap = await getDoc(doc(db, 'usernames', normalized));
  if (!snap.exists()) {
    throw new Error(`Não encontramos nenhum usuário com "@${normalized}". Confira se digitou certo.`);
  }

  const data = snap.data() as { uid?: string; username?: string; displayName?: string };
  if (!data?.uid) {
    throw new Error(`A conta "@${normalized}" está indisponível para convites.`);
  }

  return {
    uid: data.uid,
    username: data.username || normalized,
    displayName: data.displayName || normalized,
  };
}

export async function sendDirectListInviteByUsername(
  list: ShoppingList,
  rawTargetUsername: string,
  senderUid: string,
  senderProfile: UserProfile
): Promise<{ target: FoundUsernameAccount; invite: DirectListInvite }> {
  const target = await lookupUserByUsername(rawTargetUsername);

  if (target.uid === senderUid) {
    throw new Error('Você não pode enviar convite para o seu próprio @usuario.');
  }

  const existingMemberIds = Array.isArray(list.memberIds) ? list.memberIds : [];
  if (existingMemberIds.includes(target.uid)) {
    throw new Error(`@${target.username} já está participando desta lista!`);
  }

  const inviteCode = normalizeInviteCode(list.inviteCode);
  if (!inviteCode || inviteCode.length < 4) {
    throw new Error('Esta lista ainda não possui um código válido de compartilhamento.');
  }

  // Ensure the shared invite doc exists when the sender is the owner
  const ownerId = list.ownerId && list.ownerId !== 'usr_me' ? list.ownerId : senderUid;
  if (ownerId === senderUid) {
    await setDoc(doc(db, 'invites', inviteCode), {
      listId: list.id,
      ownerId: senderUid,
      listName: (list.name || 'Lista').slice(0, 100),
      inviteCode,
      createdAt: Date.now(),
    }).catch(() => {
      // Non-fatal if invite doc already exists
    });
  }

  const safeListId = list.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeTargetUid = target.uid.replace(/[^a-zA-Z0-9_-]/g, '');
  const inviteId = `inv_${safeListId}_${safeTargetUid}`.slice(0, 128);
  const now = Date.now();

  const fromUsernameRaw = senderProfile.username ? normalizeInviteUsername(senderProfile.username) : '';
  const invite: DirectListInvite = stripUndefined({
    id: inviteId,
    listId: list.id,
    listName: (list.name || 'Lista').slice(0, 100),
    inviteCode,
    fromUid: senderUid,
    fromName: (senderProfile.name?.trim() || fromUsernameRaw || 'Alguém').slice(0, 60),
    fromUsername: fromUsernameRaw && /^[a-z0-9._-]{3,24}$/.test(fromUsernameRaw) ? fromUsernameRaw : undefined,
    fromAvatar: safeAvatarForCloud(senderProfile.avatar),
    toUid: target.uid,
    toUsername: target.username,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  await setDoc(doc(db, 'userInvites', inviteId), invite);
  return { target, invite };
}

export function subscribeIncomingInvites(
  uid: string,
  onInvites: (invites: DirectListInvite[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'userInvites'),
    where('toUid', '==', uid),
    limit(20)
  );
  return onSnapshot(
    q,
    snap => {
      const pending = snap.docs
        .map(d => d.data() as DirectListInvite)
        .filter(inv => inv && inv.status === 'pending')
        .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
      onInvites(pending);
    },
    err => {
      if (onError) onError(err);
    }
  );
}

export async function respondToDirectInvite(
  invite: DirectListInvite,
  action: 'accept' | 'decline',
  uid: string,
  userProfile: UserProfile
): Promise<ShoppingList | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Conecte-se à internet para responder a este convite.');
  }

  let joinedList: ShoppingList | null = null;
  if (action === 'accept') {
    joinedList = await joinSharedListByCode(invite.inviteCode, uid, userProfile);
  }

  await updateDoc(doc(db, 'userInvites', invite.id), {
    status: action === 'accept' ? 'accepted' : 'declined',
    updatedAt: Date.now(),
  }).catch(() => {
    // Non-fatal if invite doc was already removed by sender
  });

  return joinedList;
}

