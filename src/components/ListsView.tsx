import React, { useState } from 'react';
import { formatDateBR } from '../utils/dateFormat';
import { ShoppingList } from '../types';
import { 
  Plus, 
  Search, 
  Copy, 
  Archive, 
  Trash2, 
  Edit3, 
  Users, 
  CheckCircle2, 
  Calendar, 
  DollarSign, 
  ShoppingCart,
  MoreVertical,
  Filter,
  Sparkles,
  UserPlus,
  Loader2,
  X,
  AlertCircle,
  Clock,
  QrCode
} from 'lucide-react';

interface ListsViewProps {
  lists: ShoppingList[];
  onSelectList: (listId: string) => void;
  onCreateList: () => void;
  onDuplicateList: (listId: string) => void;
  onDeleteList: (listId: string) => void;
  onArchiveList: (listId: string) => void;
  onReopenList: (listId: string) => void;
  onStartSupermarketMode: (list: ShoppingList) => void;
  onJoinSharedList?: (code: string) => Promise<void>;
  onOpenScanner?: () => void;
}

export const ListsView: React.FC<ListsViewProps> = ({
  lists,
  onSelectList,
  onCreateList,
  onDuplicateList,
  onDeleteList,
  onArchiveList,
  onReopenList,
  onStartSupermarketMode,
  onJoinSharedList,
  onOpenScanner,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'completed' | 'archived' | 'shared'>('all');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onJoinSharedList) return;
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setJoinError('Digite o código completo (ex: MP-7892).');
      return;
    }
    setJoinError(null);
    setIsJoining(true);
    try {
      await onJoinSharedList(cleaned);
      setJoinCode('');
      setIsJoinOpen(false);
    } catch (err: any) {
      setJoinError(err?.message || 'Não foi possível entrar nesta lista.');
    } finally {
      setIsJoining(false);
    }
  };

  // Always prioritize active (open/in-progress) lists first, then completed, then archived
  const STATUS_RANK: Record<ShoppingList['status'], number> = {
    active: 0,
    completed: 1,
    archived: 2,
  };

  const filteredLists = lists
    .filter(l => {
      if (filterTab === 'active' && l.status !== 'active') return false;
      if (filterTab === 'completed' && l.status !== 'completed') return false;
      if (filterTab === 'archived' && l.status !== 'archived') return false;
      if (filterTab === 'shared' && !l.isShared) return false;

      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        (l.notes && l.notes.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const rankDiff = (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9);
      if (rankDiff !== 0) return rankDiff;
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });

  const formatCurrency = (val?: number) => {
    if (!val) return 'R$ 0,00';
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="space-y-5 pb-20 md:pb-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Minhas Listas
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Gerencie suas listas de compras individuais e compartilhadas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenScanner && (
            <button
              type="button"
              onClick={onOpenScanner}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-[#16A36A]/45 text-[#16A36A] text-xs sm:text-sm font-bold hover:bg-[#16A36A]/15 active:scale-95 transition cursor-pointer"
            >
              <QrCode className="w-4 h-4 shrink-0" />
              <span>Ler QR / Conectar</span>
            </button>
          )}

          {onJoinSharedList && (
            <button
              type="button"
              onClick={() => {
                setIsJoinOpen(prev => !prev);
                setJoinError(null);
              }}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#1D2521] border border-[#16A36A]/40 text-[#16A36A] text-xs sm:text-sm font-bold hover:bg-[#16A36A]/10 active:scale-95 transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Entrar com Código</span>
            </button>
          )}

          <button
            onClick={onCreateList}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-xs sm:text-sm font-bold shadow-sm shadow-[#16A36A]/20 hover:brightness-105 active:scale-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Criar Nova Lista</span>
          </button>
        </div>
      </div>

      {/* Inline Join Shared List Panel */}
      {isJoinOpen && onJoinSharedList && (
        <form
          onSubmit={handleJoinSubmit}
          className="p-4 rounded-2xl bg-[#16A36A]/10 border border-[#16A36A]/30 space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#16A36A] flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              Entrar em lista compartilhada em tempo real
            </span>
            <button
              type="button"
              onClick={() => setIsJoinOpen(false)}
              className="p-1 text-gray-500 hover:text-gray-800 dark:hover:text-white rounded-lg cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={e => {
                setJoinCode(e.target.value.toUpperCase());
                setJoinError(null);
              }}
              placeholder="Cole o código (ex: MP-7892)"
              maxLength={16}
              autoFocus
              className="flex-1 px-3.5 py-2.5 bg-white dark:bg-[#1D2521] border border-[#16A36A]/30 rounded-xl text-sm font-mono font-bold tracking-wider uppercase text-gray-900 dark:text-white placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:normal-case placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
            <button
              type="submit"
              disabled={isJoining}
              className="px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-60 cursor-pointer shrink-0"
            >
              {isJoining ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              <span>{isJoining ? 'Entrando...' : 'Entrar'}</span>
            </button>
          </div>
          {joinError && (
            <p className="text-xs font-semibold text-[#E05252] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{joinError}</span>
            </p>
          )}
        </form>
      )}

      {/* Search & Filter Tabs */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Pesquisar lista por nome ou observação..."
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-2xl text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {[
            { id: 'all', label: `Todas (${lists.length})` },
            { id: 'active', label: `Em Andamento (${lists.filter(l => l.status === 'active').length})` },
            ...(lists.some(l => l.isShared)
              ? [{ id: 'shared', label: `Compartilhadas (${lists.filter(l => l.isShared).length})` }]
              : []),
            { id: 'completed', label: `Concluídas (${lists.filter(l => l.status === 'completed').length})` },
            { id: 'archived', label: `Arquivadas (${lists.filter(l => l.status === 'archived').length})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-full font-semibold transition shrink-0 ${
                filterTab === tab.id
                  ? 'bg-[#16A36A] text-white shadow-xs'
                  : 'bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lists Grid (grouped cleanly when viewing All so active lists always stand out first) */}
      {filteredLists.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white dark:bg-[#1D2521] rounded-3xl border border-dashed border-gray-200 dark:border-gray-800">
          <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">
            Nenhuma lista encontrada para este filtro
          </p>
          <button
            onClick={onCreateList}
            className="px-4 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-bold hover:bg-[#128958] transition"
          >
            Criar Nova Lista
          </button>
        </div>
      ) : (
        (() => {
          const renderListCard = (list: ShoppingList) => {
            const totalItems = list.items.length;
            const boughtItems = list.items.filter(i => i.isBought).length;
            const progress = totalItems > 0 ? Math.round((boughtItems / totalItems) * 100) : 0;
            const itemsSum = list.items.reduce(
              (sum, i) => sum + (i.unitPrice ? i.unitPrice * i.quantity : 0),
              0
            );
            const isCompleted = list.status === 'completed';
            const isArchived = list.status === 'archived';
            const plannedBudget = list.budget || list.targetGoal || list.maxLimit;
            const displayTotal = isCompleted
              ? list.finalAmountPaid || itemsSum
              : itemsSum;

            return (
              <div
                key={list.id}
                className={`group relative rounded-3xl p-5 shadow-xs transition flex flex-col justify-between border ${
                  isCompleted
                    ? 'bg-emerald-50/45 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/50 hover:border-emerald-400/60'
                    : isArchived
                    ? 'bg-gray-50/80 dark:bg-[#19201D] border-dashed border-gray-200 dark:border-gray-800 opacity-80'
                    : 'bg-white dark:bg-[#1D2521] border-gray-200/80 dark:border-gray-800 hover:border-[#16A36A]/50 shadow-sm'
                }`}
              >
                {/* List Header */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-[#16A36A] px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            Concluída
                          </span>
                        ) : isArchived ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-600 dark:text-gray-300 bg-gray-200/80 dark:bg-gray-800 px-2.5 py-0.5 rounded-full">
                            <Archive className="w-3 h-3 shrink-0" />
                            Arquivada
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-500/12 border border-blue-500/20 px-2.5 py-0.5 rounded-full">
                            <Clock className="w-3 h-3 shrink-0" />
                            Em andamento
                          </span>
                        )}

                        {list.isShared && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                            <Users className="w-2.5 h-2.5" />
                            Casal/Família
                          </span>
                        )}

                        <span className="text-[10px] text-gray-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3 shrink-0" />
                          {formatDateBR(list.date)}
                        </span>
                      </div>

                      <h3
                        onClick={() => onSelectList(list.id)}
                        className={`font-bold text-base transition cursor-pointer break-words leading-snug ${
                          isCompleted
                            ? 'text-emerald-950 dark:text-emerald-100 group-hover:text-[#16A36A]'
                            : 'text-gray-900 dark:text-white group-hover:text-[#16A36A]'
                        }`}
                      >
                        {list.name}
                      </h3>
                    </div>

                    {/* Three-dots menu */}
                    <div className="relative">
                      <button
                        onClick={() => setActiveMenuId(activeMenuId === list.id ? null : list.id)}
                        className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {activeMenuId === list.id && (
                        <div className="absolute right-0 top-8 z-20 w-40 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 p-1.5 space-y-1 text-xs animate-in zoom-in-95">
                          <button
                            onClick={() => {
                              setActiveMenuId(null);
                              onDuplicateList(list.id);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Duplicar Lista</span>
                          </button>

                          {list.status === 'active' ? (
                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                onArchiveList(list.id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span>Arquivar</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                onReopenList(list.id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Reabrir</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setActiveMenuId(null);
                              onDeleteList(list.id);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-[#E05252] hover:bg-[#E05252]/10 rounded-xl"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {list.notes && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 mb-3">
                      {list.notes}
                    </p>
                  )}

                  {/* Financial & Items Stats */}
                  <div className="flex items-center justify-between text-xs mb-3 pt-2 border-t border-gray-100 dark:border-gray-800/80">
                    <div>
                      <span className="text-[11px] text-gray-400 block">
                        {isCompleted ? 'Total Pago' : 'Soma dos Itens'}
                      </span>
                      <span
                        className={`font-bold ${
                          isCompleted ? 'text-[#16A36A]' : 'text-gray-900 dark:text-white'
                        }`}
                      >
                        {formatCurrency(displayTotal)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-gray-400 block">Orçamento</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        {plannedBudget ? formatCurrency(plannedBudget) : 'Sem limite'}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1 mb-4">
                    <div className="flex justify-between text-[11px] text-gray-500">
                      <span>{boughtItems} de {totalItems} itens ({progress}%)</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isCompleted ? 'bg-[#16A36A]' : 'bg-blue-500'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    onClick={() => onSelectList(list.id)}
                    className={`flex-1 min-w-[7rem] py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isCompleted
                        ? 'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200/80 dark:hover:bg-emerald-900/60'
                        : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200'
                    }`}
                  >
                    {list.status === 'active'
                      ? '1. Editar Lista'
                      : isCompleted
                      ? 'Ver Lista Concluída'
                      : 'Abrir Lista'}
                  </button>

                  {list.status === 'active' && (
                    <button
                      onClick={() => onStartSupermarketMode(list)}
                      className="flex-1 min-w-[7rem] py-2 px-3 rounded-xl bg-[#16A36A] text-white hover:bg-[#128958] text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer"
                      title="Entrar no Modo Supermercado para iniciar a compra"
                    >
                      <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                      <span>2. Compras</span>
                    </button>
                  )}
                </div>
              </div>
            );
          };

          const activeGroup = filteredLists.filter(l => l.status === 'active');
          const completedGroup = filteredLists.filter(l => l.status === 'completed');
          const archivedGroup = filteredLists.filter(l => l.status === 'archived');
          const showGroupedHeaders =
            filterTab === 'all' &&
            [activeGroup.length > 0, completedGroup.length > 0, archivedGroup.length > 0].filter(Boolean).length > 1;

          if (!showGroupedHeaders) {
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredLists.map(renderListCard)}
              </div>
            );
          }

          return (
            <div className="space-y-6">
              {activeGroup.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      <Clock className="w-3.5 h-3.5" />
                      Em andamento / Aguardando compras ({activeGroup.length})
                    </span>
                    <div className="h-px flex-1 bg-blue-200/70 dark:bg-blue-900/50" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {activeGroup.map(renderListCard)}
                  </div>
                </section>
              )}

              {completedGroup.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#16A36A]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Concluídas ({completedGroup.length})
                    </span>
                    <div className="h-px flex-1 bg-emerald-200/80 dark:bg-emerald-900/50" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {completedGroup.map(renderListCard)}
                  </div>
                </section>
              )}

              {archivedGroup.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      <Archive className="w-3.5 h-3.5" />
                      Arquivadas ({archivedGroup.length})
                    </span>
                    <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {archivedGroup.map(renderListCard)}
                  </div>
                </section>
              )}
            </div>
          );
        })()
      )}
    </div>
  );
};
