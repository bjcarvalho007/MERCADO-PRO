import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Users,
  Heart,
  Smile,
  UserPlus,
  Send,
  X,
  ListChecks,
  Check,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { SavedContact, ShoppingList, UserProfile } from '../types';
import { getRelationshipGroup, getRelationshipDisplayLabel } from '../data/relationships';
import { ContactsSection } from './ContactsSection';
import { SaveContactModal } from './SaveContactModal';
import { sendDirectListInviteByUsername } from '../services/cloudSync';
import { soundService } from '../services/audio';
import { UserAvatar } from './UserAvatar';

interface ContactsViewProps {
  contacts: SavedContact[];
  onSaveContact: (contact: SavedContact) => void;
  onDeleteContact: (contactId: string) => void;
  lists: ShoppingList[];
  currentUserId?: string;
  currentUser: UserProfile;
  onCreateNewList?: () => void;
  onShareListPrepared?: (list: ShoppingList) => void;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  onSaveContact,
  onDeleteContact,
  lists,
  currentUserId,
  currentUser,
  onCreateNewList,
  onShareListPrepared,
}) => {
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [inviteTarget, setInviteTarget] = useState<SavedContact | null>(null);
  const [sendingListId, setSendingListId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast(prev => (prev?.text === text ? null : prev));
    }, 3600);
  };

  const activeLists = useMemo(
    () => lists.filter(l => l.status === 'active'),
    [lists]
  );

  const counts = useMemo(() => {
    let parceiro = 0;
    let familia = 0;
    let amigos = 0;
    contacts.forEach(c => {
      const grp = getRelationshipGroup(c.relationship);
      if (grp === 'parceiro') parceiro += 1;
      else if (grp === 'familia') familia += 1;
      else if (grp === 'amigos') amigos += 1;
    });
    return { total: contacts.length, parceiro, familia, amigos };
  }, [contacts]);

  const handleSendInviteToList = async (contact: SavedContact, list: ShoppingList) => {
    if (!currentUserId) {
      showToast('err', 'Entre na sua conta para enviar convites pelo @usuario.');
      return;
    }
    if (!contact.username) {
      showToast('err', 'Adicione o @usuario neste contato para poder enviar convite.');
      return;
    }

    setSendingListId(list.id);
    try {
      let targetList = list;
      if (!list.isShared) {
        const prepared: ShoppingList = {
          ...list,
          isShared: true,
          inviteCode:
            list.inviteCode || `MP-${Math.floor(1000 + Math.random() * 9000)}`,
          updatedAt: Date.now(),
        };
        if (onShareListPrepared) {
          onShareListPrepared(prepared);
        }
        targetList = prepared;
      }

      await sendDirectListInviteByUsername(
        targetList,
        contact.username,
        currentUserId,
        currentUser
      );
      soundService.playSuccessSound();
      setInviteTarget(null);
      showToast(
        'ok',
        `Convite enviado para ${contact.name} (@${contact.username}) na lista "${list.name}"!`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível enviar o convite.';
      const friendly =
        msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')
          ? 'Permissão pendente no Firebase. Publique o arquivo firestore.rules atualizado no Console do Firebase.'
          : msg;
      showToast('err', friendly);
    } finally {
      setSendingListId(null);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-24 md:pb-10">
      {/* Floating Toast */}
      {typeof document !== 'undefined' && toast && createPortal(
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[180] w-[calc(100%-2rem)] max-w-md px-4 py-3 rounded-2xl text-white text-xs sm:text-sm font-bold flex items-center gap-2.5 shadow-2xl pointer-events-none ${
            toast.type === 'ok'
              ? 'bg-[#16A36A] shadow-[#16A36A]/35'
              : 'bg-[#E05252] shadow-[#E05252]/35'
          }`}
        >
          {toast.type === 'ok' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="leading-snug">{toast.text}</span>
        </div>,
        document.body
      )}

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#16A36A] via-[#189863] to-[#0F6E48] text-white p-5 sm:p-6 shadow-md shadow-[#16A36A]/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" />
              <span>Sua rede de compras</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
              Amigos & Família
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-lg leading-relaxed">
              Salve pessoas pelo <strong>@usuario</strong>, escolha o parentesco (esposa, marido, namorada, filho, pais, amigos...) e convide para qualquer lista com 1 toque.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsQuickAddOpen(true)}
            className="self-start sm:self-auto shrink-0 inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white text-[#127C50] hover:bg-emerald-50 font-extrabold text-xs sm:text-sm shadow-sm active:scale-95 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" />
            <span>Adicionar Contato</span>
          </button>
        </div>
      </div>

      {/* Compact Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#16A36A]/12 text-[#16A36A] flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black text-gray-900 dark:text-white leading-none">
              {counts.total}
            </p>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 truncate mt-0.5">
              Salvos
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
            <Heart className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black text-gray-900 dark:text-white leading-none">
              {counts.parceiro}
            </p>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 truncate mt-0.5">
              Casal
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-[#16A36A] flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black text-gray-900 dark:text-white leading-none">
              {counts.familia}
            </p>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 truncate mt-0.5">
              Família
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/12 text-blue-500 flex items-center justify-center shrink-0">
            <Smile className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black text-gray-900 dark:text-white leading-none">
              {counts.amigos}
            </p>
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 truncate mt-0.5">
              Amigos
            </p>
          </div>
        </div>
      </div>

      {/* Main Organized Contacts Section */}
      <ContactsSection
        contacts={contacts}
        onSaveContact={contact => {
          onSaveContact(contact);
          showToast('ok', `${contact.name} (${getRelationshipDisplayLabel(contact)}) salvo!`);
        }}
        onDeleteContact={id => {
          onDeleteContact(id);
          showToast('ok', 'Contato removido.');
        }}
        currentUserId={currentUserId}
        currentUsername={currentUser.username}
        onInviteContact={contact => {
          if (!currentUserId) {
            showToast('err', 'Entre na sua conta para convidar amigos para listas.');
            return;
          }
          if (activeLists.length === 0) {
            showToast('err', 'Crie uma lista primeiro para poder convidar este contato.');
            return;
          }
          if (activeLists.length === 1) {
            handleSendInviteToList(contact, activeLists[0]);
            return;
          }
          setInviteTarget(contact);
        }}
        inviteLabel={
          activeLists.length === 1 ? `Convidar para "${activeLists[0].name}"` : 'Convidar para lista'
        }
      />

      {/* Quick Add Modal from Hero Button */}
      <SaveContactModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onSave={contact => {
          onSaveContact(contact);
          showToast('ok', `${contact.name} (${getRelationshipDisplayLabel(contact)}) salvo!`);
        }}
        currentUserId={currentUserId}
        currentUsername={currentUser.username}
      />

      {/* Pick List to Invite Modal (when user has 2+ active lists) */}
      {typeof document !== 'undefined' && inviteTarget && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setInviteTarget(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#1D2521] rounded-3xl border border-gray-100 dark:border-gray-800 shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar
                  avatar={inviteTarget.avatar || 'avatar_cart'}
                  name={inviteTarget.name}
                  size="sm"
                  animated={false}
                />
                <div className="min-w-0">
                  <h3 className="font-extrabold text-sm text-gray-900 dark:text-white truncate">
                    Convidar {inviteTarget.name}
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                    Escolha em qual lista deseja convidar @{inviteTarget.username}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                aria-label="Fechar"
                className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
              {activeLists.length === 0 ? (
                <div className="text-center py-6 space-y-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Você ainda não tem listas abertas.
                  </p>
                  {onCreateNewList && (
                    <button
                      type="button"
                      onClick={() => {
                        setInviteTarget(null);
                        onCreateNewList();
                      }}
                      className="px-4 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-bold cursor-pointer"
                    >
                      Criar Nova Lista
                    </button>
                  )}
                </div>
              ) : (
                activeLists.map(l => {
                  const busy = sendingListId === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      disabled={Boolean(sendingListId)}
                      onClick={() => handleSendInviteToList(inviteTarget, l)}
                      className="w-full p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 border border-gray-200 dark:border-gray-700 hover:border-[#16A36A] flex items-center justify-between gap-3 transition active:scale-[0.99] disabled:opacity-60 cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#16A36A]/12 text-[#16A36A] flex items-center justify-center shrink-0">
                          <ListChecks className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                            {l.name}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            {l.items.length} item(s) · {l.isShared ? 'Compartilhada' : 'Será compartilhada ao enviar'}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#16A36A] text-white text-[11px] font-bold shrink-0">
                        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        <span>Enviar</span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
