import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Heart,
  Smile,
  Tag,
  Edit3,
  Trash2,
  Send,
} from 'lucide-react';
import { ContactGroup, SavedContact } from '../types';
import {
  RELATIONSHIP_GROUPS,
  getRelationshipDisplayLabel,
  getRelationshipGroup,
  getRelationshipOption,
} from '../data/relationships';
import { UserAvatar } from './UserAvatar';
import { SaveContactModal } from './SaveContactModal';
import { ConfirmModal } from './ConfirmModal';

interface ContactsSectionProps {
  contacts: SavedContact[];
  onSaveContact: (contact: SavedContact) => void;
  onDeleteContact: (contactId: string) => void;
  currentUserId?: string;
  currentUsername?: string;
  onInviteContact?: (contact: SavedContact) => void;
  inviteLabel?: string;
}

const GROUP_ICONS: Record<ContactGroup, React.ElementType> = {
  parceiro: Heart,
  familia: Users,
  amigos: Smile,
  outros: Tag,
};

export const ContactsSection: React.FC<ContactsSectionProps> = ({
  contacts,
  onSaveContact,
  onDeleteContact,
  currentUserId,
  currentUsername,
  onInviteContact,
  inviteLabel = 'Convidar',
}) => {
  const [groupFilter, setGroupFilter] = useState<'all' | ContactGroup>('all');
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<SavedContact | null>(null);
  const [contactToDelete, setContactToDelete] = useState<SavedContact | null>(null);

  const countsByGroup = useMemo(() => {
    const counts: Record<ContactGroup, number> = {
      parceiro: 0,
      familia: 0,
      amigos: 0,
      outros: 0,
    };
    contacts.forEach(c => {
      const grp = getRelationshipGroup(c.relationship);
      counts[grp] += 1;
    });
    return counts;
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter(c => {
      const grp = getRelationshipGroup(c.relationship);
      if (groupFilter !== 'all' && grp !== groupFilter) return false;
      if (!q) return true;
      const relLabel = getRelationshipDisplayLabel(c).toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.username || '').toLowerCase().includes(q) ||
        relLabel.includes(q) ||
        (c.note || '').toLowerCase().includes(q)
      );
    });
  }, [contacts, groupFilter, search]);

  const groupedSections = useMemo(() => {
    return RELATIONSHIP_GROUPS.map(grp => ({
      meta: grp,
      items: filteredContacts.filter(c => getRelationshipGroup(c.relationship) === grp.id),
    })).filter(sec => sec.items.length > 0);
  }, [filteredContacts]);

  return (
    <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white truncate">
                Amigos & Família
              </h3>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#16A36A]/12 text-[#16A36A]">
                {contacts.length}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">
              Organize seus contatos por parentesco e compartilhe listas com 1 toque
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingContact(null);
            setIsModalOpen(true);
          }}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-extrabold shadow-sm shadow-[#16A36A]/20 active:scale-95 transition cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Adicionar</span>
        </button>
      </div>

      {/* Filters & Search */}
      {contacts.length > 0 && (
        <div className="space-y-2.5">
          {contacts.length >= 3 && (
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por nome, @usuario ou parentesco..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
              />
            </div>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setGroupFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                groupFilter === 'all'
                  ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                  : 'bg-gray-100 dark:bg-gray-800/70 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              Todos ({contacts.length})
            </button>
            {RELATIONSHIP_GROUPS.map(grp => {
              const Icon = GROUP_ICONS[grp.id];
              const count = countsByGroup[grp.id];
              const active = groupFilter === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setGroupFilter(grp.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#16A36A] text-white'
                      : 'bg-gray-100 dark:bg-gray-800/70 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>
                    {grp.shortLabel} ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty State */}
      {contacts.length === 0 ? (
        <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/25 space-y-2.5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
            <Heart className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-gray-800 dark:text-gray-100">
              Nenhum contato salvo ainda
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto leading-relaxed">
              Salve sua esposa, marido, namorada(o), filhos, pais ou amigos pelo @usuario para convidar para as listas em 1 clique.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingContact(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A36A]/12 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-xs font-extrabold transition cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Salvar primeiro contato</span>
          </button>
        </div>
      ) : groupedSections.length === 0 ? (
        <div className="text-center py-8 text-xs font-semibold text-gray-500 dark:text-gray-400">
          Nenhum contato encontrado neste filtro.
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map(({ meta, items }) => {
            const GroupIcon = GROUP_ICONS[meta.id];
            return (
              <div key={meta.id} className="space-y-2">
                <div className="flex items-center gap-1.5 px-1">
                  <GroupIcon className={`w-3.5 h-3.5 ${meta.accentClass}`} />
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {meta.label}
                  </h4>
                  <span className="text-[10px] font-bold text-gray-400">({items.length})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {items.map(contact => {
                    const relMeta = getRelationshipOption(contact.relationship);
                    const relLabel = getRelationshipDisplayLabel(contact);
                    return (
                      <div
                        key={contact.id}
                        className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 flex flex-col gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <UserAvatar
                              avatar={contact.avatar || 'avatar_cart'}
                              name={contact.name}
                              size="md"
                              animated={false}
                            />
                            <div className="min-w-0">
                              <p className="font-extrabold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                                {contact.name}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span
                                  className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${relMeta.badgeClass}`}
                                >
                                  {relLabel}
                                </span>
                                {contact.username && (
                                  <span className="text-[11px] font-semibold text-[#16A36A] truncate">
                                    @{contact.username}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingContact(contact);
                                setIsModalOpen(true);
                              }}
                              title="Editar contato"
                              aria-label={`Editar ${contact.name}`}
                              className="p-1.5 rounded-xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-[#16A36A] transition cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setContactToDelete(contact)}
                              title="Remover contato"
                              aria-label={`Remover ${contact.name}`}
                              className="p-1.5 rounded-xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-700 text-gray-400 hover:text-[#E05252] hover:border-red-200 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {contact.note && (
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug break-words px-0.5">
                            {contact.note}
                          </p>
                        )}

                        {onInviteContact && contact.username && (
                          <button
                            type="button"
                            onClick={() => onInviteContact(contact)}
                            className="w-full py-1.5 px-3 rounded-xl bg-[#16A36A]/10 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>{inviteLabel}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Contact Modal */}
      <SaveContactModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingContact(null);
        }}
        onSave={onSaveContact}
        initialContact={editingContact}
        currentUserId={currentUserId}
        currentUsername={currentUsername}
      />

      {/* Delete Contact Confirmation */}
      <ConfirmModal
        isOpen={Boolean(contactToDelete)}
        title="Remover contato salvo?"
        description={
          contactToDelete
            ? `"${contactToDelete.name}" (${getRelationshipDisplayLabel(contactToDelete)}) será removido da sua lista de Amigos & Família. Isso não remove a pessoa das listas já compartilhadas.`
            : ''
        }
        confirmText="Sim, remover"
        cancelText="Cancelar"
        isDestructive={true}
        onConfirm={() => {
          if (contactToDelete) {
            onDeleteContact(contactToDelete.id);
          }
        }}
        onClose={() => setContactToDelete(null)}
      />
    </div>
  );
};
