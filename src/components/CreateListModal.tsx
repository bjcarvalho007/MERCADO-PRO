import React, { useState } from 'react';
import { formatDateBR } from '../utils/dateFormat';
import { ShoppingList } from '../types';
import { X, Plus, Calendar, DollarSign, Users, Sparkles, HelpCircle } from 'lucide-react';
import { CurrencyInput, parseCurrencyInput, formatCurrencyValue } from './CurrencyInput';

interface CreateListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate?: (listData: Partial<ShoppingList>) => void;
  onSave?: (listId: string, updates: Partial<ShoppingList>) => void;
  initialList?: ShoppingList | null;
}

export const CreateListModal: React.FC<CreateListModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  onSave,
  initialList,
}) => {
  const isEditing = Boolean(initialList);
  const [name, setName] = useState(initialList?.name || '');
  const [date, setDate] = useState(initialList?.date || new Date().toISOString().split('T')[0]);
  const [targetGoal, setTargetGoal] = useState(
    initialList?.targetGoal !== undefined ? formatCurrencyValue(initialList.targetGoal) : ''
  );
  const [maxLimit, setMaxLimit] = useState(
    initialList?.maxLimit !== undefined ? formatCurrencyValue(initialList.maxLimit) : ''
  );
  const [notes, setNotes] = useState(initialList?.notes || '');
  const [isShared, setIsShared] = useState(initialList ? initialList.isShared : false);
  const [showBudgetExplain, setShowBudgetExplain] = useState(false);

  // Sync state when initialList or isOpen changes
  React.useEffect(() => {
    if (initialList) {
      setName(initialList.name || '');
      setDate(initialList.date || new Date().toISOString().split('T')[0]);
      setTargetGoal(initialList.targetGoal !== undefined ? formatCurrencyValue(initialList.targetGoal) : '');
      setMaxLimit(initialList.maxLimit !== undefined ? formatCurrencyValue(initialList.maxLimit) : '');
      setNotes(initialList.notes || '');
      setIsShared(initialList.isShared);
    } else {
      setName('');
      setDate(new Date().toISOString().split('T')[0]);
      setTargetGoal('');
      setMaxLimit('');
      setNotes('');
      setIsShared(false);
    }
  }, [initialList, isOpen]);

  const presets = [
    { title: 'Compra do Mês', target: 700, limit: 800, notes: 'Reposição completa da despensa e limpeza' },
    { title: 'Compra Semanal', target: 200, limit: 250, notes: 'Itens frescos, pães e laticínios' },
    { title: 'Feira & Hortifruti', target: 80, limit: 100, notes: 'Frutas, verduras e temperos' },
    { title: 'Churrasco em Família', target: 250, limit: 300, notes: 'Carnes, carvão e bebidas' },
    { title: 'Material de Limpeza', target: 120, limit: 150, notes: 'Produtos de higiene e lavanderia' },
    { title: 'Reposição Rápida', target: 60, limit: 80, notes: 'Itens urgentes que acabaram' },
  ];

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parsedTarget = parseCurrencyInput(targetGoal);
    const parsedLimit = parseCurrencyInput(maxLimit);

    const data: Partial<ShoppingList> = {
      name: name.trim(),
      date,
      targetGoal: parsedTarget,
      maxLimit: parsedLimit,
      budget: parsedLimit || parsedTarget,
      notes: notes.trim(),
      isShared,
    };

    if (isEditing && initialList && onSave) {
      onSave(initialList.id, data);
    } else if (onCreate) {
      onCreate({
        ...data,
        items: [],
      });
    }

    onClose();
  };

  const handleApplyPreset = (preset: typeof presets[0]) => {
    setName(preset.title);
    setTargetGoal(formatCurrencyValue(preset.target));
    setMaxLimit(formatCurrencyValue(preset.limit));
    setNotes(preset.notes);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <Plus className="w-4 h-4 stroke-[3]" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">
                {isEditing ? 'Ajustar Metas e Lista' : 'Criar Nova Lista'}
              </h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                {isEditing ? 'Atualize o orçamento, metas de gastos ou dados da compra' : 'Defina o nome, orçamento e metas da compra'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preset Badges */}
        <div className="px-6 pt-3">
          <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#16A36A]" />
            Modelos Rápidos (Toque para preencher):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="px-2.5 py-1 text-[11px] font-medium bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A]/10 hover:text-[#16A36A] text-gray-700 dark:text-gray-300 rounded-lg transition active:scale-95"
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Nome da Lista <span className="text-[#16A36A]">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: Compra do Mês, Feira de Quarta..."
              className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center justify-between gap-2">
                <span>Data Prevista</span>
                {date && (
                  <span className="text-[11px] font-bold text-[#16A36A] tabular-nums">
                    {formatDateBR(date)}
                  </span>
                )}
              </label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={e => setIsShared(e.target.checked)}
                  className="w-4 h-4 text-[#16A36A] rounded-md focus:ring-[#16A36A]"
                />
                <div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block leading-tight">
                    Compartilhar
                  </span>
                  <span className="text-[10px] text-gray-400 block">
                    Opcional • Modo Casal / Família
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Budget & Target Goal */}
          <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/30 border border-gray-200/80 dark:border-gray-700/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-[#16A36A]" />
                Metas Financeiras (Opcionais)
              </span>
              <button
                type="button"
                onClick={() => setShowBudgetExplain(!showBudgetExplain)}
                className="text-[11px] text-[#16A36A] hover:underline flex items-center gap-0.5"
              >
                <HelpCircle className="w-3 h-3" />
                <span>Meta vs Limite</span>
              </button>
            </div>

            {showBudgetExplain && (
              <div className="p-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-[11px] text-gray-600 dark:text-gray-300 space-y-1">
                <p>
                  <strong>Meta de Gastos:</strong> O valor ideal que você planeja ou deseja gastar.
                </p>
                <p>
                  <strong>Limite Máximo:</strong> O teto rígido que você não quer ultrapassar de jeito nenhum.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Meta Desejada (R$)
                </label>
                <CurrencyInput
                  value={targetGoal}
                  onValueChange={(_, raw) => setTargetGoal(raw)}
                  placeholder="0,00"
                  keypadTitle="Meta Desejada"
                  keypadSubtitle="Valor ideal que planeja gastar"
                  presetMode="budget"
                  allowEmpty={true}
                  className="w-full text-xs sm:text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Limite Máximo (R$)
                </label>
                <CurrencyInput
                  value={maxLimit}
                  onValueChange={(_, raw) => setMaxLimit(raw)}
                  placeholder="0,00"
                  keypadTitle="Limite Máximo"
                  keypadSubtitle="Teto rígido para não ultrapassar"
                  presetMode="budget"
                  allowEmpty={true}
                  className="w-full text-xs sm:text-sm font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Observações da Compra
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Ex: Comprar apenas marcas em oferta, verificar validade do iogurte..."
              className="w-full px-3.5 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#16A36A]/20 hover:brightness-105 active:scale-95 transition"
            >
              {isEditing ? 'Salvar Alterações' : 'Criar Lista & Ir ao Supermercado 🛒'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
