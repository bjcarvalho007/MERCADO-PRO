import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ListItem } from '../types';
import { getCategoryById } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import { formatCurrencyValue } from './CurrencyInput';
import { 
  X, 
  Check, 
  Delete, 
  ShoppingCart, 
  Minus, 
  Plus, 
  Layers,
  RotateCcw
} from 'lucide-react';

interface PriceKeypadModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: ListItem | null;
  onConfirm: (itemId: string, unitPrice: number | undefined, quantity: number) => void;
  budgetLimit?: number;
  currentCartTotal?: number;
}

export const PriceKeypadModal: React.FC<PriceKeypadModalProps> = ({
  isOpen,
  onClose,
  item,
  onConfirm,
  budgetLimit,
  currentCartTotal = 0,
}) => {
  const [digits, setDigits] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (item && isOpen) {
      setQuantity(item.quantity > 0 ? item.quantity : 1);
      if (item.unitPrice !== undefined && item.unitPrice > 0) {
        // Convert existing price to integer cents digits, e.g. 12.90 -> "1290"
        const cents = Math.round(item.unitPrice * 100);
        setDigits(cents > 0 ? cents.toString() : '');
      } else {
        setDigits('');
      }
    }
  }, [item, isOpen]);

  // Handle keyboard events on desktop
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handlePressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleStepQuantity(1);
      } else if (e.key === '-') {
        e.preventDefault();
        handleStepQuantity(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, digits, quantity, item]);

  // Lock background scroll while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !item || typeof document === 'undefined') return null;

  const hadPreviousPrice = Boolean(item.unitPrice && item.unitPrice > 0);

  const category = getCategoryById(item.category);

  // Compute live numeric price from digits
  const numericPrice = digits ? parseInt(digits, 10) / 100 : 0;
  const formattedDisplay = formatCurrencyValue(numericPrice) || '0,00';
  const subtotal = numericPrice * quantity;

  const isDecimalUnit = item.unit === 'kg' || item.unit === 'l';
  const step = isDecimalUnit ? 0.5 : 1;
  const minQty = item.unit === 'kg' ? 0.1 : 1;

  const handleStepQuantity = (delta: number) => {
    setQuantity(prev => {
      const next = prev + delta * step;
      return Math.max(minQty, Math.round(next * 10) / 10);
    });
  };

  const handlePressDigit = (d: string) => {
    if (!digits && d === '0') return;
    if (digits.length >= 8) return; // Prevent unreasonable numbers
    setDigits(prev => prev + d);
  };

  const handlePressDoubleZero = () => {
    if (!digits) return;
    if (digits.length >= 7) return;
    setDigits(prev => prev + '00');
  };

  const handleBackspace = () => {
    setDigits(prev => (prev.length > 0 ? prev.slice(0, -1) : ''));
  };

  const handleClear = () => {
    setDigits('');
  };

  const handleAddFraction = (centsToAdd: number) => {
    const currentCents = digits ? parseInt(digits, 10) : 0;
    const nextCents = Math.max(0, currentCents + centsToAdd);
    setDigits(nextCents > 0 ? nextCents.toString() : '');
  };

  const handleConfirm = () => {
    onConfirm(item.id, numericPrice > 0 ? numericPrice : undefined, quantity);
    onClose();
  };

  const quickQuantities = isDecimalUnit
    ? [0.5, 1, 1.5, 2, 3, 5]
    : [1, 2, 3, 4, 5, 6, 10];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[130] w-screen h-dvh flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-[#1D2521] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden flex flex-col max-h-[94dvh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header with Item Name, Category and Close */}
        <div className="flex items-center justify-between px-4 sm:px-5 pt-3.5 pb-2.5 border-b border-gray-100 dark:border-gray-800/80 bg-gray-50/60 dark:bg-gray-900/40">
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center text-sm shrink-0 shadow-xs"
              style={{ backgroundColor: `${category.color}20`, color: category.color }}
            >
              <CategoryIcon name={category.iconName} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase tracking-wider font-extrabold text-[#16A36A] dark:text-[#21B77A] block">
                Preço no Supermercado
              </span>
              <h3 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white truncate leading-tight">
                {item.name}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* QUANTITY ADJUSTER SECTION (Requested by user) */}
        <div className="px-4 py-2.5 bg-emerald-50/60 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900/40">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#16A36A]" />
              Quantidade do Item:
            </span>

            {/* Stepper with Touch-Friendly Buttons */}
            <div className="flex items-center bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => handleStepQuantity(-1)}
                disabled={quantity <= minQty}
                className="w-8 h-7 sm:h-8 rounded-lg flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-90 disabled:opacity-30 transition"
                title="Diminuir quantidade"
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              
              <span className="px-2.5 text-xs sm:text-sm font-black font-mono text-gray-900 dark:text-white min-w-[55px] text-center">
                {quantity} <span className="text-[10px] font-sans font-bold text-gray-400">{item.unit}</span>
              </span>

              <button
                type="button"
                onClick={() => handleStepQuantity(1)}
                className="w-8 h-7 sm:h-8 rounded-lg flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-90 transition"
                title="Aumentar quantidade"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Quick Quantity Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            <span className="text-[10px] font-semibold text-gray-400 shrink-0">
              Rápido:
            </span>
            {quickQuantities.map(q => (
              <button
                key={q}
                type="button"
                onClick={() => setQuantity(q)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition active:scale-95 shrink-0 ${
                  quantity === q
                    ? 'bg-[#16A36A] text-white shadow-2xs'
                    : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-[#16A36A]'
                }`}
              >
                {q} {item.unit}
              </button>
            ))}
          </div>
        </div>

        {/* Live Money Display Card */}
        <div className="p-3 sm:p-4 bg-gradient-to-b from-gray-50/40 to-white dark:from-gray-900/40 dark:to-[#1D2521] border-b border-gray-100 dark:border-gray-800/80 text-center">
          <span className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5">
            Valor Unitário (por {item.unit})
          </span>

          <div className="inline-flex items-baseline justify-center gap-1">
            <span className="text-lg sm:text-2xl font-black text-gray-400 dark:text-gray-500">
              R$
            </span>
            <span
              className={`text-3xl sm:text-4xl font-mono font-black tracking-tight ${
                numericPrice > 0 ? 'text-[#16A36A] dark:text-[#21B77A]' : 'text-gray-300 dark:text-gray-600'
              }`}
            >
              {formattedDisplay}
            </span>
          </div>

          {/* Subtotal Preview with Quantity */}
          <div className="mt-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
            <ShoppingCart className="w-3.5 h-3.5 text-[#16A36A]" />
            <span>
              Subtotal ({quantity} {item.unit} x R$ {formattedDisplay}):{' '}
              <strong className="text-gray-900 dark:text-white font-mono text-sm">
                R$ {formatCurrencyValue(subtotal)}
              </strong>
            </span>
          </div>

          {/* Live Projected Budget Impact Preview */}
          {budgetLimit !== undefined && budgetLimit > 0 && numericPrice > 0 && (() => {
            const prevItemSubtotal = (item.isBought && item.unitPrice) ? item.unitPrice * item.quantity : 0;
            const baseCart = Math.max(0, currentCartTotal - prevItemSubtotal);
            const projectedTotal = baseCart + subtotal;
            const isExceeded = projectedTotal > budgetLimit;
            const isNear = !isExceeded && (projectedTotal / budgetLimit) >= 0.8;
            const delta = Math.abs(projectedTotal - budgetLimit);

            if (isExceeded) {
              return (
                <div className="mt-2 py-1 px-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-600 dark:text-red-400 text-[11px] font-bold flex items-center justify-center gap-1.5 animate-pulse">
                  <span>🚨</span>
                  <span>Passará o limite em R$ {formatCurrencyValue(delta)} (Total ficará: R$ {formatCurrencyValue(projectedTotal)})</span>
                </div>
              );
            }

            if (isNear) {
              return (
                <div className="mt-2 py-1 px-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-[11px] font-bold flex items-center justify-center gap-1.5">
                  <span>⚠️</span>
                  <span>Atingirá {Math.round((projectedTotal / budgetLimit) * 100)}% do limite (Restarão R$ {formatCurrencyValue(delta)})</span>
                </div>
              );
            }

            return (
              <div className="mt-2 py-1 px-2.5 rounded-xl bg-emerald-500/10 text-[#16A36A] text-[11px] font-semibold flex items-center justify-center gap-1">
                <span>✓</span>
                <span>Dentro do limite (Restarão R$ {formatCurrencyValue(delta)})</span>
              </div>
            );
          })()}
        </div>

        {/* Quick Fractional & Rounding Pills */}
        <div className="px-4 pt-2.5 pb-1 flex items-center justify-center gap-1.5 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => handleAddFraction(50)}
            className="px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A]/10 text-gray-700 dark:text-gray-300 hover:text-[#16A36A] text-xs font-bold transition active:scale-95 shrink-0"
          >
            +0,50
          </button>
          <button
            type="button"
            onClick={() => handleAddFraction(100)}
            className="px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A]/10 text-gray-700 dark:text-gray-300 hover:text-[#16A36A] text-xs font-bold transition active:scale-95 shrink-0"
          >
            +1,00
          </button>
          <button
            type="button"
            onClick={() => handleAddFraction(200)}
            className="px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A]/10 text-gray-700 dark:text-gray-300 hover:text-[#16A36A] text-xs font-bold transition active:scale-95 shrink-0"
          >
            +2,00
          </button>
          <button
            type="button"
            onClick={() => handleAddFraction(500)}
            className="px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A]/10 text-gray-700 dark:text-gray-300 hover:text-[#16A36A] text-xs font-bold transition active:scale-95 shrink-0"
          >
            +5,00
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-[#E05252] hover:bg-[#E05252] hover:text-white text-xs font-extrabold transition active:scale-95 shrink-0"
            title="Zerar valor para R$ 0,00"
          >
            <RotateCcw className="w-3 h-3 stroke-[2.5]" />
            <span>Limpar (0)</span>
          </button>
        </div>

        {/* Custom In-App Touch Keypad Grid (NO phone keyboard pops up!) */}
        <div className="p-3.5 sm:p-4 grid grid-cols-3 gap-1.5 sm:gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              type="button"
              onClick={() => handlePressDigit(num)}
              className="h-11 sm:h-13 rounded-2xl bg-gray-100/80 dark:bg-gray-800/80 hover:bg-gray-200 dark:hover:bg-gray-700 text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-white shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
            >
              {num}
            </button>
          ))}

          {/* Double zero button */}
          <button
            type="button"
            onClick={handlePressDoubleZero}
            className="h-11 sm:h-13 rounded-2xl bg-gray-100/80 dark:bg-gray-800/80 hover:bg-gray-200 dark:hover:bg-gray-700 text-lg sm:text-xl font-bold font-mono text-gray-700 dark:text-gray-300 shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
            title="Adicionar dois zeros"
          >
            00
          </button>

          {/* Single zero button */}
          <button
            type="button"
            onClick={() => handlePressDigit('0')}
            className="h-11 sm:h-13 rounded-2xl bg-gray-100/80 dark:bg-gray-800/80 hover:bg-gray-200 dark:hover:bg-gray-700 text-xl sm:text-2xl font-bold font-mono text-gray-900 dark:text-white shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
          >
            0
          </button>

          {/* Backspace button */}
          <button
            type="button"
            onClick={handleBackspace}
            className="h-11 sm:h-13 rounded-2xl bg-gray-200/70 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 shadow-2xs active:scale-95 transition flex items-center justify-center select-none"
            title="Apagar dígito"
          >
            <Delete className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* Action Confirmation Button */}
        <div className="p-3.5 sm:p-4 pt-1 border-t border-gray-100 dark:border-gray-800/80 bg-gray-50/50 dark:bg-gray-900/30">
          <button
            type="button"
            onClick={handleConfirm}
            className={`w-full py-3 px-4 rounded-2xl hover:brightness-105 active:scale-98 text-white text-xs sm:text-sm font-extrabold shadow-lg transition flex items-center justify-center gap-2 ${
              numericPrice > 0
                ? 'bg-gradient-to-r from-[#16A36A] to-[#21B77A] shadow-[#16A36A]/25'
                : hadPreviousPrice
                ? 'bg-gradient-to-r from-[#E05252] to-rose-500 shadow-[#E05252]/25'
                : 'bg-gray-500 dark:bg-gray-700 shadow-gray-500/20'
            }`}
          >
            {numericPrice > 0 ? (
              <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
            ) : (
              <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
            )}
            <span className="truncate">
              {numericPrice > 0
                ? `Confirmar (${quantity} ${item.unit} • Total R$ ${formatCurrencyValue(subtotal)})`
                : hadPreviousPrice
                ? 'Limpar valor e deixar R$ 0,00'
                : 'Salvar sem valor (R$ 0,00)'}
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
