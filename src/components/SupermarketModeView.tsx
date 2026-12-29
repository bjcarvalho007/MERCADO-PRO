import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ShoppingList, ListItem, CatalogItem } from '../types';
import { CATEGORIES, getCategoryById } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import { CategoryCardsBrowser } from './CategoryCardsBrowser';
import { ItemCard } from './ItemCard';
import { PriceKeypadModal } from './PriceKeypadModal';
import { BudgetLimitBanner } from './BudgetLimitBanner';
import { soundService } from '../services/audio';
import { storageService, normalizeItemName } from '../services/storage';
import { INITIAL_CATALOG } from '../data/catalog';
import { CurrencyInput, parseCurrencyInput, formatCurrencyValue } from './CurrencyInput';
import confetti from 'canvas-confetti';
import { 
  ArrowLeft, 
  ShoppingCart, 
  CheckCircle2, 
  Filter, 
  Eye, 
  EyeOff, 
  DollarSign, 
  Check, 
  Sparkles,
  TrendingUp,
  X,
  Plus,
  Star,
  Zap,
  Search,
  HelpCircle
} from 'lucide-react';

interface SupermarketModeViewProps {
  list: ShoppingList;
  onExit: () => void;
  onToggleBought: (itemId: string) => void;
  onUpdateQuantity: (itemId: string, newQty: number) => void;
  onUpdatePrice: (itemId: string, newPrice: number | undefined) => void;
  onFinalizePurchase: (finalAmountPaid: number) => void;
  onAddItem?: (itemData: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'>) => void;
  onDeleteItem?: (itemId: string) => void;
  onOpenQuickAdd?: () => void;
  onUpdateBudget?: (newBudget: number) => void;
  onOpenFaq?: () => void;
}

export const SupermarketModeView: React.FC<SupermarketModeViewProps> = ({
  list,
  onExit,
  onToggleBought,
  onUpdateQuantity,
  onUpdatePrice,
  onFinalizePurchase,
  onAddItem,
  onDeleteItem,
  onOpenQuickAdd,
  onUpdateBudget,
  onOpenFaq,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'bought'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [hideBought, setHideBought] = useState(false);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [finalPaidInput, setFinalPaidInput] = useState('');
  
  // In-app Price Keypad state
  const [keypadItem, setKeypadItem] = useState<ListItem | null>(null);

  // In-store addition states
  const [showInStoreAdd, setShowInStoreAdd] = useState<boolean>(() => list.items.length === 0);
  const [activeCardCategoryId, setActiveCardCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (list.items.length === 0) {
      setShowInStoreAdd(true);
    }
  }, [list.items.length]);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() =>
    storageService.getCustomCatalog()
  );

  useEffect(() => {
    setCatalogItems(storageService.getCustomCatalog());
    const unsub = storageService.subscribeCatalog(() => {
      setCatalogItems([...storageService.getCustomCatalog()]);
    });
    return unsub;
  }, []);

  // Calculations
  const totalEstimated = list.items.reduce(
    (sum, i) => sum + (i.unitPrice ? i.unitPrice * i.quantity : 0),
    0
  );

  const totalInCart = list.items
    .filter(i => i.isBought)
    .reduce((sum, i) => sum + (i.unitPrice ? i.unitPrice * i.quantity : 0), 0);

  const totalItems = list.items.length;
  const boughtItems = list.items.filter(i => i.isBought);
  const pendingItems = list.items.filter(i => !i.isBought);

  const progressPercent = totalItems > 0 ? Math.round((boughtItems.length / totalItems) * 100) : 0;
  const budgetBase = list.maxLimit || list.targetGoal || list.budget || 0;
  const remainingBudget = budgetBase > 0 ? budgetBase - totalInCart : 0;

  // Filter items
  const filteredItems = list.items.filter(item => {
    if (hideBought && item.isBought) return false;
    if (filterMode === 'pending' && item.isBought) return false;
    if (filterMode === 'bought' && !item.isBought) return false;
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    return true;
  });

  // Group items by category to simulate supermarket aisles
  const categoriesPresent = Array.from(new Set(list.items.map(i => i.category)));

  // Confirm price from In-App Numeric Keypad:
  // Updates price + quantity + automatically marks as bought in cart (only when price > 0) + plays check chime
  const handleConfirmPriceKeypad = (itemId: string, unitPrice: number | undefined, quantity: number) => {
    const cleanPrice = unitPrice !== undefined && unitPrice > 0 ? unitPrice : undefined;
    onUpdatePrice(itemId, cleanPrice);
    if (quantity !== undefined) {
      onUpdateQuantity(itemId, quantity);
    }
    if (cleanPrice !== undefined) {
      const targetItem = list.items.find(i => i.id === itemId);
      if (targetItem && !targetItem.isBought) {
        onToggleBought(itemId);
      }
      soundService.playCheckSound();
    }
    setKeypadItem(null);
  };

  // Quick-tap add from category cards or favorites shelf in supermarket mode
  const handleAddFavoriteInStore = (fav: CatalogItem) => {
    if (!onAddItem) return;
    const existing = list.items.find(
      i => normalizeItemName(i.name) === normalizeItemName(fav.name)
    );

    if (existing) {
      onUpdateQuantity(existing.id, Math.round((existing.quantity + 1) * 10) / 10);
      soundService.playAddSound();
    } else {
      onAddItem({
        name: fav.name,
        category: fav.category,
        unit: fav.defaultUnit || 'un',
        quantity: 1,
        isBought: false,
      });
      soundService.playAddSound();
    }
  };

  const handleToggleFavoriteInStore = (item: CatalogItem) => {
    storageService.toggleFavoriteCatalogItem(item.id);
    setCatalogItems([...storageService.getCustomCatalog()]);
  };

  const handleAddCustomInCategoryInStore = (
    itemName: string,
    categoryId: string,
    alsoFavorite = true
  ) => {
    if (!onAddItem) return;
    const unit =
      categoryId === 'hortifruti' || categoryId.includes('carnes') ? 'kg' : 'un';
    storageService.addCustomCatalogItem({
      name: itemName,
      category: categoryId,
      subcategory: 'Personalizado',
      defaultUnit: unit,
      isFavorite: alsoFavorite,
    });
    setCatalogItems([...storageService.getCustomCatalog()]);

    const existing = list.items.find(
      i => normalizeItemName(i.name) === normalizeItemName(itemName)
    );
    if (existing) {
      onUpdateQuantity(existing.id, Math.round((existing.quantity + 1) * 10) / 10);
    } else {
      onAddItem({
        name: itemName,
        category: categoryId,
        unit,
        quantity: 1,
        isBought: false,
      });
    }
    soundService.playAddSound();
  };

  const handleBatchAddFavsInStore = () => {
    if (!onAddItem) return;
    const favs = catalogItems.filter(c => c.isFavorite);
    let added = 0;
    favs.forEach(fav => {
      const existing = list.items.find(
        i => normalizeItemName(i.name) === normalizeItemName(fav.name)
      );
      if (!existing) {
        onAddItem({
          name: fav.name,
          category: fav.category,
          unit: fav.defaultUnit || 'un',
          quantity: 1,
          isBought: false,
        });
        added++;
      }
    });
    if (added > 0) soundService.playSuccessSound();
  };

  const remainingFavoritesCount = catalogItems.filter(
    fav =>
      fav.isFavorite &&
      !list.items.some(i => normalizeItemName(i.name) === normalizeItemName(fav.name))
  ).length;

  const handleOpenFinalize = () => {
    setFinalPaidInput(totalInCart > 0 ? formatCurrencyValue(totalInCart) : formatCurrencyValue(totalEstimated));
    setShowFinalizeModal(true);
  };

  const handleConfirmFinalize = () => {
    const paid = parseCurrencyInput(finalPaidInput) ?? totalInCart;
    soundService.playSuccessSound();
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#16A36A', '#21B77A', '#E6A23C', '#3B82F6']
    });
    onFinalizePurchase(paid);
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <div className="min-h-screen bg-[#F7F9F8] dark:bg-[#121715] flex flex-col pb-36 sm:pb-32">
      {/* High-Contrast In-Store Header */}
      <motion.header
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-30 bg-white/95 dark:bg-[#1D2521]/95 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 shadow-xs px-3.5 sm:px-4 py-2.5"
      >
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              onClick={onExit}
              className="p-2 text-gray-500 hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition active:scale-95 shrink-0"
              title="Sair do modo compras"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#16A36A] animate-pulse shrink-0" />
                <span className="text-[11px] font-bold text-[#16A36A] tracking-wider uppercase leading-snug">
                  Etapa 2 • Modo Supermercado
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white leading-snug break-words">
                {list.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
            {/* Add More Items Button in Supermarket Mode */}
            <button
              type="button"
              onClick={() => {
                if (onOpenQuickAdd) {
                  onOpenQuickAdd();
                } else {
                  setShowInStoreAdd(!showInStoreAdd);
                }
              }}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-[#16A36A]/40 text-[#16A36A] dark:text-[#21B77A] text-xs font-bold hover:bg-[#16A36A]/20 active:scale-95 transition flex items-center gap-1"
              title="Adicionar mais produtos ao carrinho"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden xs:inline">Adicionar</span>
            </button>

            <button
              type="button"
              onClick={() => setHideBought(!hideBought)}
              className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${
                hideBought
                  ? 'bg-[#16A36A] text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
              title="Ocultar itens comprados para focar no que falta"
            >
              {hideBought ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            {onOpenFaq && (
              <button
                type="button"
                onClick={onOpenFaq}
                className="relative p-2 rounded-xl text-[#16A36A] dark:text-[#21B77A] bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-500/30 active:scale-95 transition group shrink-0"
                title="Guia Passo a Passo & FAQ"
                aria-label="Abrir Guia e FAQ"
              >
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A36A] animate-ping" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A36A]" />
                <HelpCircle className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenFinalize}
              className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-xs sm:text-sm font-bold shadow-xs hover:brightness-105 active:scale-95 transition flex items-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Finalizar</span>
            </button>
          </div>
        </div>

        {/* In-Store Filter Strip (All / Pending / Bought & Clickable Aisles) */}
        <div className="max-w-4xl mx-auto mt-2.5 pt-2.5 border-t border-gray-100 dark:border-gray-800/80 space-y-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            <button
              type="button"
              onClick={() => { setFilterMode('all'); setSelectedCategory('all'); }}
              className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-95 shrink-0 ${
                filterMode === 'all' && selectedCategory === 'all'
                  ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-xs'
                  : 'bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#16A36A]/50'
              }`}
            >
              Todos ({totalItems})
            </button>

            <button
              type="button"
              onClick={() => setFilterMode('pending')}
              className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-95 shrink-0 ${
                filterMode === 'pending'
                  ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-xs'
                  : 'bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#16A36A]/50'
              }`}
            >
              A Comprar ({pendingItems.length})
            </button>

            <button
              type="button"
              onClick={() => setFilterMode('bought')}
              className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-95 shrink-0 ${
                filterMode === 'bought'
                  ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-xs'
                  : 'bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#16A36A]/50'
              }`}
            >
              No Carrinho ({boughtItems.length})
            </button>
          </div>

          {categoriesPresent.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-[#16A36A]" />
                  <span>Filtrar por categoria:</span>
                </span>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="text-[11px] font-bold text-[#16A36A] hover:underline flex items-center gap-0.5 shrink-0"
                  >
                    <X className="w-3 h-3" />
                    <span>Ver todas</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-0.5 px-0.5">
                {categoriesPresent.map(catId => {
                  const cat = getCategoryById(catId);
                  const isCatActive = selectedCategory === catId;
                  const countInCat = list.items.filter(i => i.category === catId).length;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => setSelectedCategory(isCatActive ? 'all' : catId)}
                      className={`px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold border-2 transition active:scale-95 shrink-0 flex items-center gap-2 shadow-2xs cursor-pointer ${
                        isCatActive
                          ? 'bg-gray-900 dark:bg-white border-gray-900 dark:border-white text-white dark:text-gray-900 shadow-sm'
                          : 'bg-white dark:bg-[#17201B] border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 hover:border-[#16A36A] hover:bg-[#16A36A]/5'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                          isCatActive ? 'bg-white/20 dark:bg-gray-900/15 text-current' : ''
                        }`}
                        style={!isCatActive ? { backgroundColor: `${cat.color}20`, color: cat.color } : undefined}
                      >
                        <CategoryIcon name={cat.iconName} className="w-3.5 h-3.5" />
                      </span>
                      <span>{cat.name}</span>
                      <span
                        className={`min-w-[1.25rem] min-h-[1.25rem] px-1.5 py-0.5 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                          isCatActive
                            ? 'bg-[#16A36A] text-white'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        {countInCat}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </motion.header>

      {/* Main Content Area */}
      <motion.main
        initial={{ opacity: 0, y: 22, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.34, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-4xl mx-auto w-full px-3.5 sm:px-4 pt-3 flex-1 space-y-3 will-change-transform"
      >
        {/* Animated Visual Alert when Near (80%+) or Exceeding (100%+) Budget Limit */}
        <BudgetLimitBanner
          currentTotal={totalInCart}
          budgetLimit={budgetBase}
          onUpdateLimit={onUpdateBudget}
          label="No Carrinho"
        />

        {/* Compact Toggle Pill when list already has items and inline Category Cards panel is closed */}
        {list.items.length > 0 && !showInStoreAdd && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white dark:bg-[#1D2521] rounded-2xl border border-gray-100 dark:border-gray-800 shadow-2xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 fill-amber-400" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-gray-900 dark:text-white block truncate">
                  Categorias & Favoritos
                </span>
                <span className="text-[10px] text-gray-400 block truncate">
                  Toque para abrir cards de categorias e adicionar itens
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInStoreAdd(true)}
              className="px-3 py-1.5 rounded-xl bg-[#16A36A]/10 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-xs font-bold transition active:scale-95 shrink-0 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Abrir Cards</span>
            </button>
          </div>
        )}

        {/* Quick Add Compact Category Cards & Favorites Shelf in Supermarket Mode */}
        {(showInStoreAdd || list.items.length === 0) && (
          <div className="p-3.5 bg-white dark:bg-[#1D2521] rounded-3xl border-2 border-[#16A36A]/35 shadow-xs animate-in fade-in duration-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-[#16A36A]" />
                Adicionar Produtos no Carrinho
              </span>
              {list.items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowInStoreAdd(false);
                    setActiveCardCategoryId(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-bold text-gray-600 dark:text-gray-300 transition active:scale-95 shrink-0"
                  title="Fechar cards e ver carrinho"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Fechar</span>
                </button>
              )}
            </div>

            <CategoryCardsBrowser
              catalogItems={catalogItems}
              existingItems={list.items}
              mode="picker"
              compact={true}
              selectedCategoryId={activeCardCategoryId}
              onSelectCategoryChange={setActiveCardCategoryId}
              onToggleFavorite={handleToggleFavoriteInStore}
              onAddItemToList={handleAddFavoriteInStore}
              onAddCustomItem={handleAddCustomInCategoryInStore}
              onBatchAddFavorites={handleBatchAddFavsInStore}
              remainingFavoritesCount={remainingFavoritesCount}
            />
          </div>
        )}

        {/* Empty list / Zero items state */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-14 px-4 bg-white dark:bg-[#1D2521] rounded-3xl border border-gray-100 dark:border-gray-800 space-y-3">
            <CheckCircle2 className="w-12 h-12 mx-auto text-[#16A36A] mb-1" />
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              {totalItems === 0
                ? 'Sua lista no Supermercado está pronta!'
                : boughtItems.length === totalItems && totalItems > 0
                ? 'Todos os itens foram comprados!'
                : 'Nenhum produto encontrado neste filtro'}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {totalItems === 0
                ? 'Adicione itens pelo botão acima ou toque nos seus favoritos para encher o carrinho e digitar os preços na gôndola.'
                : boughtItems.length === totalItems && totalItems > 0
                ? 'Excelente! Seu carrinho está completo. Toque em Finalizar Compra abaixo.'
                : 'Tente alterar os filtros ou exibir os itens comprados.'}
            </p>

            {totalItems === 0 && (
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowInStoreAdd(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#16A36A] text-white font-bold text-xs sm:text-sm shadow-md hover:bg-[#128958] transition flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  Adicionar Primeiro Produto
                </button>
                {onOpenQuickAdd && (
                  <button
                    type="button"
                    onClick={onOpenQuickAdd}
                    className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-xs sm:text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                  >
                    Buscar no Catálogo Completo
                  </button>
                )}
              </div>
            )}

            {boughtItems.length === totalItems && totalItems > 0 && (
              <button
                type="button"
                onClick={handleOpenFinalize}
                className="px-6 py-2.5 rounded-xl bg-[#16A36A] text-white font-bold text-sm shadow-md hover:bg-[#128958] transition"
              >
                Finalizar Compra Agora
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredItems.map(item => (
              <ItemCard
                key={item.id}
                item={item}
                onToggleBought={onToggleBought}
                onUpdateQuantity={onUpdateQuantity}
                onUpdatePrice={onUpdatePrice}
                onDeleteItem={onDeleteItem || (() => {})}
                onOpenPriceKeypad={targetItem => setKeypadItem(targetItem)}
                supermarketMode={true}
              />
            ))}
          </div>
        )}
      </motion.main>

      {/* Persistent Sticky Bottom Financial Bar */}
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed bottom-0 inset-x-0 z-40 backdrop-blur-md shadow-2xl px-4 py-3 transition-colors duration-300 ${
        remainingBudget < 0 && budgetBase > 0
          ? 'bg-red-50/95 dark:bg-red-950/90 border-t-2 border-red-500 animate-pulse'
          : budgetBase > 0 && (totalInCart / budgetBase) >= 0.8
          ? 'bg-amber-50/95 dark:bg-amber-950/90 border-t-2 border-amber-500'
          : 'bg-white/95 dark:bg-[#1D2521]/95 border-t border-gray-200 dark:border-gray-800'
      }`}>
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider leading-snug">
                Total no Carrinho ({boughtItems.length}/{totalItems})
              </span>
              {remainingBudget < 0 && budgetBase > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[9px] font-black uppercase tracking-wider animate-bounce">
                  Ultrapassou!
                </span>
              )}
              {remainingBudget >= 0 && budgetBase > 0 && (totalInCart / budgetBase) >= 0.8 && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider">
                  {Math.round((totalInCart / budgetBase) * 100)}%
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
              <span className={`text-xl sm:text-2xl font-black ${
                remainingBudget < 0 && budgetBase > 0 ? 'text-red-600 dark:text-red-400' : 'text-[#16A36A] dark:text-[#21B77A]'
              }`}>
                {formatCurrency(totalInCart)}
              </span>
              <span className="text-xs text-gray-400">
                de {formatCurrency(totalEstimated)} est.
              </span>
            </div>
          </div>

          {budgetBase > 0 && (
            <div className="text-right hidden sm:block">
              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                Saldo do Orçamento
              </span>
              <span
                className={`text-base font-bold ${
                  remainingBudget < 0 ? 'text-[#E05252] animate-pulse' : (totalInCart / budgetBase) >= 0.8 ? 'text-amber-500' : 'text-gray-800 dark:text-gray-200'
                }`}
              >
                {remainingBudget >= 0 ? `Resta ${formatCurrency(remainingBudget)}` : `Passou ${formatCurrency(Math.abs(remainingBudget))}`}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                if (onOpenQuickAdd) {
                  onOpenQuickAdd();
                } else {
                  setShowInStoreAdd(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="px-3.5 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-bold text-xs sm:text-sm hover:bg-gray-200 dark:hover:bg-gray-700 active:scale-95 transition flex items-center gap-1.5"
              title="Adicionar mais itens"
            >
              <Plus className="w-4 h-4 stroke-[3] text-[#16A36A]" />
              <span className="hidden xs:inline">Item</span>
            </button>

            <button
              type="button"
              onClick={handleOpenFinalize}
              className="px-4 sm:px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#16A36A]/30 active:scale-95 transition"
            >
              Finalizar Compra
            </button>
          </div>
        </div>
      </motion.div>

      {/* IN-APP NUMERIC PRICE KEYPAD MODAL (NO DEVICE KEYBOARD) */}
      <PriceKeypadModal
        isOpen={Boolean(keypadItem)}
        onClose={() => setKeypadItem(null)}
        item={keypadItem}
        onConfirm={handleConfirmPriceKeypad}
        budgetLimit={budgetBase}
        currentCartTotal={totalInCart}
      />

      {/* Finalize Purchase Summary Modal */}
      {showFinalizeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base">
                  Finalizar Compra
                </h3>
              </div>
              <button
                onClick={() => setShowFinalizeModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 space-y-2">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Itens no carrinho:</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">
                    {boughtItems.length} de {totalItems}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Total calculado pelo app:</span>
                  <span className="font-bold text-[#16A36A]">
                    {formatCurrency(totalInCart)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                  Valor final pago no caixa do supermercado:
                </label>
                <CurrencyInput
                  value={finalPaidInput}
                  onValueChange={(_val, rawText) => setFinalPaidInput(rawText)}
                  placeholder="0,00"
                  keypadTitle="Valor Pago no Caixa"
                  keypadSubtitle={`Total calculado no app: ${formatCurrency(totalInCart)}`}
                  presetMode="price"
                  allowEmpty={false}
                  className="w-full text-base font-bold font-mono py-2.5"
                />
              </div>
            </div>

            <div className="p-4 bg-gray-50/70 dark:bg-gray-900/40 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowFinalizeModal(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-800 transition"
              >
                Continuar Comprando
              </button>
              <button
                onClick={handleConfirmFinalize}
                className="px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-bold shadow-md transition"
              >
                Concluir & Salvar no Histórico
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
