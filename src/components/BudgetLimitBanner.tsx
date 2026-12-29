import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, AlertOctagon, TrendingUp, DollarSign, Edit3 } from 'lucide-react';
import { soundService } from '../services/audio';
import { ValueKeypadModal } from './ValueKeypadModal';

interface BudgetLimitBannerProps {
  currentTotal: number;
  budgetLimit: number;
  onUpdateLimit?: (newLimit: number) => void;
  label?: string; // e.g. "Total no Carrinho" or "Total Estimado"
  compact?: boolean;
}

export const BudgetLimitBanner: React.FC<BudgetLimitBannerProps> = ({
  currentTotal,
  budgetLimit,
  onUpdateLimit,
  label = 'Total no Carrinho',
  compact = false,
}) => {
  const [isKeypadOpen, setIsKeypadOpen] = useState(false);
  const lastStateRef = useRef<'safe' | 'warning' | 'exceeded'>('safe');

  const percent = budgetLimit > 0 ? (currentTotal / budgetLimit) * 100 : 0;
  const remaining = budgetLimit - currentTotal;
  const exceededBy = Math.max(0, currentTotal - budgetLimit);

  const isExceeded = budgetLimit > 0 && currentTotal > budgetLimit;
  const isNearLimit = budgetLimit > 0 && !isExceeded && percent >= 80;

  // Sound and haptic reaction when transitioning state
  useEffect(() => {
    if (budgetLimit <= 0) {
      lastStateRef.current = 'safe';
      return;
    }

    if (isExceeded && lastStateRef.current !== 'exceeded') {
      soundService.playAlertExceededSound();
      lastStateRef.current = 'exceeded';
    } else if (isNearLimit && lastStateRef.current === 'safe') {
      soundService.playWarningSound();
      lastStateRef.current = 'warning';
    } else if (!isExceeded && !isNearLimit) {
      lastStateRef.current = 'safe';
    }
  }, [isExceeded, isNearLimit, budgetLimit, currentTotal]);

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const handleConfirmLimit = (numericValue: number | undefined) => {
    if (!onUpdateLimit) return;
    onUpdateLimit(numericValue ?? 0);
    soundService.playSuccessSound();
  };

  const keypadModal = onUpdateLimit ? (
    <ValueKeypadModal
      isOpen={isKeypadOpen}
      onClose={() => setIsKeypadOpen(false)}
      title={budgetLimit > 0 ? 'Ajustar Limite de Gastos' : 'Definir Limite de Gastos'}
      subtitle={`${label}: ${formatCurrency(currentTotal)}`}
      initialValue={budgetLimit > 0 ? budgetLimit : undefined}
      onConfirm={handleConfirmLimit}
      presetMode="budget"
      allowEmpty={true}
    />
  ) : null;

  // If no budget limit defined, offer an easy 1-touch option to define it via system keypad
  if (budgetLimit <= 0) {
    if (onUpdateLimit) {
      return (
        <>
          <button
            type="button"
            onClick={() => setIsKeypadOpen(true)}
            className="w-full py-2 px-3 rounded-2xl bg-white/80 dark:bg-[#1D2521]/80 hover:bg-white dark:hover:bg-[#1D2521] border border-dashed border-gray-300 dark:border-gray-700 hover:border-[#16A36A] text-gray-600 dark:text-gray-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition active:scale-98 group"
          >
            <DollarSign className="w-3.5 h-3.5 text-[#16A36A] group-hover:scale-110 transition" />
            <span>Quer definir um teto/limite de gastos para esta compra? <strong>Toque aqui</strong></span>
          </button>
          {keypadModal}
        </>
      );
    }

    return null;
  }

  // 1. CRITICAL STATE: EXCEEDED LIMIT
  if (isExceeded) {
    return (
      <>
        <div className="relative overflow-hidden rounded-2xl p-3.5 sm:p-4 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white shadow-lg shadow-red-500/25 ring-2 ring-red-500/60 animate-in fade-in slide-in-from-top-2 duration-300">
          {/* Animated Background Warning Glow */}
          <div className="absolute -top-12 -right-12 w-32 h-32 bg-white/20 rounded-full blur-xl pointer-events-none animate-pulse" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              {/* Pulsing Siren Icon with Ping Animation */}
              <div className="relative shrink-0">
                <span className="absolute -inset-1 rounded-2xl bg-white/40 animate-ping opacity-75" />
                <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white text-red-600 flex items-center justify-center shadow-md">
                  <AlertOctagon className="w-6 h-6 stroke-[2.5] animate-bounce" />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-white/25 text-[10px] font-black tracking-wider uppercase backdrop-blur-xs">
                    🚨 Limite Ultrapassado!
                  </span>
                  <span className="text-[11px] font-extrabold text-red-100">
                    {Math.round(percent)}% do limite
                  </span>
                </div>

                <h4 className="text-base sm:text-lg font-black tracking-tight leading-tight mt-0.5">
                  Passou {formatCurrency(exceededBy)} do limite!
                </h4>

                <p className="text-xs text-red-100 mt-0.5">
                  {label}: <strong>{formatCurrency(currentTotal)}</strong> • Limite definido: <strong>{formatCurrency(budgetLimit)}</strong>
                </p>
              </div>
            </div>

            {/* Quick Edit Budget Button via System Keypad */}
            {onUpdateLimit && (
              <button
                type="button"
                onClick={() => setIsKeypadOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold backdrop-blur-xs border border-white/30 transition active:scale-95 shrink-0 flex items-center gap-1 self-end sm:self-center"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Ajustar Limite</span>
              </button>
            )}
          </div>

          {/* Dynamic Progress Bar with Overflow Indicator */}
          <div className="mt-3 relative">
            <div className="w-full h-2.5 bg-black/30 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-white rounded-full transition-all duration-500 shadow-sm"
                style={{ width: '100%' }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-extrabold text-red-100 mt-1">
              <span>R$ 0,00</span>
              <span className="bg-white/20 px-1.5 py-0.2 rounded-md">Limite: {formatCurrency(budgetLimit)}</span>
              <span className="text-yellow-200">Atual: {formatCurrency(currentTotal)} (+{formatCurrency(exceededBy)})</span>
            </div>
          </div>
        </div>
        {keypadModal}
      </>
    );
  }

  // 2. WARNING STATE: NEAR LIMIT (80% TO 99%)
  if (isNearLimit) {
    return (
      <>
        <div className="relative overflow-hidden rounded-2xl p-3.5 sm:p-4 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/50 animate-in fade-in slide-in-from-top-2 duration-300">
          {/* Subtle Animated Pulsing Glow */}
          <div className="absolute -top-10 -right-10 w-28 h-28 bg-white/20 rounded-full blur-lg pointer-events-none animate-pulse" />

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              {/* Attention Animated Icon */}
              <div className="relative shrink-0">
                <span className="absolute -inset-1 rounded-2xl bg-white/30 animate-pulse" />
                <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white text-amber-600 flex items-center justify-center shadow-md">
                  <AlertTriangle className="w-6 h-6 stroke-[2.5]" />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-white/25 text-[10px] font-black tracking-wider uppercase backdrop-blur-xs">
                    ⚠️ Atenção: Perto do Limite!
                  </span>
                  <span className="text-[11px] font-extrabold text-amber-100">
                    {Math.round(percent)}% atingido
                  </span>
                </div>

                <h4 className="text-base sm:text-lg font-black tracking-tight leading-tight mt-0.5">
                  Restam apenas {formatCurrency(remaining)} para gastar!
                </h4>

                <p className="text-xs text-amber-100 mt-0.5">
                  {label}: <strong>{formatCurrency(currentTotal)}</strong> • Limite total: <strong>{formatCurrency(budgetLimit)}</strong>
                </p>
              </div>
            </div>

            {/* Quick Edit Budget Button via System Keypad */}
            {onUpdateLimit && (
              <button
                type="button"
                onClick={() => setIsKeypadOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold backdrop-blur-xs border border-white/30 transition active:scale-95 shrink-0 flex items-center gap-1 self-end sm:self-center"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Ajustar Limite</span>
              </button>
            )}
          </div>

          {/* Dynamic Progress Bar */}
          <div className="mt-3 relative">
            <div className="w-full h-2.5 bg-black/25 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-white rounded-full transition-all duration-500 shadow-xs"
                style={{ width: `${Math.min(percent, 100)}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] font-extrabold text-amber-100 mt-1">
              <span>R$ 0,00</span>
              <span className="bg-white/20 px-1.5 py-0.2 rounded-md">{Math.round(percent)}% utilizado</span>
              <span>Restam {formatCurrency(remaining)}</span>
            </div>
          </div>
        </div>
        {keypadModal}
      </>
    );
  }

  // 3. SAFE STATE (<80%): Compact, reassuring pill or card
  if (compact) {
    return (
      <>
        <div
          onClick={() => onUpdateLimit && setIsKeypadOpen(true)}
          className={`px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-[#16A36A]/20 flex items-center justify-between text-xs ${
            onUpdateLimit ? 'cursor-pointer hover:border-[#16A36A]' : ''
          }`}
        >
          <span className="font-semibold text-gray-600 dark:text-gray-300">
            Limite: <strong>{formatCurrency(budgetLimit)}</strong> ({Math.round(percent)}%)
          </span>
          <span className="font-bold text-[#16A36A]">
            Resta {formatCurrency(remaining)}
          </span>
        </div>
        {keypadModal}
      </>
    );
  }

  return (
    <>
      <div className="p-3 bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xs">
        <div className="flex items-center justify-between text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 gap-2">
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <TrendingUp className="w-3.5 h-3.5 text-[#16A36A] shrink-0" />
            Limite estipulado:{' '}
            <strong className="text-gray-900 dark:text-white">{formatCurrency(budgetLimit)}</strong>
            {onUpdateLimit && (
              <button
                type="button"
                onClick={() => setIsKeypadOpen(true)}
                className="ml-1 text-[11px] font-bold text-[#16A36A] hover:underline inline-flex items-center gap-0.5"
                title="Alterar limite pelo teclado do sistema"
              >
                <Edit3 className="w-3 h-3" />
                <span>Alterar</span>
              </button>
            )}
          </span>
          <span className="font-bold text-[#16A36A] shrink-0">
            Saldo restante: {formatCurrency(remaining)}
          </span>
        </div>
        <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#16A36A] rounded-full transition-all duration-500"
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        </div>
      </div>
      {keypadModal}
    </>
  );
};
