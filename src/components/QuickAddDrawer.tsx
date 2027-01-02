import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '../utils/scrollLock';
import { ListItem, UnitType, CatalogItem, ShoppingList } from '../types';
import { CATEGORIES, getCategoryById } from '../data/categories';
import { UNIT_LIST } from '../data/units';
import { CategoryIcon } from './CategoryIcon';
import { soundService } from '../services/audio';
import { storageService, normalizeItemName } from '../services/storage';
import { CurrencyInput, parseCurrencyInput } from './CurrencyInput';
import { CategoryCardsBrowser } from './CategoryCardsBrowser';
import {
  X,
  ArrowLeft,
  Search,
  Plus,
  Sparkles,
  Star,
  AlertCircle,
  Check,
  Zap,
  Users,
  ListChecks,
} from 'lucide-react';

interface QuickAddDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  listId: string;
  availableLists?: ShoppingList[];
  existingItems: ListItem[];
  onAddItem: (
    itemData: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'>,
    targetListId?: string
  ) => void;
  onUpdateExistingQuantity: (
    itemId: string,
    additionalQty: number,
    targetListId?: string
  ) => void;
  onCreateList?: () => void;
  currentUser: { name: string; avatar: string };
}

export const QuickAddDrawer: React.FC<QuickAddDrawerProps> = ({
  isOpen,
  onClose,
  listId,
  availableLists,
  existingItems,
  onAddItem,
  onUpdateExistingQuantity,
  onCreateList,
  currentUser,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeCardCategoryId, setActiveCardCategoryId] = useState<string | null>(null);
  const [selectedTargetListId, setSelectedTargetListId] = useState<string>(listId);

  // Form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState('mercearia');
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<UnitType>('un');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [note, setNote] = useState('');
  const [keepAdding, setKeepAdding] = useState(true);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  // Duplicate Warning Modal state (fallback)
  const [duplicateWarning, setDuplicateWarning] = useState<{
    existingItem: ListItem;
    pendingQuantity: number;
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync with user's customized catalog & favorites
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() => {
    return storageService.getCustomCatalog();
  });

  const inputRef = useRef<HTMLInputElement>(null);

  const activeListOptions = useMemo(
    () => (availableLists ? availableLists.filter(l => l.status === 'active') : []),
    [availableLists]
  );
  const activeListIdsKey = useMemo(
    () => activeListOptions.map(l => l.id).join('|'),
    [activeListOptions]
  );

  useEffect(() => {
    if (isOpen) {
      const hasDefault = activeListOptions.some(l => l.id === listId);
      setSelectedTargetListId(
        hasDefault ? listId : activeListOptions[0]?.id || listId
      );
      setCatalogItems(storageService.getCustomCatalog());
    }
    const unsubscribe = storageService.subscribeCatalog(() => {
      setCatalogItems([...storageService.getCustomCatalog()]);
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, listId]);

  // Keep selectedTargetListId valid if lists change while open (keyed by primitive IDs to avoid loops)
  useEffect(() => {
    if (!isOpen) return;
    if (
      activeListOptions.length > 0 &&
      !activeListOptions.some(l => l.id === selectedTargetListId)
    ) {
      setSelectedTargetListId(activeListOptions[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeListIdsKey, selectedTargetListId]);

  // Lock background scroll & close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const unlockScroll = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !duplicateWarning) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, duplicateWarning, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const hasNoActiveLists =
    availableLists !== undefined && availableLists.filter(l => l.status === 'active').length === 0;

  if (hasNoActiveLists) {
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[100] w-screen h-dvh bg-[#F7F9F8] dark:bg-[#121715] flex flex-col"
      >
        <header className="shrink-0 bg-white dark:bg-[#1D2521] border-b border-gray-100 dark:border-gray-800 px-3.5 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Voltar"
              className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white">
              Adicionar Produto
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-sm bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-6 text-center shadow-sm space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#16A36A]/12 text-[#16A36A] flex items-center justify-center">
              <ListChecks className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
                Nenhuma lista aberta
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                Crie uma nova lista para adicionar produtos. Itens não podem ser adicionados em listas já concluídas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onCreateList) onCreateList();
              }}
              className="w-full py-3 px-4 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white font-extrabold text-sm shadow-md shadow-[#16A36A]/25 flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Criar Nova Lista</span>
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const currentTargetList = activeListOptions.find(l => l.id === selectedTargetListId);
  const currentExistingItems = currentTargetList
    ? currentTargetList.items || []
    : existingItems;

  // Real-time Autocomplete suggestions from Custom Supermarket Catalog
  const trimmedSearch = searchTerm.trim().toLowerCase();
  const suggestions = trimmedSearch
    ? catalogItems
        .filter(item => {
          if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
          return (
            item.name.toLowerCase().includes(trimmedSearch) ||
            item.subcategory.toLowerCase().includes(trimmedSearch) ||
            item.category.toLowerCase().includes(trimmedSearch)
          );
        })
        .slice(0, 10)
    : [];

  const handleSelectSuggestion = (item: CatalogItem) => {
    setName(item.name);
    setSearchTerm(item.name);
    setCategory(item.category);
    setUnit(item.defaultUnit);
    setUnitPrice('');
    setIsDetailsExpanded(true);
  };

  const handleDirectAddCatalogItem = (item: CatalogItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    commitAddItem(item.name, 1, item.defaultUnit, item.category, undefined, undefined);
  };

  const handleToggleFavoriteItem = (item: CatalogItem) => {
    const willBeFav = !item.isFavorite;
    storageService.toggleFavoriteCatalogItem(item.id);
    setCatalogItems([...storageService.getCustomCatalog()]);
    setToastMessage(
      willBeFav
        ? `★ "${item.name}" adicionado aos favoritos!`
        : `"${item.name}" removido dos favoritos`
    );
    setTimeout(() => setToastMessage(null), 1800);
  };

  const handleAddCustomInCategory = (itemName: string, catId: string, alsoFavorite = true) => {
    const unitForCat: UnitType = catId === 'hortifruti' || catId.includes('carnes') ? 'kg' : 'un';
    storageService.addCustomCatalogItem({
      name: itemName,
      category: catId,
      subcategory: 'Personalizado',
      defaultUnit: unitForCat,
      isFavorite: alsoFavorite,
    });
    setCatalogItems([...storageService.getCustomCatalog()]);
    commitAddItem(itemName, 1, unitForCat, catId, undefined, undefined);
  };

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanName = (name || searchTerm).trim();
    if (!cleanName) return;

    const priceVal = parseCurrencyInput(unitPrice);
    commitAddItem(cleanName, quantity, unit, category, priceVal, note);
  };

  const commitAddItem = (
    itemName: string,
    qty: number,
    itemUnit: UnitType,
    itemCat: string,
    price?: number,
    itemNote?: string
  ) => {
    const existsInList = currentExistingItems.some(
      i => normalizeItemName(i.name) === normalizeItemName(itemName)
    );
    const chosenId = currentTargetList?.id || selectedTargetListId || listId;
    if (!chosenId || (currentTargetList && currentTargetList.status !== 'active')) {
      onClose();
      if (onCreateList) onCreateList();
      return;
    }

    onAddItem(
      {
        name: itemName,
        quantity: qty,
        unit: itemUnit,
        category: itemCat,
        unitPrice: price && !isNaN(price) ? price : undefined,
        note: itemNote?.trim() || undefined,
        isBought: false,
        addedBy: {
          name: currentUser.name || 'Você',
          avatar: currentUser.avatar,
          isCurrentUser: true,
        },
      },
      chosenId
    );

    if (existsInList) {
      return;
    }

    const listLabel = currentTargetList?.name ? ` em "${currentTargetList.name}"` : '';
    setToastMessage(`✓ "${itemName}" adicionado${listLabel}!`);
    setTimeout(() => setToastMessage(null), 2200);

    if (keepAdding) {
      setName('');
      setSearchTerm('');
      setQuantity(1);
      setUnitPrice('');
      setNote('');
      setIsDetailsExpanded(false);
    } else {
      onClose();
    }
  };

  const handleIncreaseExisting = () => {
    if (!duplicateWarning) return;
    const chosenId = currentTargetList?.id || selectedTargetListId || listId;
    onUpdateExistingQuantity(
      duplicateWarning.existingItem.id,
      duplicateWarning.pendingQuantity,
      chosenId
    );
    soundService.playAddSound();
    setToastMessage(`✓ Quantidade de "${duplicateWarning.existingItem.name}" aumentada!`);
    setTimeout(() => setToastMessage(null), 2000);
    setDuplicateWarning(null);

    if (keepAdding) {
      setName('');
      setSearchTerm('');
      setIsDetailsExpanded(false);
    } else {
      onClose();
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adicionar Produto"
      className="fixed inset-0 z-[130] w-screen h-dvh flex flex-col bg-[#F7F9F8] dark:bg-[#121715] text-[#202824] dark:text-[#E8EFEA] animate-in fade-in duration-150"
    >
      {/* Full-Screen Sticky Header */}
      <header className="sticky top-0 z-20 bg-white dark:bg-[#1D2521] border-b border-gray-200/80 dark:border-gray-800 px-4 sm:px-6 py-3 shrink-0 shadow-xs">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="p-2 -ml-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-95 transition cursor-pointer shrink-0"
              aria-label="Voltar"
              title="Voltar"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] text-white flex items-center justify-center shadow-xs shrink-0">
              <Plus className="w-5 h-5 stroke-[3]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-gray-900 dark:text-white text-base sm:text-lg leading-tight truncate">
                Adicionar Produto
              </h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium truncate">
                {currentTargetList
                  ? `Salvando em: ${currentTargetList.name}`
                  : 'Digite o nome ou escolha por categoria'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer shrink-0"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>
      </header>

      {/* Scrollable Full-Screen Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5 pb-10">
          {/* Toast confirmation */}
          {toastMessage && (
            <div className="px-4 py-2.5 rounded-2xl bg-[#16A36A] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md shadow-[#16A36A]/20 animate-in fade-in duration-150">
              <Check className="w-4 h-4 stroke-[3] shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* TARGET LIST SELECTOR (shown prominently whenever user has 2+ open lists!) */}
          {activeListOptions.length > 1 && (
            <div className="bg-white dark:bg-[#1D2521] border border-gray-200/80 dark:border-gray-800 rounded-3xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-gray-800 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4 text-[#16A36A]" />
                  <span>Adicionar em qual lista?</span>
                </label>
                <span className="text-[11px] font-semibold text-gray-400">
                  {activeListOptions.length} listas abertas
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeListOptions.map(listOpt => {
                  const isSelected = listOpt.id === selectedTargetListId;
                  return (
                    <button
                      key={listOpt.id}
                      type="button"
                      onClick={() => {
                        setSelectedTargetListId(listOpt.id);
                        soundService.playCheckSound();
                      }}
                      className={`p-3 rounded-2xl border-2 text-left transition active:scale-[0.98] flex items-center justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? 'border-[#16A36A] bg-[#16A36A]/10 shadow-xs'
                          : 'border-gray-200/80 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/40 hover:border-[#16A36A]/45'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-sm font-extrabold truncate ${
                              isSelected
                                ? 'text-[#16A36A] dark:text-[#21B77A]'
                                : 'text-gray-900 dark:text-white'
                            }`}
                          >
                            {listOpt.name}
                          </span>
                          {listOpt.isShared && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#16A36A] bg-[#16A36A]/15 px-1.5 py-0.5 rounded-full shrink-0">
                              <Users className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-0.5">
                          {listOpt.items.length} item(ns) · {listOpt.items.filter(i => i.isBought).length} no carrinho
                        </span>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                          isSelected
                            ? 'bg-[#16A36A] text-white'
                            : 'border-2 border-gray-300 dark:border-gray-600'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TOP SEARCH / TYPE ANY PRODUCT INPUT */}
          <div className="bg-white dark:bg-[#1D2521] border border-gray-200/80 dark:border-gray-800 rounded-3xl p-4 sm:p-5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-gray-800 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-[#16A36A]" />
                <span>
                  {activeCardCategoryId
                    ? `Buscar ou Digitar em "${getCategoryById(activeCardCategoryId).name}":`
                    : 'Buscar ou Digitar Produto:'}
                </span>
              </label>
              {(name || searchTerm) && (
                <button
                  type="button"
                  onClick={() => {
                    setName('');
                    setSearchTerm('');
                    setIsDetailsExpanded(false);
                  }}
                  className="text-[11px] text-gray-400 hover:text-[#E05252] font-semibold cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={e => {
                  setSearchTerm(e.target.value);
                  setName(e.target.value);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleFormSubmit();
                  }
                }}
                placeholder="Digite o nome do produto (ex: Leite, Tomate, Arroz...)"
                className="w-full pl-11 pr-10 py-3.5 bg-gray-50 dark:bg-gray-800/60 border-2 border-gray-200 dark:border-gray-700 rounded-2xl text-sm sm:text-base font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] focus:ring-4 focus:ring-[#16A36A]/10 transition"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setName('');
                  }}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* INSTANT SUGGESTIONS WHEN TYPING */}
          {trimmedSearch && suggestions.length > 0 && (
            <div className="bg-white dark:bg-[#1D2521] border-2 border-[#16A36A]/35 rounded-3xl p-4 space-y-2 shadow-xs animate-in fade-in duration-150">
              <div className="px-1 py-0.5 text-[11px] font-extrabold text-[#16A36A] dark:text-[#21B77A] uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Sugestões ({suggestions.length})
                </span>
                <span className="text-[10px] text-gray-400 font-normal">
                  ⭐ favoritar • ⚡ adicionar
                </span>
              </div>

              <div className="space-y-1.5">
                {suggestions.map(catItem => {
                  const itemCat = getCategoryById(catItem.category);
                  const isAlreadyInList = currentExistingItems.some(
                    i => normalizeItemName(i.name) === normalizeItemName(catItem.name)
                  );

                  return (
                    <div
                      key={catItem.id}
                      onClick={() => handleSelectSuggestion(catItem)}
                      className="w-full flex items-center justify-between p-2.5 rounded-2xl text-left bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 hover:border-[#16A36A] transition cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${itemCat.color}20`, color: itemCat.color }}
                        >
                          <CategoryIcon name={itemCat.iconName} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-[#16A36A] truncate">
                              {catItem.name}
                            </span>
                            {isAlreadyInList && (
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-md shrink-0">
                                Já na lista
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-gray-400 block truncate">
                            {catItem.subcategory} • {catItem.defaultUnit}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 ml-2 shrink-0">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            soundService.playAddSound();
                            handleToggleFavoriteItem(catItem);
                          }}
                          className={`p-2 rounded-xl border transition active:scale-90 cursor-pointer ${
                            catItem.isFavorite
                              ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-500'
                              : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:text-amber-500'
                          }`}
                          title={catItem.isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                        >
                          <Star className={`w-3.5 h-3.5 ${catItem.isFavorite ? 'fill-amber-400' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={e => handleDirectAddCatalogItem(catItem, e)}
                          className="px-3 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] active:scale-95 text-white text-xs font-bold transition flex items-center gap-1 shadow-xs cursor-pointer"
                          title="Adicionar 1 unidade direto na lista selecionada"
                        >
                          <Zap className="w-3.5 h-3.5 fill-white" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CATEGORY CARDS BROWSER */}
          {!trimmedSearch && (
            <div className="bg-white dark:bg-[#1D2521] border border-gray-200/80 dark:border-gray-800 rounded-3xl p-4 sm:p-5 shadow-xs">
              <CategoryCardsBrowser
                catalogItems={catalogItems}
                existingItems={currentExistingItems}
                mode="picker"
                compact={false}
                selectedCategoryId={activeCardCategoryId}
                onSelectCategoryChange={catId => {
                  setActiveCardCategoryId(catId);
                  if (catId) {
                    setSelectedCategory(catId);
                    setCategory(catId);
                  } else {
                    setSelectedCategory('all');
                  }
                }}
                onToggleFavorite={handleToggleFavoriteItem}
                onAddItemToList={item => handleDirectAddCatalogItem(item)}
                onAddCustomItem={handleAddCustomInCategory}
                onSelectItemForDetails={item => handleSelectSuggestion(item)}
              />
            </div>
          )}

          {/* DETAILS: Quantity, Unit, Price, Note */}
          <div className="bg-white dark:bg-[#1D2521] border border-gray-200/80 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
            <button
              type="button"
              onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
              className="w-full flex items-center justify-between py-1 text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:text-[#16A36A] transition cursor-pointer"
            >
              <span>
                {isDetailsExpanded
                  ? '▼ Ocultar quantidade, unidade e preço'
                  : '▶ Ajustar quantidade, unidade ou preço unitário'}
              </span>
              <span className="text-[11px] text-gray-400 font-semibold shrink-0 ml-2">
                {quantity} {unit} {unitPrice ? `• R$ ${unitPrice}` : ''}
              </span>
            </button>

            {isDetailsExpanded && (
              <div className="pt-4 mt-3 border-t border-gray-100 dark:border-gray-800 space-y-3 animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Quantidade
                    </label>
                    <div className="flex items-center bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(prev =>
                            Math.max(
                              unit === 'kg' ? 0.2 : 1,
                              Math.round((prev - (unit === 'kg' ? 0.5 : 1)) * 10) / 10
                            )
                          )
                        }
                        className="w-9 h-9 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg transition font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-full text-center text-sm font-bold text-gray-900 dark:text-white select-none">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(
                            prev => Math.round((prev + (unit === 'kg' ? 0.5 : 1)) * 10) / 10
                          )
                        }
                        className="w-9 h-9 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-lg transition font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Unidade de Medida
                    </label>
                    <select
                      value={unit}
                      onChange={e => setUnit(e.target.value as UnitType)}
                      className="w-full py-2.5 px-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                    >
                      {UNIT_LIST.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.label} ({u.short})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Categoria
                    </label>
                    <select
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      className="w-full py-2.5 px-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                    >
                      {CATEGORIES.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Preço Unitário (R$)
                    </label>
                    <CurrencyInput
                      value={unitPrice}
                      onValueChange={(_, raw) => setUnitPrice(raw)}
                      placeholder="0,00"
                      keypadTitle={name ? `Preço: ${name}` : 'Preço Unitário'}
                      keypadSubtitle="Opcional • deixe em branco para preencher na loja"
                      presetMode="price"
                      allowEmpty={true}
                      className="w-full text-xs sm:text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Observação Opcional
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="Ex: Marca preferida, ponto de maturação..."
                    className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Full-Screen Bottom Action Bar */}
      <footer className="sticky bottom-0 z-20 bg-white dark:bg-[#1D2521] border-t border-gray-200/80 dark:border-gray-800 px-4 sm:px-6 py-3 pb-safe shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300 cursor-pointer self-start sm:self-auto">
            <input
              type="checkbox"
              checked={keepAdding}
              onChange={e => setKeepAdding(e.target.checked)}
              className="w-4 h-4 text-[#16A36A] rounded-md border-gray-300 focus:ring-[#16A36A]"
            />
            <span>Continuar adicionando outros itens</span>
          </label>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-300 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition cursor-pointer shrink-0"
            >
              Concluir
            </button>

            <button
              type="button"
              onClick={() => handleFormSubmit()}
              disabled={!(name || searchTerm).trim()}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-extrabold text-white rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-95 disabled:opacity-40 transition shadow-md shadow-[#16A36A]/25 cursor-pointer truncate"
            >
              <Plus className="w-4 h-4 stroke-[3] shrink-0" />
              <span className="truncate">
                {currentTargetList
                  ? `Adicionar em "${currentTargetList.name}"`
                  : 'Adicionar Produto'}
              </span>
            </button>
          </div>
        </div>
      </footer>

      {/* Duplicate Warning Dialog */}
      {duplicateWarning && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm p-5 bg-white dark:bg-[#1D2521] rounded-2xl shadow-2xl border border-amber-200 dark:border-amber-800/60">
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 mb-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <h4 className="font-bold text-sm sm:text-base">Esse produto já está na lista!</h4>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-300 mb-4">
              <strong>{duplicateWarning.existingItem.name}</strong> já possui{' '}
              <strong>
                {duplicateWarning.existingItem.quantity} {duplicateWarning.existingItem.unit}
              </strong>{' '}
              na sua lista. Deseja somar a quantidade ao item existente?
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleIncreaseExisting}
                className="w-full py-2.5 px-3 rounded-xl bg-[#16A36A] text-white text-xs font-bold hover:bg-[#128958] transition cursor-pointer"
              >
                Somar (+{duplicateWarning.pendingQuantity} {duplicateWarning.existingItem.unit})
              </button>
              <button
                type="button"
                onClick={() => setDuplicateWarning(null)}
                className="w-full py-2 px-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300 font-semibold transition cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
