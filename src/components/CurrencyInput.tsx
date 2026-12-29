import React, { useState, useEffect } from 'react';
import { Calculator } from 'lucide-react';
import { ValueKeypadModal } from './ValueKeypadModal';

/**
 * Formats a raw number or string as Brazilian Real currency (e.g., "10,00", "0,05", "1.000,00")
 */
export function formatCurrencyValue(val?: number): string {
  if (val === undefined || isNaN(val)) return '';
  return val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Parses user typed input into a clean numeric float.
 * Handles:
 *  - "10.00" -> 10.00
 *  - "10,00" -> 10.00
 *  - "0.05" / "0,05" -> 0.05
 *  - "1.000" / "1000" -> 1000
 *  - "1.000,50" -> 1000.50
 *  - "250" -> 250
 */
export function parseCurrencyInput(input: string): number | undefined {
  if (!input || !input.trim()) return undefined;
  
  let clean = input.trim().replace(/[R$\s]/g, '');
  
  if (!clean) return undefined;

  // If contains comma, standard Brazilian format: thousand dots, decimal comma
  if (clean.includes(',')) {
    // remove dots as thousand separators
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else if (clean.includes('.')) {
    // If only dots:
    // e.g., "1.000" -> 1000 (if 3 digits after dot and no other dot) OR "10.50" (if 2 digits after dot)
    const parts = clean.split('.');
    if (parts.length === 2 && parts[1].length === 3 && parseInt(parts[0], 10) >= 1) {
      // e.g. "1.000" -> thousand
      clean = clean.replace(/\./g, '');
    } else if (parts.length > 2) {
      // e.g. 1.000.000
      clean = clean.replace(/\./g, '');
    }
    // otherwise treat single dot with 1 or 2 digits as decimal point (e.g. 10.00, 0.05)
  }

  const parsed = parseFloat(clean);
  return !isNaN(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : undefined;
}

/**
 * Formats user typing into live Brazilian Real currency (cents-based progressive mask).
 * Typing 5 -> 0,05
 * Typing 50 -> 0,50
 * Typing 250 -> 2,50
 * Typing 1000 -> 10,00
 * Typing 25000 -> 250,00
 */
export function formatLiveCurrency(input: string): { formatted: string; numericValue: number | undefined } {
  if (!input || !input.trim()) return { formatted: '', numericValue: undefined };

  // Strip non-digits
  const cleanDigits = input.replace(/\D/g, '');
  if (!cleanDigits) {
    return { formatted: '', numericValue: undefined };
  }

  const cents = parseInt(cleanDigits, 10);
  if (cents === 0) {
    return { formatted: '0,00', numericValue: 0 };
  }

  const value = cents / 100;
  const formatted = value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return { formatted, numericValue: value };
}

interface CurrencyInputProps {
  value?: number | string;
  onValueChange: (val: number | undefined, rawText: string) => void;
  prefix?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  keypadTitle?: string;
  keypadSubtitle?: string;
  presetMode?: 'price' | 'budget';
  allowEmpty?: boolean;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onValueChange,
  prefix = 'R$',
  placeholder = '0,00',
  className = '',
  disabled = false,
  keypadTitle = 'Informar Valor',
  keypadSubtitle,
  presetMode = 'price',
  allowEmpty = true,
}) => {
  const [isKeypadOpen, setIsKeypadOpen] = useState(false);
  const [displayValue, setDisplayValue] = useState<string>(() => {
    if (typeof value === 'number') {
      return formatCurrencyValue(value);
    }
    return value || '';
  });

  useEffect(() => {
    if (typeof value === 'number') {
      setDisplayValue(formatCurrencyValue(value));
    } else if (typeof value === 'string') {
      setDisplayValue(value);
    } else {
      setDisplayValue('');
    }
  }, [value]);

  const handleConfirmKeypad = (numericVal: number | undefined, formatted: string) => {
    setDisplayValue(formatted);
    onValueChange(numericVal, formatted);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setIsKeypadOpen(true);
        }}
        className={`relative flex items-center justify-between w-full text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          prefix ? 'pl-9 pr-8' : 'px-3 pr-8'
        } py-2 font-mono text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-[#16A36A] active:scale-[0.99] rounded-xl focus:outline-hidden focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20 transition ${className}`}
      >
        {prefix && (
          <span className="absolute left-3 text-xs font-bold text-gray-400 select-none pointer-events-none">
            {prefix}
          </span>
        )}

        <span
          className={`truncate font-bold ${
            displayValue
              ? 'text-gray-900 dark:text-white'
              : 'text-gray-400 dark:text-gray-500 font-normal'
          }`}
        >
          {displayValue || placeholder}
        </span>

        <Calculator className="absolute right-2.5 w-3.5 h-3.5 text-[#16A36A]/80 shrink-0 pointer-events-none" />
      </button>

      <ValueKeypadModal
        isOpen={isKeypadOpen}
        onClose={() => setIsKeypadOpen(false)}
        title={keypadTitle}
        subtitle={keypadSubtitle}
        initialValue={displayValue}
        onConfirm={handleConfirmKeypad}
        presetMode={presetMode}
        allowEmpty={allowEmpty}
      />
    </>
  );
};
