import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, Delete, DollarSign } from 'lucide-react';

export interface ValueKeypadModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  initialValue?: number | string;
  onConfirm: (numericValue: number | undefined, formattedText: string) => void;
  presetMode?: 'price' | 'budget';
  allowEmpty?: boolean;
}

function formatBRL(val: number): string {
  return val.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function parseToCents(initialValue?: number | string): string {
  if (initialValue === undefined || initialValue === null || initialValue === '') return '';
  if (typeof initialValue === 'number') {
    const cents = Math.round(initialValue * 100);
    return cents > 0 ? cents.toString() : '';
  }
  const cleanDigits = initialValue.replace(/\D/g, '');
  if (!cleanDigits) return '';
  const cents = parseInt(cleanDigits, 10);
  return cents > 0 ? cents.toString() : '';
}

export const ValueKeypadModal: React.FC<ValueKeypadModalProps> = ({
  isOpen,
  onClose,
  title = 'Informar Valor',
  subtitle,
  initialValue,
  onConfirm,
  presetMode = 'price',
  allowEmpty = true,
}) => {
  const [digits, setDigits] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setDigits(parseToCents(initialValue));
    }
  }, [isOpen, initialValue]);

  const numericValue = digits ? parseInt(digits, 10) / 100 : 0;
  const formattedDisplay = formatBRL(numericValue);

  const handlePressDigit = useCallback((d: string) => {
    setDigits(prev => {
      if (!prev && d === '0') return '';
      if (prev.length >= 9) return prev;
      return prev + d;
    });
  }, []);

  const handlePressDoubleZero = useCallback(() => {
    setDigits(prev => {
      if (!prev) return '';
      if (prev.length >= 8) return prev;
      return prev + '00';
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setDigits(prev => (prev.length > 0 ? prev.slice(0, -1) : ''));
  }, []);

  const handleClear = useCallback(() => {
    setDigits('');
  }, []);

  const handleAddFraction = (centsToAdd: number) => {
    const currentCents = digits ? parseInt(digits, 10) : 0;
    const nextCents = Math.max(0, currentCents + centsToAdd);
    setDigits(nextCents > 0 ? nextCents.toString() : '');
  };

  const handleConfirm = useCallback(() => {
    if (numericValue <= 0) {
      if (!allowEmpty) return;
      onConfirm(undefined, '');
      onClose();
      return;
    }
    onConfirm(numericValue, formatBRL(numericValue));
    onClose();
  }, [numericValue, allowEmpty, onConfirm, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        e.stopPropagation();
        handlePressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleConfirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, handlePressDigit, handleBackspace, handleConfirm, onClose]);

  if (!isOpen) return null;

  const quickButtons =
    presetMode === 'budget'
      ? [
          { label: '+R$ 50', cents: 5000 },
          { label: '+R$ 100', cents: 10000 },
          { label: '+R$ 200', cents: 20000 },
          { label: '+R$ 500', cents: 50000 },
        ]
      : [
          { label: '+0,50', cents: 50 },
          { label: '+1,00', cents: 100 },
          { label: '+2,00', cents: 200 },
          { label: '+5,00', cents: 500 },
        ];

  const modalContent = (
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={e => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full sm:max-w-sm bg-white dark:bg-[#1D2521] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden flex flex-col max-h-[94vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 pt-3.5 pb-2.5 border-b border-gray-100 dark:border-gray-800/80 bg-gray-50/60 dark:bg-gray-900/40">
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div className="w-9 h-9 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider font-extrabold text-[#16A36A] dark:text-[#21B77A] block">
                Teclado do Sistema
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white truncate leading-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-gray-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition shrink-0"
            aria-label="Fechar teclado"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Money Display */}
        <div className="p-4 bg-gradient-to-b from-gray-50/40 to-white dark:from-gray-900/40 dark:to-[#1D2521] border-b border-gray-100 dark:border-gray-800/80 text-center">
          <div className="inline-flex items-baseline justify-center gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-gray-400 dark:text-gray-500">
              R$
            </span>
            <span
              className={`text-4xl sm:text-5xl font-mono font-black tracking-tight ${
                numericValue > 0
                  ? 'text-[#16A36A] dark:text-[#21B77A]'
                  : 'text-gray-300 dark:text-gray-600'
              }`}
            >
              {formattedDisplay}
            </span>
          </div>
        </div>

        {/* Quick Increment Pills */}
        <div className="px-4 pt-3 pb-1 flex items-center justify-center gap-1.5 overflow-x-auto scrollbar-none">
          {quickButtons.map(btn => (
            <button
              key={btn.label}
              type="button"
              onClick={() => handleAddFraction(btn.cents)}
              className="px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A]/10 text-gray-700 dark:text-gray-300 hover:text-[#16A36A] text-xs font-bold transition active:scale-95 shrink-0"
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="px-2.5 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-[#E05252] hover:bg-red-100 text-xs font-bold transition active:scale-95 shrink-0"
          >
            Limpar
          </button>
        </div>

        {/* Touch Keypad Grid */}
        <div className="p-3.5 sm:p-4 grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              type="button"
              onClick={() => handlePressDigit(num)}
              className="h-12 sm:h-13 rounded-2xl bg-gray-100/90 dark:bg-gray-800/80 hover:bg-gray-200 dark:hover:bg-gray-700 text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-white shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            onClick={handlePressDoubleZero}
            className="h-12 sm:h-13 rounded-2xl bg-gray-100/90 dark:bg-gray-800/80 hover:bg-gray-200 dark:hover:bg-gray-700 text-lg sm:text-xl font-bold font-mono text-gray-700 dark:text-gray-300 shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
            title="Adicionar dois zeros"
          >
            00
          </button>

          <button
            type="button"
            onClick={() => handlePressDigit('0')}
            className="h-12 sm:h-13 rounded-2xl bg-gray-100/90 dark:bg-gray-800/80 hover:bg-gray-200 dark:hover:bg-gray-700 text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-white shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            className="h-12 sm:h-13 rounded-2xl bg-gray-200/80 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
            title="Apagar dígito"
          >
            <Delete className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* Confirm Action Button */}
        <div className="p-3.5 sm:p-4 pt-1 border-t border-gray-100 dark:border-gray-800/80 bg-gray-50/50 dark:bg-gray-900/30">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={numericValue <= 0 && !allowEmpty}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-98 disabled:opacity-40 disabled:pointer-events-none text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-[#16A36A]/25 transition flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
            <span>
              {numericValue > 0
                ? `Confirmar R$ ${formattedDisplay}`
                : allowEmpty
                ? 'Confirmar sem valor'
                : 'Digite o valor'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
