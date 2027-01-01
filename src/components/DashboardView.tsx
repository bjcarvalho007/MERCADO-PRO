import React from 'react';
import { ShoppingList, UserProfile } from '../types';
import { BudgetSummaryCard } from './BudgetSummaryCard';
import { UserAvatar } from './UserAvatar';
import { 
  Plus, 
  ShoppingCart, 
  ListChecks, 
  BookOpen, 
  Users, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  Sparkles,
  ChevronRight
} from 'lucide-react';

interface DashboardViewProps {
  user: UserProfile;
  lists: ShoppingList[];
  onSelectList: (listId: string) => void;
  onCreateList: () => void;
  onQuickAdd: () => void;
  onStartSupermarketMode: (list: ShoppingList) => void;
  onNavigateToTab: (tab: 'lists' | 'catalog' | 'history' | 'profile') => void;
  onOpenProfileEdit?: () => void;
  onOpenOnboarding?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  lists,
  onSelectList,
  onCreateList,
  onQuickAdd,
  onStartSupermarketMode,
  onNavigateToTab,
  onOpenProfileEdit,
  onOpenOnboarding,
}) => {
  // Personalized greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  const activeLists = lists.filter(l => l.status === 'active');
  const mainActiveList = activeLists[0];

  // Aggregate stats
  const totalPendingItems = activeLists.reduce(
    (sum, l) => sum + l.items.filter(i => !i.isBought).length,
    0
  );
  const totalBoughtItems = activeLists.reduce(
    (sum, l) => sum + l.items.filter(i => i.isBought).length,
    0
  );
  const totalEstimatedAmount = activeLists.reduce((sum, l) => {
    return sum + l.items.reduce((itemSum, item) => itemSum + (item.unitPrice ? item.unitPrice * item.quantity : 0), 0);
  }, 0);

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onOpenProfileEdit}
          className="flex items-center gap-3 text-left group transition hover:opacity-90 active:scale-98"
          title="Clique para personalizar seu nome ou foto"
        >
          <div className="relative">
            <UserAvatar avatar={user.avatar} name={user.name} size="lg" />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-700 flex items-center justify-center text-[10px] shadow-xs text-gray-500 group-hover:text-[#16A36A]">
              ✎
            </span>
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 block">
              {getGreeting()},
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-1.5">
              <span>{user.name ? `${user.name} 👋` : 'Bem-vindo! 👋'}</span>
            </h2>
            {!user.name && (
              <span className="text-[11px] font-semibold text-[#16A36A] hover:underline block">
                + Toque para definir seu nome ou foto
              </span>
            )}
          </div>
        </button>

        <button
          data-tour="create-list-btn"
          onClick={onCreateList}
          className="flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-xs sm:text-sm font-bold shadow-sm shadow-[#16A36A]/20 hover:brightness-105 active:scale-95 transition"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Nova Lista</span>
        </button>
      </div>

      {/* Quick Status / Financial Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs min-w-0">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold mb-1">
            <ListChecks className="w-4 h-4 text-[#16A36A] shrink-0" />
            <span className="leading-snug">Listas Ativas</span>
          </div>
          <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white break-words">
            {activeLists.length}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5 leading-snug">
            {lists.filter(l => l.isShared).length} compartilhada(s)
          </span>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs min-w-0">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold mb-1">
            <ShoppingCart className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="leading-snug">A Comprar</span>
          </div>
          <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white break-words">
            {totalPendingItems}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5 leading-snug">
            produtos pendentes
          </span>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs min-w-0">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold mb-1">
            <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />
            <span className="leading-snug">No Carrinho</span>
          </div>
          <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white break-words">
            {totalBoughtItems}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5 leading-snug">
            já separados
          </span>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs min-w-0">
          <div className="flex items-center gap-2 text-gray-400 text-xs font-semibold mb-1">
            <TrendingUp className="w-4 h-4 text-[#16A36A] shrink-0" />
            <span className="leading-snug">Total Previsto</span>
          </div>
          <span className="text-lg sm:text-2xl font-black text-gray-900 dark:text-white break-words block leading-snug">
            {formatCurrency(totalEstimatedAmount)}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5 leading-snug">
            soma das listas
          </span>
        </div>
      </div>

      {/* Active Lists Overview — Single Spotlight OR Clean Multi-List Grid */}
      {activeLists.length === 1 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span>Lista em Andamento</span>
              {mainActiveList.isShared && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                  <Users className="w-3 h-3" />
                  Compartilhada
                </span>
              )}
            </h3>

            <button
              onClick={() => onSelectList(mainActiveList.id)}
              className="text-xs font-semibold text-[#16A36A] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Ver detalhes</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white dark:bg-[#1D2521] border-2 border-[#16A36A]/20 hover:border-[#16A36A]/40 rounded-3xl p-5 shadow-xs transition space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-lg font-extrabold text-gray-900 dark:text-white">
                  {mainActiveList.name}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {mainActiveList.items.length} itens cadastrados • {mainActiveList.items.filter(i => i.isBought).length} já no carrinho
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectList(mainActiveList.id)}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                >
                  <ListChecks className="w-4 h-4 text-[#16A36A]" />
                  <span>1. Montar Lista</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartSupermarketMode(mainActiveList)}
                  className="px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-bold shadow-sm shadow-[#16A36A]/30 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>2. Ir às Compras (Supermercado)</span>
                </button>
              </div>
            </div>

            <BudgetSummaryCard list={mainActiveList} compact={true} />
          </div>
        </div>
      ) : activeLists.length > 1 ? (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
              <span>Suas Listas em Andamento</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-[#16A36A]/15 text-[#16A36A]">
                {activeLists.length}
              </span>
            </h3>

            <button
              type="button"
              onClick={() => onNavigateToTab('lists')}
              className="text-xs font-semibold text-[#16A36A] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>Ver todas</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {activeLists.map(list => {
              const totalItems = list.items.length;
              const boughtItems = list.items.filter(i => i.isBought).length;
              const progressPct =
                totalItems > 0 ? Math.round((boughtItems / totalItems) * 100) : 0;
              const estimated = list.items.reduce(
                (sum, item) => sum + (item.unitPrice ? item.unitPrice * item.quantity : 0),
                0
              );
              const budgetLimit = list.maxLimit || list.budget || 0;
              const isOverBudget = budgetLimit > 0 && estimated > budgetLimit;

              return (
                <div
                  key={list.id}
                  className="bg-white dark:bg-[#1D2521] border-2 border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/45 rounded-3xl p-4 sm:p-5 shadow-xs transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          {list.isShared && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                              <Users className="w-3 h-3" />
                              Compartilhada
                            </span>
                          )}
                          {budgetLimit > 0 && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isOverBudget
                                  ? 'bg-red-500/15 text-[#E05252]'
                                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                              }`}
                            >
                              Limite: {formatCurrency(budgetLimit)}
                            </span>
                          )}
                        </div>
                        <h4 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white truncate">
                          {list.name}
                        </h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {boughtItems}/{totalItems} no carrinho • {totalItems - boughtItems} pendente(s)
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-bold text-gray-400 uppercase block">
                          Previsto
                        </span>
                        <span
                          className={`text-sm sm:text-base font-black ${
                            isOverBudget ? 'text-[#E05252]' : 'text-[#16A36A]'
                          }`}
                        >
                          {formatCurrency(estimated)}
                        </span>
                      </div>
                    </div>

                    {/* Clean progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-gray-400">
                        <span>Progresso</span>
                        <span className="text-gray-700 dark:text-gray-200 font-bold">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            progressPct === 100 ? 'bg-emerald-500' : 'bg-[#16A36A]'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectList(list.id)}
                      className="px-3 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                    >
                      <ListChecks className="w-4 h-4 text-[#16A36A] shrink-0" />
                      <span className="truncate">Abrir Lista</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartSupermarketMode(list)}
                      className="px-3 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4 shrink-0" />
                      <span className="truncate">Ir às Compras</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 px-6 bg-white dark:bg-[#1D2521] rounded-3xl border border-gray-100 dark:border-gray-800 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-[#16A36A]/20 to-[#21B77A]/20 text-[#16A36A] flex items-center justify-center mb-4 shadow-sm">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-extrabold text-gray-900 dark:text-white mb-2">
            Bem-vindo ao MercadoPro!
          </h3>
          <p className="text-sm font-semibold text-[#16A36A] dark:text-[#21B77A] mb-1">
            "Sua lista inteligente, suas compras sob controle."
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-5 leading-relaxed">
            Siga os 3 passos abaixo para organizar suas compras de supermercado com praticidade e controle total dos gastos:
          </p>

          {/* Practical On-Screen 3-Step Guide for New Users */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-2xl mx-auto mb-6 text-left">
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-[#16A36A]/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 rounded-full bg-[#16A36A] text-white text-xs font-black flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="text-xs font-extrabold text-gray-900 dark:text-white leading-snug">
                  Crie a Lista em Casa
                </span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-snug">
                Toque em <strong>Nova Lista</strong>, dê um nome e defina um limite de gastos se quiser.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-500/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-black flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="text-xs font-extrabold text-gray-900 dark:text-white leading-snug">
                  Adicione Favoritos
                </span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-snug">
                Abra os cards de categoria, marque a estrelinha (⭐) e adicione itens sem repetir.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-500/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-xs font-extrabold text-gray-900 dark:text-white leading-snug">
                  Modo Supermercado
                </span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-snug">
                Na loja, entre no <strong>Modo Supermercado</strong> para marcar itens, pôr preços e finalizar.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onCreateList}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white font-bold text-sm shadow-md shadow-[#16A36A]/30 hover:brightness-105 active:scale-95 transition flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Criar Minha Primeira Lista</span>
            </button>
            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 font-bold text-sm transition active:scale-95 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#16A36A]" />
                <span>Ver Tutorial Passo a Passo</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick Shortcuts */}
      <div>
        <h3 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
          Atalhos Rápidos
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={onQuickAdd}
            className="p-4 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/40 text-left transition group shadow-xs"
          >
            <div className="w-9 h-9 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="font-bold text-xs sm:text-sm text-gray-800 dark:text-gray-200 block">
              Adicionar Produto
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5">
              Pesquisa rápida no catálogo
            </span>
          </button>

          <button
            onClick={() => onNavigateToTab('catalog')}
            className="p-4 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/40 text-left transition group shadow-xs"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs sm:text-sm text-gray-800 dark:text-gray-200 block">
              Catálogo Geral
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5">
              +180 itens organizados
            </span>
          </button>

          <button
            onClick={() => onNavigateToTab('lists')}
            className="p-4 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/40 text-left transition group shadow-xs"
          >
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <ListChecks className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs sm:text-sm text-gray-800 dark:text-gray-200 block">
              Minhas Listas
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5">
              Organizar e duplicar
            </span>
          </button>

          <button
            onClick={() => onNavigateToTab('history')}
            className="p-4 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/40 text-left transition group shadow-xs"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <Clock className="w-5 h-5" />
            </div>
            <span className="font-bold text-xs sm:text-sm text-gray-800 dark:text-gray-200 block">
              Histórico
            </span>
            <span className="text-[11px] text-gray-400 block mt-0.5">
              Gastos anteriores
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
