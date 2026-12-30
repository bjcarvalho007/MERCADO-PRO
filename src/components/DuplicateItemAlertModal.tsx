import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { ListItem } from '../types';
import { UserAvatar } from './UserAvatar';
import { soundService } from '../services/audio';

export interface DuplicateItemPrompt {
  id: string;
  listId: string;
  listName: string;
  isShared: boolean;
  existingItem: ListItem;
  initialAddQty: number;
  addedByOther: boolean;
  otherPersonName: string;
  otherPersonAvatar: string;
  pendingNote?: string;
  pendingUnitPrice?: number;
}

interface DuplicateItemAlertModalProps {
  prompt: DuplicateItemPrompt | null;
  onConfirmAdd: (prompt: DuplicateItemPrompt, addQty: number) => void;
  onClose: () => void;
}

const formatQty = (value: number): string => {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
};

export const DuplicateItemAlertModal: React.FC<DuplicateItemAlertModalProps> = ({
  prompt,
  onConfirmAdd,
  onClose,
}) => {
  const [addQty, setAddQty] = useState<number>(1);
  const [rawInput, setRawInput] = useState<string>('1');

  useEffect(() => {
    if (!prompt) return;
    const initial = prompt.initialAddQty && prompt.initialAddQty > 0 ? prompt.initialAddQty : 1;
    setAddQty(initial);
    setRawInput(String(initial).replace('.', ','));

    // Play clear audible alert (shared partner sound when another person added the item)
    if (prompt.isShared && prompt.addedByOther) {
      soundService.playPartnerEventSound('add_item');
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([120, 60, 120]);
        }
      } catch {
        // Ignore vibration restrictions
      }
    } else {
      soundService.playWarningSound();
    }
  }, [prompt?.id]);

  useEffect(() => {
    if (!prompt) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [prompt, onClose]);

  if (typeof document === 'undefined') return null;

  const isWeightOrVolume =
    prompt?.existingItem.unit === 'kg' || prompt?.existingItem.unit === 'l';
  const step = isWeightOrVolume ? 0.5 : 1;
  const quickValues = isWeightOrVolume ? [0.5, 1, 2, 3] : [1, 2, 3, 5];

  const applyQty = (next: number) => {
    const safe = Math.max(isWeightOrVolume ? 0.1 : 1, Math.round(next * 100) / 100);
    setAddQty(safe);
    setRawInput(String(safe).replace('.', ','));
  };

  const handleInputChange = (val: string) => {
    setRawInput(val);
    const parsed = parseFloat(val.replace(',', '.'));
    if (!isNaN(parsed) && parsed > 0) {
      setAddQty(Math.round(parsed * 100) / 100);
    }
  };

  const currentQty = prompt?.existingItem.quantity || 0;
  const unit = prompt?.existingItem.unit || 'un';
  const nextTotal = Math.round((currentQty + addQty) * 100) / 100;
  const isSharedPartnerAlert = Boolean(prompt?.isShared && prompt?.addedByOther);

  return createPortal(
    <AnimatePresence>
      {prompt && (
        <motion.div
          key="dup-alert-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dup-alert-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[170] w-screen h-dvh flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto"
        >
          <motion.div
            key={prompt.id}
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden my-auto"
          >
            {/* Header banner */}
            <div
              className={`p-5 pb-4 flex items-start gap-3 ${
                isSharedPartnerAlert
                  ? 'bg-gradient-to-br from-amber-500/18 via-orange-500/10 to-transparent border-b border-amber-200/70 dark:border-amber-800/40'
                  : 'bg-amber-50/80 dark:bg-amber-950/25 border-b border-amber-100 dark:border-amber-900/40'
              }`}
            >
              {isSharedPartnerAlert ? (
                <div className="relative shrink-0">
                  <UserAvatar
                    avatar={prompt.otherPersonAvatar}
                    name={prompt.otherPersonName}
                    size="md"
                  />
                  <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-md ring-2 ring-white dark:ring-[#1D2521]">
                    <BellRing className="w-3.5 h-3.5 animate-pulse" />
                  </span>
                </div>
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                {isSharedPartnerAlert && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full mb-1">
                    <Users className="w-3 h-3" />
                    Lista Compartilhada • Alerta
                  </span>
                )}
                <h3
                  id="dup-alert-title"
                  className="font-extrabold text-base sm:text-lg text-gray-900 dark:text-white leading-tight break-words"
                >
                  {isSharedPartnerAlert
                    ? `${prompt.otherPersonName} já adicionou este item!`
                    : 'Este item já está na lista!'}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-snug break-words">
                  {isSharedPartnerAlert ? (
                    <>
                      <strong className="text-gray-900 dark:text-white">
                        {prompt.otherPersonName}
                      </strong>{' '}
                      já colocou{' '}
                      <strong className="text-gray-900 dark:text-white">
                        &ldquo;{prompt.existingItem.name}&rdquo;
                      </strong>{' '}
                      em &ldquo;{prompt.listName}&rdquo;.
                    </>
                  ) : (
                    <>
                      O item{' '}
                      <strong className="text-gray-900 dark:text-white">
                        &ldquo;{prompt.existingItem.name}&rdquo;
                      </strong>{' '}
                      já está cadastrado em &ldquo;{prompt.listName}&rdquo;.
                    </>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar aviso"
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Current status card */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-700/80">
                <div className="flex items-center gap-2 min-w-0">
                  <ShoppingCart className="w-4 h-4 text-[#16A36A] shrink-0" />
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    Na lista agora:{' '}
                    <strong className="text-sm text-gray-900 dark:text-white">
                      {formatQty(currentQty)} {unit}
                    </strong>
                  </span>
                </div>

                {prompt.existingItem.isBought && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#16A36A]/15 text-[#16A36A]">
                    <CheckCircle2 className="w-3 h-3" />
                    Já no carrinho
                  </span>
                )}
              </div>

              {/* Ask whether to add more and how many */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-gray-900 dark:text-white text-center">
                  Deseja somar mais? Quantos?
                </p>

                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => applyQty(addQty - step)}
                    aria-label="Diminuir quantidade"
                    className="w-11 h-11 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-white flex items-center justify-center active:scale-95 transition cursor-pointer"
                  >
                    <Minus className="w-5 h-5" />
                  </button>

                  <div className="relative w-28">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={rawInput}
                      onChange={e => handleInputChange(e.target.value)}
                      aria-label="Quantidade para somar"
                      className="w-full py-2.5 px-3 text-center text-lg font-black rounded-2xl bg-white dark:bg-gray-900 border-2 border-[#16A36A] text-gray-900 dark:text-white focus:outline-hidden"
                    />
                    <span className="block text-[10px] font-bold text-gray-400 text-center mt-1">
                      +{unit}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => applyQty(addQty + step)}
                    aria-label="Aumentar quantidade"
                    className="w-11 h-11 rounded-2xl bg-[#16A36A]/15 hover:bg-[#16A36A]/25 text-[#16A36A] flex items-center justify-center active:scale-95 transition cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                {/* Quick quantity chips */}
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {quickValues.map(v => {
                    const isSelected = Math.abs(addQty - v) < 0.001;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => applyQty(v)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer ${
                          isSelected
                            ? 'bg-[#16A36A] text-white shadow-xs'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}
                      >
                        +{formatQty(v)} {unit}
                      </button>
                    );
                  })}
                </div>

                {/* Live Sum Preview */}
                <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-[#16A36A]/25 text-center text-xs font-semibold text-gray-700 dark:text-gray-200">
                  Novo total:{' '}
                  <span className="text-gray-500 dark:text-gray-400">
                    {formatQty(currentQty)} + {formatQty(addQty)} =
                  </span>{' '}
                  <strong className="text-[#16A36A] font-extrabold text-sm">
                    {formatQty(nextTotal)} {unit}
                  </strong>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-bold active:scale-95 transition cursor-pointer"
                >
                  Não somar
                </button>
                <button
                  type="button"
                  onClick={() => onConfirmAdd(prompt, addQty)}
                  disabled={!(addQty > 0)}
                  className="flex-1 py-3 px-4 rounded-2xl bg-[#16A36A] hover:bg-[#128958] disabled:opacity-45 text-white text-sm font-extrabold shadow-md shadow-[#16A36A]/25 flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>
                    Somar +{formatQty(addQty)} {unit}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
