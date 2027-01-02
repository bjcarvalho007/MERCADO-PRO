import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Search,
  Check,
  Loader2,
  UserPlus,
  Heart,
  Users,
  Smile,
  Tag,
  AtSign,
  AlertCircle,
  Save,
} from 'lucide-react';
import { ContactGroup, ContactRelationship, SavedContact } from '../types';
import {
  RELATIONSHIP_GROUPS,
  RELATIONSHIP_OPTIONS,
  getRelationshipGroup,
  getRelationshipOption,
} from '../data/relationships';
import { lookupUserByUsername } from '../services/cloudSync';
import { normalizeContactUsername, sanitizeContact } from '../services/contacts';
import { soundService } from '../services/audio';
import { UserAvatar } from './UserAvatar';

export interface SaveContactDraft {
  id?: string;
  uid?: string;
  username?: string;
  name?: string;
  avatar?: string;
  relationship?: ContactRelationship;
  customLabel?: string;
  note?: string;
  createdAt?: number;
}

interface SaveContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (contact: SavedContact) => void;
  initialContact?: SavedContact | null;
  draft?: SaveContactDraft | null;
  currentUserId?: string;
  currentUsername?: string;
}

const GROUP_ICONS: Record<ContactGroup, React.ElementType> = {
  parceiro: Heart,
  familia: Users,
  amigos: Smile,
  outros: Tag,
};

export const SaveContactModal: React.FC<SaveContactModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialContact,
  draft,
  currentUserId,
  currentUsername,
}) => {
  const isEditing = Boolean(initialContact);

  const [username, setUsername] = useState('');
  const [uid, setUid] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('avatar_cart');
  const [selectedGroup, setSelectedGroup] = useState<ContactGroup>('familia');
  const [relationship, setRelationship] = useState<ContactRelationship>('amigo');
  const [customLabel, setCustomLabel] = useState('');
  const [note, setNote] = useState('');

  const [isSearching, setIsSearching] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const source = initialContact || draft || null;
    const initRel: ContactRelationship = source?.relationship || 'esposa';
    setUsername(source?.username || '');
    setUid(source?.uid);
    setName(source?.name || '');
    setAvatar(source?.avatar || 'avatar_cart');
    setRelationship(initRel);
    setSelectedGroup(getRelationshipGroup(initRel));
    setCustomLabel(source?.customLabel || '');
    setNote(source?.note || '');
    setLookupStatus(null);
    setFormError(null);
    setIsSearching(false);
  }, [isOpen, initialContact, draft]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const groupOptions = useMemo(
    () => RELATIONSHIP_OPTIONS.filter(opt => opt.group === selectedGroup),
    [selectedGroup]
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const selectedRelMeta = getRelationshipOption(relationship);
  const isUsernameLocked = Boolean(initialContact?.uid || draft?.uid);

  const handleLookup = async () => {
    const clean = normalizeContactUsername(username);
    if (!clean) {
      setLookupStatus({ type: 'err', text: 'Digite o @usuario para buscar (ex: @maria).' });
      return;
    }
    if (currentUsername && normalizeContactUsername(currentUsername) === clean) {
      setLookupStatus({ type: 'err', text: 'Esse é o seu próprio @usuario.' });
      return;
    }
    setIsSearching(true);
    setLookupStatus(null);
    setFormError(null);
    try {
      const found = await lookupUserByUsername(clean);
      if (currentUserId && found.uid === currentUserId) {
        setLookupStatus({ type: 'err', text: 'Você não pode salvar seu próprio perfil.' });
        return;
      }
      setUid(found.uid);
      setUsername(found.username);
      if (!name.trim()) setName(found.displayName);
      setLookupStatus({
        type: 'ok',
        text: `Usuário encontrado: ${found.displayName} (@${found.username})`,
      });
      soundService.playCheckSound();
    } catch (err) {
      setLookupStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível buscar este @usuario agora.',
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    const cleanUser = normalizeContactUsername(username);

    if (!cleanName && !cleanUser) {
      setFormError('Informe o nome ou o @usuario da pessoa.');
      return;
    }
    if (relationship === 'outro' && !customLabel.trim()) {
      setFormError('Digite qual é a relação ou parentesco no campo "Outro".');
      return;
    }

    const contact = sanitizeContact({
      id: initialContact?.id || draft?.id,
      uid,
      username: cleanUser || undefined,
      name: cleanName || cleanUser,
      avatar,
      relationship,
      customLabel: relationship === 'outro' ? customLabel.trim() : undefined,
      note: note.trim() || undefined,
      createdAt: initialContact?.createdAt || draft?.createdAt,
    });

    onSave(contact);
    soundService.playSuccessSound();
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
              <UserPlus className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base truncate">
                {isEditing ? 'Editar Contato' : 'Salvar Amigo ou Familiar'}
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                Defina o parentesco ou relação para convidar com 1 toque
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Preview strip */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800">
            <UserAvatar avatar={avatar} name={name || username || 'C'} size="md" animated={false} />
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-sm text-gray-900 dark:text-white truncate">
                {name.trim() || (username ? `@${normalizeContactUsername(username)}` : 'Novo contato')}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                {username && (
                  <span className="text-[11px] font-semibold text-[#16A36A] truncate">
                    @{normalizeContactUsername(username)}
                  </span>
                )}
                <span
                  className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${selectedRelMeta.badgeClass}`}
                >
                  {relationship === 'outro'
                    ? customLabel.trim() || 'Outro'
                    : selectedRelMeta.label}
                </span>
              </div>
            </div>
          </div>

          {/* @usuario + Lookup */}
          <div className="space-y-1.5">
            <label
              htmlFor="contact-username-input"
              className="block text-xs font-bold text-gray-700 dark:text-gray-300"
            >
              @usuario no MercadoPro {!isUsernameLocked && <span className="text-gray-400 font-medium">(opcional se quiser só organizar)</span>}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <AtSign className="w-4 h-4 text-[#16A36A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="contact-username-input"
                  type="text"
                  value={username}
                  disabled={isUsernameLocked}
                  onChange={e => {
                    setUsername(e.target.value.replace(/^@+/, '').replace(/\s+/g, ''));
                    setUid(undefined);
                    if (lookupStatus) setLookupStatus(null);
                  }}
                  placeholder="ex: maria.silva"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#16A36A]/40 focus:border-[#16A36A] disabled:opacity-65"
                />
              </div>
              {!isUsernameLocked && (
                <button
                  type="button"
                  onClick={handleLookup}
                  disabled={isSearching || !username.trim()}
                  className="px-3.5 py-2.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-bold flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition disabled:opacity-45 shrink-0 cursor-pointer"
                >
                  {isSearching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>Buscar</span>
                </button>
              )}
            </div>

            {lookupStatus && (
              <div
                className={`flex items-start gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold ${
                  lookupStatus.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50'
                }`}
              >
                {lookupStatus.type === 'ok' ? (
                  <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#16A36A]" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#E05252]" />
                )}
                <span>{lookupStatus.text}</span>
              </div>
            )}
          </div>

          {/* Display name / nickname */}
          <div className="space-y-1.5">
            <label
              htmlFor="contact-name-input"
              className="block text-xs font-bold text-gray-700 dark:text-gray-300"
            >
              Nome ou apelido
            </label>
            <input
              id="contact-name-input"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={60}
              placeholder="Ex: Maria, Amor, João (filho), Dona Clara..."
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#16A36A]/40 focus:border-[#16A36A]"
            />
          </div>

          {/* Relationship Group Selector */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
              Parentesco ou relação
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-gray-100 dark:bg-gray-800/80 rounded-2xl">
              {RELATIONSHIP_GROUPS.map(grp => {
                const Icon = GROUP_ICONS[grp.id];
                const isActive = selectedGroup === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroup(grp.id);
                      if (getRelationshipGroup(relationship) !== grp.id) {
                        const first = RELATIONSHIP_OPTIONS.find(o => o.group === grp.id);
                        if (first) setRelationship(first.id);
                      }
                    }}
                    className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-[#1D2521] text-gray-900 dark:text-white shadow-xs'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? grp.accentClass : ''}`} />
                    <span className="truncate">{grp.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Specific Relationship Pills inside the selected group */}
            <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/35 border border-gray-100 dark:border-gray-800 max-h-44 overflow-y-auto">
              {groupOptions.map(opt => {
                const active = relationship === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setRelationship(opt.id);
                      setFormError(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition active:scale-95 cursor-pointer ${
                      active
                        ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-xs'
                        : 'bg-white dark:bg-[#1D2521] border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#16A36A]/50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {relationship === 'outro' && (
              <input
                type="text"
                value={customLabel}
                onChange={e => {
                  setCustomLabel(e.target.value);
                  setFormError(null);
                }}
                maxLength={40}
                placeholder="Digite o parentesco ou relação (ex: Afilhado, Sócio, Babá...)"
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-semibold bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-700/60 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-amber-400/40"
              />
            )}
          </div>

          {/* Optional Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="contact-note-input"
              className="block text-xs font-bold text-gray-700 dark:text-gray-300"
            >
              Observação <span className="text-gray-400 font-medium">(opcional)</span>
            </label>
            <input
              id="contact-note-input"
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              maxLength={120}
              placeholder="Ex: Compra as coisas do churrasco, sem lactose..."
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#16A36A]/40 focus:border-[#16A36A]"
            />
          </div>

          {formError && (
            <div className="flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-semibold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E05252]" />
              <span>{formError}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs sm:text-sm font-bold hover:bg-gray-200 dark:hover:bg-gray-700 active:scale-95 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-extrabold shadow-md shadow-[#16A36A]/25 flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Salvar Alterações' : 'Salvar Contato'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
