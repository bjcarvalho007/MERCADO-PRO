import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Loader2, UserPlus, X } from 'lucide-react';
import { DirectListInvite, SavedContact } from '../types';
import { findSavedContact } from '../services/contacts';
import { getRelationshipDisplayLabel, getRelationshipOption } from '../data/relationships';
import { UserAvatar } from './UserAvatar';

interface PendingInvitesBannerProps {
  invites: DirectListInvite[];
  onAccept: (invite: DirectListInvite) => Promise<void>;
  onDecline: (invite: DirectListInvite) => Promise<void>;
  savedContacts?: SavedContact[];
}

export const PendingInvitesBanner: React.FC<PendingInvitesBannerProps> = ({
  invites,
  onAccept,
  onDecline,
  savedContacts = [],
}) => {
  const [busyAction, setBusyAction] = useState<{ id: string; type: 'accept' | 'decline' } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (typeof document === 'undefined' || invites.length === 0) return null;

  const current = invites[0];
  const senderContact = findSavedContact(savedContacts, {
    uid: current.fromUid,
    username: current.fromUsername,
  });
  const senderRelMeta = senderContact ? getRelationshipOption(senderContact.relationship) : null;
  const isAccepting = busyAction?.id === current.id && busyAction.type === 'accept';
  const isDeclining = busyAction?.id === current.id && busyAction.type === 'decline';
  const isBusy = isAccepting || isDeclining;

  const handleAction = async (type: 'accept' | 'decline') => {
    if (isBusy) return;
    setErrorMsg(null);
    setBusyAction({ id: current.id, type });
    try {
      if (type === 'accept') {
        await onAccept(current);
      } else {
        await onDecline(current);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível responder ao convite.');
    } finally {
      setBusyAction(null);
    }
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        key={current.id}
        initial={{ opacity: 0, y: -24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.96 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[195] w-[calc(100%-1.5rem)] max-w-md bg-white dark:bg-[#1D2521] border-2 border-[#16A36A] rounded-3xl shadow-2xl shadow-emerald-950/25 overflow-hidden"
        role="alertdialog"
        aria-label="Convite de lista compartilhada"
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#16A36A] via-[#34D399] to-[#10B981]" />

        <div className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <UserAvatar
                avatar={current.fromAvatar}
                name={current.fromName}
                size="sm"
                animated={false}
              />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#16A36A] text-white flex items-center justify-center ring-2 ring-white dark:ring-[#1D2521]">
                <UserPlus className="w-3 h-3" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#16A36A] dark:text-[#21B77A]">
                  Convite de Lista Compartilhada
                </span>
                {invites.length > 1 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#16A36A]/15 text-[#16A36A] shrink-0">
                    +{invites.length - 1} pendente{invites.length - 1 > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                <p className="text-sm font-extrabold text-gray-900 dark:text-white leading-snug">
                  {senderContact ? senderContact.name : current.fromName}
                  {current.fromUsername && (
                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {' '}(@{current.fromUsername})
                    </span>
                  )}
                </p>
                {senderContact && senderRelMeta && (
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${senderRelMeta.badgeClass}`}
                  >
                    {getRelationshipDisplayLabel(senderContact)}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug mt-0.5">
                Convidou você para participar da lista{' '}
                <strong className="text-gray-900 dark:text-white">“{current.listName}”</strong> em tempo real.
              </p>
            </div>
          </div>

          {errorMsg && (
            <p className="text-[11px] font-semibold text-[#E05252] bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl px-3 py-1.5">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleAction('decline')}
              className="py-2.5 px-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
            >
              {isDeclining ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
              <span>Recusar</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleAction('accept')}
              className="py-2.5 px-3 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-extrabold shadow-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {isAccepting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 stroke-[3]" />}
              <span>Aceitar e Entrar</span>
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};
