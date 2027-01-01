import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { isAdminEmail } from './auth';
import { BroadcastMessage, BroadcastType } from '../types';

const DISMISSED_KEY = 'mercadopro_dismissed_broadcasts';
const NOTIFIED_KEY = 'mercadopro_notified_broadcasts';

export function getDismissedBroadcastIds(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function dismissBroadcastId(id: string): void {
  try {
    const current = getDismissedBroadcastIds();
    if (!current.includes(id)) {
      const next = [id, ...current].slice(0, 60);
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getNotifiedBroadcastIds(): string[] {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function markBroadcastNotified(id: string): void {
  try {
    const current = getNotifiedBroadcastIds();
    if (!current.includes(id)) {
      const next = [id, ...current].slice(0, 60);
      localStorage.setItem(NOTIFIED_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function sendGlobalBroadcast(input: {
  title: string;
  message: string;
  type: BroadcastType;
}): Promise<BroadcastMessage> {
  const user = auth.currentUser;
  if (!user || !isAdminEmail(user.email)) {
    throw new Error('Somente o administrador BJC pode enviar avisos globais.');
  }
  const cleanTitle = input.title.trim().slice(0, 100);
  const cleanMessage = input.message.trim().slice(0, 600);
  if (!cleanTitle) throw new Error('Escreva um título para o aviso.');
  if (!cleanMessage) throw new Error('Escreva a mensagem do aviso.');

  const id = `bc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const payload: BroadcastMessage = {
    id,
    title: cleanTitle,
    message: cleanMessage,
    type: input.type,
    active: true,
    senderEmail: user.email || '',
    senderName: 'BJC (Admin)',
    createdAt: Date.now(),
  };

  await setDoc(doc(db, 'broadcasts', id), payload);
  return payload;
}

export async function setBroadcastActive(id: string, active: boolean): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isAdminEmail(user.email)) {
    throw new Error('Somente o administrador BJC pode alterar avisos globais.');
  }
  await updateDoc(doc(db, 'broadcasts', id), { active });
}

export async function deleteBroadcast(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isAdminEmail(user.email)) {
    throw new Error('Somente o administrador BJC pode excluir avisos globais.');
  }
  await deleteDoc(doc(db, 'broadcasts', id));
}

export function subscribeBroadcasts(
  onUpdate: (messages: BroadcastMessage[]) => void
): Unsubscribe {
  const q = query(collection(db, 'broadcasts'), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(
    q,
    snapshot => {
      const items = snapshot.docs.map(d => d.data() as BroadcastMessage);
      onUpdate(items);
    },
    err => {
      console.warn('[Broadcasts] listener error:', err);
    }
  );
}
