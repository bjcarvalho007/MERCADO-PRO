import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  limit,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, stripUndefined } from './firebase';
import {
  ShoppingList,
  ShoppingHistoryRecord,
  UserProfile,
  CatalogItem,
} from '../types';
import { INITIAL_CATALOG } from '../data/catalog';

const MAX_LISTS_PULL = 100;
const MAX_HISTORY_PULL = 100;
const MAX_AVATAR_BASE64_LENGTH = 380000;

export interface CloudUserSnapshot {
  profile: UserProfile | null;
  lists: ShoppingList[];
  history: ShoppingHistoryRecord[];
  catalogPrefs: {
    favoriteIds: string[];
    customItems: CatalogItem[];
  } | null;
}

export function sanitizeProfileForCloud(profile: UserProfile): UserProfile & { updatedAt: number } {
  // Prevent oversized base64 images from hitting Firestore's 1MB document limit
  const safeAvatar =
    profile.avatar && profile.avatar.length > MAX_AVATAR_BASE64_LENGTH
      ? 'avatar_cart'
      : profile.avatar || 'avatar_cart';

  return stripUndefined({
    ...profile,
    avatar: safeAvatar,
    name: (profile.name || '').slice(0, 60),
    email: (profile.email || '').slice(0, 120),
    updatedAt: Date.now(),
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

export async function pushListToCloud(uid: string, list: ShoppingList): Promise<void> {
  const path = `users/${uid}/lists/${list.id}`;
  try {
    const safeList = stripUndefined({
      ...list,
      ownerId: uid,
      name: (list.name || 'Lista').slice(0, 100),
      items: list.items.slice(0, 400),
      updatedAt: list.updatedAt || Date.now(),
    });
    await setDoc(doc(db, 'users', uid, 'lists', list.id), safeList);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteListFromCloud(uid: string, listId: string): Promise<void> {
  const path = `users/${uid}/lists/${listId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'lists', listId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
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
    const staticIds = new Set(INITIAL_CATALOG.map(c => c.id));
    const favoriteIds = catalog.filter(c => c.isFavorite).map(c => c.id).slice(0, 500);
    const customItems = catalog.filter(c => !staticIds.has(c.id)).slice(0, 300).map(item => stripUndefined(item));

    await setDoc(doc(db, 'users', uid, 'meta', 'catalogPrefs'), {
      favoriteIds,
      customItems,
      updatedAt: Date.now(),
    });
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
  const customItems = (cloudPrefs.customItems || []).map(item => ({
    ...item,
    isFavorite: favSet.has(item.id) || Boolean(item.isFavorite),
  }));

  const baseItems = INITIAL_CATALOG.map(item => ({
    ...item,
    isFavorite: favSet.has(item.id),
  }));

  return [...customItems, ...baseItems];
}

export async function pullAllUserData(uid: string): Promise<CloudUserSnapshot> {
  try {
    const [profileSnap, listsSnap, historySnap, prefsSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDocs(query(collection(db, 'users', uid, 'lists'), limit(MAX_LISTS_PULL))),
      getDocs(query(collection(db, 'users', uid, 'history'), limit(MAX_HISTORY_PULL))),
      getDoc(doc(db, 'users', uid, 'meta', 'catalogPrefs')),
    ]);

    const profile = profileSnap.exists() ? (profileSnap.data() as UserProfile) : null;
    const lists = listsSnap.docs
      .map(d => d.data() as ShoppingList)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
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
    const [listsSnap, historySnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'lists'), limit(MAX_LISTS_PULL))),
      getDocs(query(collection(db, 'users', uid, 'history'), limit(MAX_HISTORY_PULL))),
    ]);

    const batch = writeBatch(db);
    listsSnap.docs.forEach(d => batch.delete(d.ref));
    historySnap.docs.forEach(d => batch.delete(d.ref));
    batch.set(doc(db, 'users', uid, 'meta', 'catalogPrefs'), {
      favoriteIds: [],
      customItems: [],
      updatedAt: Date.now(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
