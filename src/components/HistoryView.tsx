import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../utils/scrollLock';
import { formatDateBR } from '../utils/dateFormat';
import { ShoppingHistoryRecord, ShoppingList, ListItem } from '../types';
import {
  Calendar,
  TrendingUp,
  Search,
  Copy,
  CheckCircle2,
  DollarSign,
  ShoppingBag,
  History,
  Trash2,
  X,
  Eye,
  Wallet,
  Circle,
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';
import {
  HistorySpendingChart,
  HistoryGranularity,
  PeriodBucket,
  getPeriodKeyForItem,
} from './HistorySpendingChart';

interface HistoryViewProps {
  history: ShoppingHistoryRecord[];
  lists?: ShoppingList[];
  onReuseHistoryList: (record: ShoppingHistoryRecord) => void;
  onDeleteHistoryRecord: (recordId: string) => void;
}

interface ResolvedHistoryRecord {
  record: ShoppingHistoryRecord;
  items: ListItem[];
  itemsSum: number;
  plannedBudget?: number;
  totalPaid: number;
  budgetRemaining?: number; // plannedBudget - totalPaid (> 0 sobrou, < 0 passou)
  itemCount: number;
  boughtItemCount: number;
}

function resolveHistoryRecord(
  record: ShoppingHistoryRecord,
  listsById: Map<string, ShoppingList>
): ResolvedHistoryRecord {
  const sourceList = listsById.get(record.listId);

  const recordHasPrices = record.items.some(i => (i.unitPrice || 0) > 0);
  const recordHasBought = record.items.some(i => i.isBought);
  const sourceHasPrices = sourceList ? sourceList.items.some(i => (i.unitPrice || 0) > 0) : false;
  const sourceHasBought = sourceList ? sourceList.items.some(i => i.isBought) : false;

  // Recover real items from original list for older records that had been saved from a stale snapshot
  const items =
    (recordHasPrices || recordHasBought || !sourceList || (!sourceHasPrices && !sourceHasBought))
      ? record.items
      : sourceList.items;

  const itemsSum = items.reduce(
    (sum, i) => sum + ((i.unitPrice || 0) > 0 ? (i.unitPrice || 0) * (i.quantity || 1) : 0),
    0
  );

  const plannedBudgetRaw =
    record.budget ??
    sourceList?.budget ??
    sourceList?.targetGoal ??
    sourceList?.maxLimit ??
    undefined;
  const plannedBudget = plannedBudgetRaw && plannedBudgetRaw > 0 ? plannedBudgetRaw : undefined;

  const totalPaid =
    record.totalPaid && record.totalPaid > 0
      ? record.totalPaid
      : sourceList?.finalAmountPaid && sourceList.finalAmountPaid > 0
      ? sourceList.finalAmountPaid
      : itemsSum;

  const budgetRemaining =
    plannedBudget !== undefined ? plannedBudget - totalPaid : undefined;

  const itemCount = items.length || record.itemCount;
  // A finalized purchase in History is always concluded, so all listed items count as finalized
  const boughtItemCount = itemCount;

  return {
    record,
    items,
    itemsSum,
    plannedBudget,
    totalPaid,
    budgetRemaining,
    itemCount,
    boughtItemCount,
  };
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  lists = [],
  onReuseHistoryList,
  onDeleteHistoryRecord,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<ShoppingHistoryRecord | null>(null);
  const [granularity, setGranularity] = useState<HistoryGranularity>('month');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodBucket | null>(null);

  const listsById = useMemo(() => {
    const map = new Map<string, ShoppingList>();
    lists.forEach(l => map.set(l.id, l));
    return map;
  }, [lists]);

  const resolvedAll = useMemo(
    () => history.map(r => resolveHistoryRecord(r, listsById)),
    [history, listsById]
  );

  const selectedResolved = useMemo(
    () => (selectedRecordId ? resolvedAll.find(r => r.record.id === selectedRecordId) || null : null),
    [selectedRecordId, resolvedAll]
  );

  useEffect(() => {
    if (!selectedResolved) return;
    const unlockScroll = lockBodyScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedRecordId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedResolved]);

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const analyticsItems = useMemo(
    () =>
      resolvedAll.map(r => ({
        id: r.record.id,
        date: r.record.date,
        completedAt: r.record.completedAt,
        totalPaid: r.totalPaid,
        plannedBudget: r.plannedBudget,
        itemCount: r.itemCount,
      })),
    [resolvedAll]
  );

  const filtered = resolvedAll.filter(({ record, items }) => {
    if (selectedPeriod) {
      const key = getPeriodKeyForItem(record.date, record.completedAt, granularity);
      if (key !== selectedPeriod.key) return false;
    }
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      record.name.toLowerCase().includes(q) ||
      items.some(i => i.name.toLowerCase().includes(q))
    );
  });

  // Aggregate stats using accurate resolved numbers
  const totalSpentAllTime = resolvedAll.reduce((sum, r) => sum + r.totalPaid, 0);
  const averageTrip = resolvedAll.length > 0 ? totalSpentAllTime / resolvedAll.length : 0;
  const totalItemsBought = resolvedAll.reduce((sum, r) => sum + r.boughtItemCount, 0);

  return (
    <div className="space-y-6 pb-24 md:pb-8">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
          Histórico de Compras
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Veja o orçamento planejado, quanto foi gasto e todos os itens com seus valores reais
        </p>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Total Acumulado
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white block">
            {formatCurrency(totalSpentAllTime)}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            em {history.length} {history.length === 1 ? 'compra concluída' : 'compras concluídas'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Média por Compra
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white block">
            {formatCurrency(averageTrip)}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            valor médio desembolsado
          </span>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Total de Itens
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white block">
            {totalItemsBought}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            produtos adquiridos
          </span>
        </div>
      </div>

      {/* Interactive Spending Variation Chart (Semana / Mês / Ano) */}
      {resolvedAll.length > 0 && (
        <HistorySpendingChart
          items={analyticsItems}
          selectedPeriodKey={selectedPeriod?.key || null}
          granularity={granularity}
          onGranularityChange={next => {
            setGranularity(next);
            setSelectedPeriod(null);
          }}
          onSelectPeriod={setSelectedPeriod}
        />
      )}

      {/* Active Period Filter Banner */}
      {selectedPeriod && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#16A36A]/10 border border-[#16A36A]/35 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 text-gray-800 dark:text-gray-100">
            <Calendar className="w-4 h-4 text-[#16A36A] shrink-0" />
            <span>
              Exibindo compras de <strong>{selectedPeriod.fullLabel}</strong> ({filtered.length}{' '}
              {filtered.length === 1 ? 'compra' : 'compras'} •{' '}
              <strong className="text-[#16A36A]">{formatCurrency(selectedPeriod.totalPaid)}</strong>)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPeriod(null)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-[11px] font-bold hover:bg-gray-50 cursor-pointer"
          >
            <X className="w-3 h-3" />
            Mostrar todas
          </button>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Pesquisar histórico por nome da lista ou produto..."
          className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-2xl text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
        />
      </div>

      {/* Past Trips List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white dark:bg-[#1D2521] rounded-3xl border border-dashed border-gray-200 dark:border-gray-800">
          <History className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <h4 className="text-base font-bold text-gray-800 dark:text-gray-200 mb-1">
            Nenhuma compra no histórico
          </h4>
          <p className="text-xs text-gray-400 max-w-xs mx-auto">
            Quando você concluir suas compras no Modo Supermercado, elas aparecerão salvas aqui para consulta e reaproveitamento.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(resolved => {
            const { record, plannedBudget, totalPaid, budgetRemaining, itemCount, boughtItemCount } = resolved;
            return (
              <div
                key={record.id}
                className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs transition hover:border-[#16A36A]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-gray-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateBR(record.date)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-[#16A36A] px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Concluída
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-gray-900 dark:text-white break-words">
                    {record.name}
                  </h3>

                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {itemCount} {itemCount === 1 ? 'item comprado' : 'itens comprados'}
                    {record.participants && record.participants.length > 0 && ` • Com: ${record.participants.join(', ')}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] text-gray-400 block">Total Pago</span>
                    <span className="text-lg font-black text-gray-900 dark:text-white block leading-tight">
                      {formatCurrency(totalPaid)}
                    </span>
                    {plannedBudget !== undefined && budgetRemaining !== undefined ? (
                      <div className="mt-0.5 space-y-0.5">
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                          Orçamento: <strong className="text-gray-700 dark:text-gray-200">{formatCurrency(plannedBudget)}</strong>
                        </span>
                        <span
                          className={`text-[11px] block font-bold ${
                            budgetRemaining >= 0 ? 'text-[#16A36A]' : 'text-[#E05252]'
                          }`}
                        >
                          {budgetRemaining > 0
                            ? `Sobrou ${formatCurrency(budgetRemaining)}`
                            : budgetRemaining < 0
                            ? `Passou ${formatCurrency(Math.abs(budgetRemaining))}`
                            : 'No limite exato'}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedRecordId(record.id)}
                      className="p-2 rounded-xl text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition active:scale-95 cursor-pointer"
                      title="Ver detalhes dos itens e valores"
                      aria-label="Ver detalhes da compra"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onReuseHistoryList(record)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16A36A]/10 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer"
                      title="Criar nova lista idêntica a partir desta compra antiga"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Reaproveitar</span>
                    </button>

                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setRecordToDelete(record);
                      }}
                      className="p-2 rounded-xl text-[#E05252] hover:bg-[#E05252]/10 transition active:scale-95 cursor-pointer"
                      title="Apagar esta compra do histórico"
                      aria-label="Apagar lista do histórico"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal to Delete History Record */}
      <ConfirmModal
        isOpen={!!recordToDelete}
        title="Apagar Registro do Histórico?"
        description={`Deseja realmente apagar o registro da compra "${recordToDelete?.name}" realizada em ${formatDateBR(recordToDelete?.date)}? Os dados desta compra serão removidos permanentemente.`}
        confirmText="Sim, Apagar"
        cancelText="Cancelar"
        isDestructive={true}
        onConfirm={() => {
          if (recordToDelete) {
            onDeleteHistoryRecord(recordToDelete.id);
            if (selectedRecordId === recordToDelete.id) {
              setSelectedRecordId(null);
            }
            setRecordToDelete(null);
          }
        }}
        onClose={() => setRecordToDelete(null)}
      />

      {/* Trip Details Modal (portaled so it always centers on viewport) */}
      {typeof document !== 'undefined' &&
        selectedResolved &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in"
            onClick={() => setSelectedRecordId(null)}
          >
            <div
              className="w-full max-w-lg bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 p-5 sm:p-6 space-y-4 max-h-[88vh] flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#16A36A] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateBR(selectedResolved.record.date)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-[#16A36A] px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      Concluída
                    </span>
                  </div>
                  <h3 className="font-extrabold text-lg sm:text-xl text-gray-900 dark:text-white mt-1 break-words">
                    {selectedResolved.record.name}
                  </h3>
                  <p className="text-xs text-gray-400">
                    {selectedResolved.itemCount} {selectedResolved.itemCount === 1 ? 'item comprado' : 'itens comprados'} • Compra finalizada
                  </p>
                </div>
                <button
                  onClick={() => setSelectedRecordId(null)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer shrink-0"
                  aria-label="Fechar detalhes"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Financial Summary Box: Orçamento / Valor para gastar, Total Pago, Sobrou ou Passou */}
              <div className="p-3.5 bg-gray-50 dark:bg-black/25 rounded-2xl border border-gray-100 dark:border-gray-800 space-y-2.5 shrink-0">
                <div
                  className={`grid gap-2.5 ${
                    selectedResolved.plannedBudget !== undefined ? 'grid-cols-3' : 'grid-cols-2'
                  }`}
                >
                  {selectedResolved.plannedBudget !== undefined && (
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide flex items-center gap-1">
                        <Wallet className="w-3 h-3 shrink-0" />
                        <span className="truncate">Para Gastar</span>
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-gray-800 dark:text-gray-100 block mt-0.5">
                        {formatCurrency(selectedResolved.plannedBudget)}
                      </span>
                    </div>
                  )}

                  <div className="min-w-0">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">
                      Total Pago
                    </span>
                    <span className="text-sm sm:text-base font-black text-[#16A36A] block mt-0.5">
                      {formatCurrency(selectedResolved.totalPaid)}
                    </span>
                  </div>

                  {selectedResolved.plannedBudget !== undefined &&
                  selectedResolved.budgetRemaining !== undefined ? (
                    <div className="min-w-0 text-right">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">
                        {selectedResolved.budgetRemaining > 0
                          ? 'Sobrou'
                          : selectedResolved.budgetRemaining < 0
                          ? 'Passou'
                          : 'Saldo'}
                      </span>
                      <span
                        className={`text-sm sm:text-base font-black block mt-0.5 ${
                          selectedResolved.budgetRemaining >= 0
                            ? 'text-[#16A36A]'
                            : 'text-[#E05252]'
                        }`}
                      >
                        {formatCurrency(Math.abs(selectedResolved.budgetRemaining))}
                      </span>
                    </div>
                  ) : (
                    <div className="min-w-0 text-right">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide block">
                        Soma dos Itens
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-gray-700 dark:text-gray-200 block mt-0.5">
                        {formatCurrency(selectedResolved.itemsSum)}
                      </span>
                    </div>
                  )}
                </div>

                {selectedResolved.plannedBudget !== undefined &&
                  selectedResolved.itemsSum > 0 &&
                  Math.abs(selectedResolved.itemsSum - selectedResolved.totalPaid) > 0.01 && (
                    <div className="pt-2 border-t border-gray-200/70 dark:border-gray-800 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>Soma dos itens com preço na lista:</span>
                      <strong className="text-gray-700 dark:text-gray-200">
                        {formatCurrency(selectedResolved.itemsSum)}
                      </strong>
                    </div>
                  )}
              </div>

              {/* Items List with exact values from the list */}
              <div className="flex-1 overflow-y-auto pr-1 divide-y divide-gray-100 dark:divide-gray-800">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider pb-2">
                  Itens desta Compra ({selectedResolved.items.length})
                </h4>
                {selectedResolved.items.length === 0 ? (
                  <p className="text-xs text-gray-400 py-6 text-center">
                    Nenhum item registrado nesta compra.
                  </p>
                ) : (
                  selectedResolved.items.map((item, idx) => {
                    const hasPrice = (item.unitPrice || 0) > 0;
                    const lineTotal = hasPrice ? (item.unitPrice || 0) * (item.quantity || 1) : 0;
                    return (
                      <div
                        key={item.id || idx}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold block break-words text-gray-900 dark:text-gray-100">
                              {item.name}
                            </span>
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                              {item.quantity} {item.unit}
                              {hasPrice && item.quantity !== 1
                                ? ` × ${formatCurrency(item.unitPrice || 0)}`
                                : ''}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {hasPrice ? (
                            <span className="font-extrabold text-gray-900 dark:text-white">
                              {formatCurrency(lineTotal)}
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-gray-400" title="Incluído no total pago da compra">
                              —
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-800 shrink-0">
                <button
                  onClick={() => setRecordToDelete(selectedResolved.record)}
                  className="px-3.5 py-2.5 rounded-xl text-[#E05252] hover:bg-[#E05252]/10 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Apagar</span>
                </button>
                <button
                  onClick={() => {
                    onReuseHistoryList(selectedResolved.record);
                    setSelectedRecordId(null);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#16A36A] text-white text-xs font-bold hover:bg-[#138a59] transition flex items-center justify-center gap-1.5 shadow-sm shadow-[#16A36A]/20 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  <span>Reaproveitar como Nova Lista</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
