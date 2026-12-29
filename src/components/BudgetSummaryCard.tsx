import React from 'react';
import { ShoppingList } from '../types';
import { TrendingUp, AlertTriangle, CheckCircle2, DollarSign, HelpCircle } from 'lucide-react';

interface BudgetSummaryCardProps {
  list: ShoppingList;
  onEditBudget?: () => void;
  compact?: boolean;
}

export const BudgetSummaryCard: React.FC<BudgetSummaryCardProps> = ({ list, onEditBudget, compact = false }) => {
  // Financial calculations
  const totalEstimated = list.items.reduce((sum, item) => {
    return sum + (item.unitPrice ? item.unitPrice * item.quantity : 0);
  }, 0);

  const totalBought = list.items
    .filter(i => i.isBought)
    .reduce((sum, item) => {
      return sum + (item.unitPrice ? item.unitPrice * item.quantity : 0);
    }, 0);

  const itemsWithoutPrice = list.items.filter(i => !i.unitPrice || i.unitPrice <= 0).length;
  const totalItems = list.items.length;
  const boughtCount = list.items.filter(i => i.isBought).length;

  const budgetBase = list.maxLimit || list.targetGoal || list.budget || 0;
  const progressPercent = budgetBase > 0 ? Math.min(Math.round((totalEstimated / budgetBase) * 100), 200) : 0;
  const boughtPercent = budgetBase > 0 ? Math.min(Math.round((totalBought / budgetBase) * 100), 100) : 0;
  const remainingBalance = budgetBase > 0 ? budgetBase - totalEstimated : 0;

  // Status color logic
  let statusColor = 'text-[#16A36A]';
  let barColor = 'bg-[#16A36A]';
  let badgeText = 'Dentro do orçamento';
  let badgeBg = 'bg-[#16A36A]/10 text-[#16A36A] border-[#16A36A]/20';

  if (budgetBase > 0) {
    if (progressPercent > 100) {
      statusColor = 'text-[#E05252]';
      barColor = 'bg-[#E05252]';
      badgeText = 'Ultrapassou o limite!';
      badgeBg = 'bg-[#E05252]/10 text-[#E05252] border-[#E05252]/30';
    } else if (progressPercent >= 90) {
      statusColor = 'text-[#E6A23C]';
      barColor = 'bg-[#E6A23C]';
      badgeText = 'Atenção: 90%+ atingido';
      badgeBg = 'bg-[#E6A23C]/10 text-[#E6A23C] border-[#E6A23C]/30';
    } else if (progressPercent >= 75) {
      statusColor = 'text-amber-500';
      barColor = 'bg-amber-500';
      badgeText = '75% do orçamento';
      badgeBg = 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
    } else if (progressPercent >= 50) {
      statusColor = 'text-[#16A36A]';
      barColor = 'bg-[#21B77A]';
      badgeText = '50% utilizado';
      badgeBg = 'bg-[#16A36A]/10 text-[#16A36A] border-[#16A36A]/20';
    }
  }

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  if (compact) {
    return (
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800/80 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[#16A36A]" />
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total no Carrinho
            </span>
          </div>
          <span className="text-base font-bold text-gray-900 dark:text-white">
            {formatCurrency(totalBought)}
          </span>
        </div>

        {budgetBase > 0 && (
          <div>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-xs text-gray-500 dark:text-gray-400 mb-1">
              <span>{boughtCount}/{totalItems} itens ({boughtPercent}% da meta)</span>
              <span className="font-semibold">Saldo: {formatCurrency(remainingBalance)}</span>
            </div>
            <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div 
                className={`h-full ${barColor} transition-all duration-500 rounded-full`}
                style={{ width: `${Math.min(boughtPercent, 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-[#1D2521] border rounded-2xl p-3.5 sm:p-5 shadow-xs transition-all ${
      progressPercent > 100
        ? 'border-red-400 dark:border-red-500/60 ring-2 ring-red-400/30'
        : progressPercent >= 80
        ? 'border-amber-400 dark:border-amber-500/50 ring-1 ring-amber-400/20'
        : 'border-gray-100 dark:border-gray-800/80'
    }`}>
      {/* Header with Title and Status Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2.5 mb-3 sm:mb-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] sm:text-xs font-bold text-gray-400 dark:text-gray-500 tracking-wider uppercase">
              Controle Financeiro
            </span>
            {budgetBase > 0 && (
              <span className={`px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold rounded-full border ${badgeBg}`}>
                {badgeText}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
              {formatCurrency(totalEstimated)}
            </span>
            <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-400">
              estimado
            </span>
          </div>
        </div>

        {onEditBudget && (
          <button
            type="button"
            onClick={onEditBudget}
            className="flex items-center gap-1.5 text-xs font-bold text-[#16A36A] dark:text-[#21B77A] bg-[#16A36A]/10 hover:bg-[#16A36A]/20 active:scale-95 px-3 py-1.5 rounded-xl border border-[#16A36A]/20 transition shrink-0 shadow-2xs"
            title="Alterar meta ou limite de gastos desta lista"
          >
            <span>✎</span>
            <span>{budgetBase > 0 ? 'Ajustar Meta / Limite' : '+ Definir Meta de Gastos'}</span>
          </button>
        )}
      </div>

      {/* Animated Visual Warning Banners */}
      {budgetBase > 0 && progressPercent > 100 && (
        <div className="mb-3.5 p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-2 animate-pulse">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 animate-bounce" />
          <span>🚨 Limite Ultrapassado! Total estimado ultrapassou o teto estipulado em {formatCurrency(Math.abs(remainingBalance))}!</span>
        </div>
      )}

      {budgetBase > 0 && progressPercent >= 80 && progressPercent <= 100 && (
        <div className="mb-3.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-700 dark:text-amber-400 text-xs font-bold flex items-center gap-2 animate-pulse">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>⚠️ Atenção: Perto do Limite! Você já atingiu {progressPercent}% do limite. Restam apenas {formatCurrency(remainingBalance)}.</span>
        </div>
      )}

      {/* Progress Bar if budget is defined */}
      {budgetBase > 0 ? (
        <div className="mb-4">
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs mb-1.5 font-medium">
            <span className="text-gray-500 dark:text-gray-400">
              {progressPercent}% do limite ({formatCurrency(totalEstimated)} de {formatCurrency(budgetBase)})
            </span>
            <span className={`font-semibold ${remainingBalance < 0 ? 'text-[#E05252]' : 'text-gray-600 dark:text-gray-300'}`}>
              {remainingBalance >= 0 ? `Resta: ${formatCurrency(remainingBalance)}` : `Excedeu: ${formatCurrency(Math.abs(remainingBalance))}`}
            </span>
          </div>

          <div className="w-full h-3 bg-gray-100 dark:bg-gray-800/80 rounded-full overflow-hidden p-0.5">
            <div
              className={`h-full ${barColor} rounded-full transition-all duration-500`}
              style={{ width: `${Math.min(progressPercent, 100)}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="p-3 mb-4 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-dashed border-gray-200 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span>Esta lista não possui meta de gastos configurada.</span>
          {onEditBudget && (
            <button
              onClick={onEditBudget}
              className="font-bold text-[#16A36A] hover:underline shrink-0 ml-2"
            >
              Definir limite
            </button>
          )}
        </div>
      )}

      {/* Financial Breakdown Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-gray-100 dark:border-gray-800/60 text-xs">
        <div className="bg-gray-50 dark:bg-gray-800/30 p-2.5 rounded-xl min-w-0">
          <span className="text-gray-400 dark:text-gray-500 block text-[11px]">No Carrinho</span>
          <span className="font-bold text-sm text-[#16A36A] dark:text-[#21B77A]">
            {formatCurrency(totalBought)}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5">
            {boughtCount} de {totalItems} itens
          </span>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/30 p-2.5 rounded-xl">
          <span className="text-gray-400 dark:text-gray-500 block text-[11px]">Pendente</span>
          <span className="font-bold text-sm text-gray-800 dark:text-gray-200">
            {formatCurrency(totalEstimated - totalBought)}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5">
            {totalItems - boughtCount} itens restantes
          </span>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/30 p-2.5 rounded-xl">
          <span className="text-gray-400 dark:text-gray-500 block text-[11px]">Meta Desejada</span>
          <span className="font-bold text-sm text-gray-800 dark:text-gray-200">
            {list.targetGoal ? formatCurrency(list.targetGoal) : 'Não def.'}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5">
            {list.maxLimit ? `Limite: ${formatCurrency(list.maxLimit)}` : 'Sem teto'}
          </span>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/30 p-2.5 rounded-xl">
          <span className="text-gray-400 dark:text-gray-500 block text-[11px]">Sem Preço</span>
          <span className={`font-bold text-sm ${itemsWithoutPrice > 0 ? 'text-[#E6A23C]' : 'text-gray-500'}`}>
            {itemsWithoutPrice} {itemsWithoutPrice === 1 ? 'item' : 'itens'}
          </span>
          <span className="text-[10px] text-gray-400 block mt-0.5">
            {itemsWithoutPrice > 0 ? 'Não somados no total' : 'Todos precificados'}
          </span>
        </div>
      </div>
    </div>
  );
};
