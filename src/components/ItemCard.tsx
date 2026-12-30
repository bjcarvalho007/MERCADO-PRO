import React, { useState } from 'react';
import { ListItem } from '../types';
import { formatQuantityWithUnit } from '../data/units';
import { getCategoryById } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import { Check, Plus, Minus, Trash2, Edit3, MessageSquare } from 'lucide-react';
import { soundService } from '../services/audio';
import { ValueKeypadModal } from './ValueKeypadModal';

interface ItemCardProps {
  item: ListItem;
  onToggleBought: (itemId: string) => void;
  onUpdateQuantity: (itemId: string, newQty: number) => void;
  onUpdatePrice: (itemId: string, newPrice: number | undefined) => void;
  onDeleteItem: (itemId: string) => void;
  onEditItem?: (item: ListItem) => void;
  onOpenPriceKeypad?: (item: ListItem) => void;
  supermarketMode?: boolean;
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  onToggleBought,
  onUpdateQuantity,
  onUpdatePrice,
  onDeleteItem,
  onEditItem,
  onOpenPriceKeypad,
  supermarketMode = false,
}) => {
  const [isFallbackKeypadOpen, setIsFallbackKeypadOpen] = useState(false);

  const category = getCategoryById(item.category);
  const subtotal = item.unitPrice ? item.unitPrice * item.quantity : 0;

  const handleToggle = () => {
    if (!item.isBought) {
      soundService.playCheckSound();
    }
    onToggleBought(item.id);
  };

  const handleStepQuantity = (delta: number) => {
    // If unit is kg or l or dz, allow 0.5 step, otherwise 1 step
    const step = (item.unit === 'kg' || item.unit === 'l' || item.unit === 'dz') ? 0.5 : 1;
    const newQty = Math.max(step, Math.round((item.quantity + delta * step) * 10) / 10);
    onUpdateQuantity(item.id, newQty);
  };

  const handleOpenPriceEditor = () => {
    if (onOpenPriceKeypad) {
      onOpenPriceKeypad(item);
    } else {
      setIsFallbackKeypadOpen(true);
    }
  };

  const handleFallbackConfirmPrice = (numericValue: number | undefined) => {
    if (numericValue !== undefined && numericValue > 0) {
      onUpdatePrice(item.id, numericValue);
      soundService.playSuccessSound();
    } else {
      onUpdatePrice(item.id, undefined);
    }
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div
      className={`group relative transition-all duration-200 rounded-2xl border ${
        item.isBought
          ? 'bg-gray-50/80 dark:bg-[#1D2521]/40 border-gray-100 dark:border-gray-800/40 opacity-75'
          : 'bg-white dark:bg-[#1D2521] border-gray-100 dark:border-gray-800 shadow-xs hover:border-[#16A36A]/30'
      } ${supermarketMode ? 'p-3.5 sm:p-4' : 'p-3 sm:p-3.5'}`}
    >
      {/* Mobile-first flex layout */}
      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3">
        {/* Big Touch-Friendly Checkbox Button */}
        <button
          onClick={handleToggle}
          aria-label={item.isBought ? 'Desmarcar do carrinho' : 'Marcar no carrinho'}
          className={`shrink-0 transition-all rounded-xl flex items-center justify-center ${
            supermarketMode ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-10 h-10'
          } ${
            item.isBought
              ? 'bg-[#16A36A] text-white shadow-xs shadow-[#16A36A]/30'
              : 'border-2 border-gray-300 dark:border-gray-700 hover:border-[#16A36A] hover:bg-[#16A36A]/5 text-transparent active:scale-90'
          }`}
        >
          <Check className={`${supermarketMode ? 'w-6 h-6' : 'w-5 h-5'} stroke-[3] ${item.isBought ? 'opacity-100' : 'opacity-0'}`} />
        </button>

        {/* Product Details (Expands to fill) */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5">
            <h4
              className={`font-semibold text-sm sm:text-base leading-snug break-words min-w-0 flex-1 ${
                item.isBought
                  ? 'line-through text-gray-400 dark:text-gray-500'
                  : 'text-gray-900 dark:text-white'
              }`}
            >
              {item.name}
            </h4>

            {/* Mobile subtotal display */}
            <div className="sm:hidden text-right shrink-0">
              {item.unitPrice ? (
                <span className="font-extrabold text-xs text-gray-900 dark:text-white">
                  {formatCurrency(subtotal)}
                </span>
              ) : null}
            </div>
          </div>

          {/* Category & Note Tags */}
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            <span
              className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: `${category.color}15`,
                color: category.color,
              }}
            >
              <CategoryIcon name={category.iconName} className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              <span>{category.name}</span>
            </span>

            {item.note && (
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800/80 px-1.5 py-0.5 rounded-md max-w-[120px] truncate">
                <MessageSquare className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{item.note}</span>
              </span>
            )}

            {/* Price per unit note on mobile */}
            {item.unitPrice !== undefined && (
              <button
                type="button"
                onClick={handleOpenPriceEditor}
                className="text-[10px] text-[#16A36A] dark:text-[#21B77A] font-semibold bg-[#16A36A]/10 px-1.5 py-0.5 rounded-md sm:hidden flex items-center gap-1"
                title="Toque para alterar o preço"
              >
                <span>{formatCurrency(item.unitPrice)}/{item.unit}</span>
                <span className="text-[9px]">✎</span>
              </button>
            )}
          </div>

          {/* Mobile Bottom Row for Quantity Stepper and Actions */}
          <div className="flex flex-wrap sm:hidden items-center justify-between gap-2 mt-2 pt-2 border-t border-gray-100 dark:border-gray-800/60">
            {/* Stepper for Quantity on Mobile */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800/70 rounded-xl p-0.5 shrink-0">
              <button
                onClick={() => handleStepQuantity(-1)}
                disabled={item.quantity <= (item.unit === 'kg' ? 0.2 : 1)}
                className="w-7 h-7 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 rounded-lg active:scale-95 disabled:opacity-30 transition"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <span className="px-2 text-xs font-bold text-gray-800 dark:text-gray-100 min-w-[46px] text-center">
                {formatQuantityWithUnit(item.quantity, item.unit)}
              </span>

              <button
                onClick={() => handleStepQuantity(1)}
                className="w-7 h-7 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 rounded-lg active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mobile Actions (Price Button & Trash) */}
            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={handleOpenPriceEditor}
                className="flex items-center gap-1 text-xs font-bold text-[#16A36A] dark:text-[#21B77A] bg-[#16A36A]/10 hover:bg-[#16A36A]/20 active:scale-95 px-2.5 py-1.5 rounded-lg border border-[#16A36A]/20 transition"
              >
                <span>✎</span>
                <span>{item.unitPrice ? 'Alterar preço' : '+ Inserir preço'}</span>
              </button>

              {!supermarketMode && onEditItem && (
                <button
                  type="button"
                  onClick={() => onEditItem(item)}
                  className="p-1.5 text-gray-500 hover:text-[#16A36A] rounded-lg hover:bg-[#16A36A]/10 transition cursor-pointer"
                  title="Editar nome ou categoria"
                  aria-label="Editar item"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                className="p-1.5 text-gray-400 hover:text-[#E05252] active:text-[#E05252] rounded-lg hover:bg-[#E05252]/10 active:bg-[#E05252]/15 transition"
                title="Apagar item"
                aria-label="Apagar item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Controls (hidden on mobile, visible on sm and up) */}
        <div className="hidden sm:flex flex-wrap items-center justify-end gap-2.5 shrink-0 max-w-full">
          {/* Stepper for Quantity */}
          <div className="flex items-center bg-gray-100 dark:bg-gray-800/70 rounded-xl p-0.5 shrink-0">
            <button
              onClick={() => handleStepQuantity(-1)}
              disabled={item.quantity <= (item.unit === 'kg' ? 0.2 : 1)}
              className="w-7 h-7 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 rounded-lg active:scale-95 disabled:opacity-30 transition"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <span className="px-2 text-xs font-bold text-gray-800 dark:text-gray-100 min-w-[3.25rem] text-center">
              {formatQuantityWithUnit(item.quantity, item.unit)}
            </span>

            <button
              onClick={() => handleStepQuantity(1)}
              className="w-7 h-7 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 rounded-lg active:scale-95 transition"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Price & Subtotal Container */}
          <div className="text-right shrink-0">
            <button
              type="button"
              onClick={handleOpenPriceEditor}
              title="Clique para editar o preço unitário"
              className="group/price text-right block ml-auto focus:outline-hidden hover:bg-gray-50 dark:hover:bg-gray-800/60 p-1 rounded-lg transition"
            >
              {item.unitPrice ? (
                <div>
                  <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white block group-hover/price:text-[#16A36A]">
                    {formatCurrency(subtotal)}
                  </span>
                  <span className="text-[10px] text-gray-400 dark:text-gray-500 block">
                    {formatCurrency(item.unitPrice)}/{item.unit} ✎
                  </span>
                </div>
              ) : (
                <span className="text-xs font-bold text-[#16A36A] hover:underline bg-[#16A36A]/10 px-2 py-1 rounded-md inline-block">
                  + Inserir Preço
                </span>
              )}
            </button>
          </div>

          {/* Quick Actions (Delete / Edit) */}
          <div className="flex items-center gap-1 shrink-0">
            {!supermarketMode && onEditItem && (
              <button
                type="button"
                onClick={() => onEditItem(item)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                title="Editar detalhes"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onDeleteItem(item.id)}
              className="p-1.5 text-gray-400 hover:text-[#E05252] rounded-lg hover:bg-[#E05252]/10 transition"
              title="Apagar item"
              aria-label="Apagar item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {!onOpenPriceKeypad && (
        <ValueKeypadModal
          isOpen={isFallbackKeypadOpen}
          onClose={() => setIsFallbackKeypadOpen(false)}
          title={item.name}
          subtitle={`Preço por ${item.unit}`}
          initialValue={item.unitPrice}
          onConfirm={handleFallbackConfirmPrice}
          presetMode="price"
          allowEmpty={true}
        />
      )}
    </div>
  );
};
