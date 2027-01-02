import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { db, stripUndefined } from './firebase';
import { ContactRelationship, SavedContact } from '../types';
import { safeAvatarForCloud } from './cloudSync';

const CONTACTS_STORAGE_KEY = 'mercadopro_saved_contacts';
const MAX_CONTACTS = 200;

export function normalizeContactUsername(raw?: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 24);
}

export function buildContactId(uid?: string, username?: string): string {
  const safeUid = (uid || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (safeUid) return `cnt_${safeUid}`.slice(0, 128);
  const cleanUser = normalizeContactUsername(username);
  if (cleanUser) return `cnt_u_${cleanUser.replace(/[^a-z0-9_-]/g, '_')}`.slice(0, 128);
  return `cnt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getLocalContacts(): SavedContact[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CONTACTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(c => c && typeof c.id === 'string' && typeof c.name === 'string')
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  } catch {
    return [];
  }
}

export function saveLocalContacts(contacts: SavedContact[]): void {
  if (typeof window === 'undefined') return;
  try {
    const sorted = [...contacts]
      .slice(0, MAX_CONTACTS)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearLocalContacts(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CONTACTS_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function findSavedContact(
  contacts: SavedContact[],
  opts: { uid?: string; username?: string; name?: string }
): SavedContact | undefined {
  const cleanUid = opts.uid?.trim();
  const cleanUser = normalizeContactUsername(opts.username);
  if (cleanUid) {
    const byUid = contacts.find(c => c.uid === cleanUid || c.id === buildContactId(cleanUid));
    if (byUid) return byUid;
  }
  if (cleanUser) {
    const byUser = contacts.find(c => normalizeContactUsername(c.username) === cleanUser);
    if (byUser) return byUser;
  }
  return undefined;
}

export function mergeContacts(local: SavedContact[], cloud: SavedContact[]): SavedContact[] {
  const map = new Map<string, SavedContact>();
  for (const c of local) {
    if (c?.id) map.set(c.id, c);
  }
  for (const c of cloud) {
    if (!c?.id) continue;
    const prev = map.get(c.id);
    if (!prev || (c.updatedAt || 0) >= (prev.updatedAt || 0)) {
      map.set(c.id, c);
    }
  }
  return Array.from(map.values())
    .slice(0, MAX_CONTACTS)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function sanitizeContact(input: {
  id?: string;
  uid?: string;
  username?: string;
  name: string;
  avatar?: string;
  relationship: ContactRelationship;
  customLabel?: string;
  note?: string;
  createdAt?: number;
}): SavedContact {
  const cleanUsername = normalizeContactUsername(input.username);
  const cleanUid = input.uid?.trim() || undefined;
  const now = Date.now();
  const cleanName = (input.name.trim() || cleanUsername || 'Contato').slice(0, 60);
  const cleanCustom =
    input.relationship === 'outro' && input.customLabel?.trim()
      ? input.customLabel.trim().slice(0, 40)
      : undefined;
  const cleanNote = input.note?.trim() ? input.note.trim().slice(0, 120) : undefined;

  return stripUndefined({
    id: input.id || buildContactId(cleanUid, cleanUsername),
    uid: cleanUid,
    username: cleanUsername || undefined,
    name: cleanName,
    avatar: safeAvatarForCloud(input.avatar),
    relationship: input.relationship,
    customLabel: cleanCustom,
    note: cleanNote,
    createdAt: input.createdAt || now,
    updatedAt: now,
  });
}

export async function pushContactToCloud(uid: string, contact: SavedContact): Promise<void> {
  if (!uid || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
  try {
    await setDoc(doc(db, 'users', uid, 'contacts', contact.id), stripUndefined(contact));
  } catch {
    // Non-fatal offline or pending firestore.rules update — kept safely in localStorage
  }
}

export async function deleteContactFromCloud(uid: string, contactId: string): Promise<void> {
  if (!uid || !contactId || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'contacts', contactId));
  } catch {
    // Non-fatal offline or pending firestore.rules update
  }
}

export function subscribeUserContacts(
  uid: string,
  onContacts: (contacts: SavedContact[]) => void
): Unsubscribe {
  const q = query(collection(db, 'users', uid, 'contacts'), limit(MAX_CONTACTS));
  return onSnapshot(
    q,
    snap => {
      const cloud = snap.docs
        .map(d => d.data() as SavedContact)
        .filter(c => c && typeof c.id === 'string' && typeof c.name === 'string');
      onContacts(cloud);
    },
    () => {
      // Keep local contacts intact if offline or pending firestore.rules publish
    }
  );
}
