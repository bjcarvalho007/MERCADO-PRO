import React, { useState } from 'react';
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
  Sparkles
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
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'completed' | 'archived' | 'shared'>('all');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Filtered lists
  const filteredLists = lists.filter(l => {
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

        <button
          onClick={onCreateList}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-xs sm:text-sm font-bold shadow-sm shadow-[#16A36A]/20 hover:brightness-105 active:scale-95 transition"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Criar Nova Lista</span>
        </button>
      </div>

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

      {/* Lists Grid */}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredLists.map(list => {
            const totalItems = list.items.length;
            const boughtItems = list.items.filter(i => i.isBought).length;
            const progress = totalItems > 0 ? Math.round((boughtItems / totalItems) * 100) : 0;
            const totalEstimated = list.items.reduce(
              (sum, i) => sum + (i.unitPrice ? i.unitPrice * i.quantity : 0),
              0
            );

            return (
              <div
                key={list.id}
                className="group relative bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/40 rounded-3xl p-5 shadow-xs transition flex flex-col justify-between"
              >
                {/* List Header */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {list.isShared && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                            <Users className="w-2.5 h-2.5" />
                            Casal/Família
                          </span>
                        )}
                        <span className="text-[10px] text-gray-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3 shrink-0" />
                          {list.date}
                        </span>
                      </div>

                      <h3
                        onClick={() => onSelectList(list.id)}
                        className="font-bold text-base text-gray-900 dark:text-white group-hover:text-[#16A36A] transition cursor-pointer break-words leading-snug"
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
                      <span className="text-[11px] text-gray-400 block">Total Estimado</span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {formatCurrency(totalEstimated)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-gray-400 block">Orçamento</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        {list.budget ? formatCurrency(list.budget) : 'Sem limite'}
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
                        className="h-full bg-[#16A36A] rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    onClick={() => onSelectList(list.id)}
                    className="flex-1 min-w-[7rem] py-2 px-3 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-bold text-gray-800 dark:text-gray-200 transition"
                  >
                    {list.status === 'active' ? '1. Editar Lista' : 'Abrir Lista'}
                  </button>

                  {list.status === 'active' && (
                    <button
                      onClick={() => onStartSupermarketMode(list)}
                      className="flex-1 min-w-[7rem] py-2 px-3 rounded-xl bg-[#16A36A] text-white hover:bg-[#128958] text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition active:scale-95"
                      title="Entrar no Modo Supermercado para iniciar a compra"
                    >
                      <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                      <span>2. Compras</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
