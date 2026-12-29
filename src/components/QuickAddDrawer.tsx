import React, { useState, useEffect, useRef } from 'react';
import { ListItem, UnitType, CatalogItem } from '../types';
import { CATEGORIES, getCategoryById } from '../data/categories';
import { UNIT_LIST } from '../data/units';
import { searchCatalog, INITIAL_CATALOG } from '../data/catalog';
import { CategoryIcon } from './CategoryIcon';
import { soundService } from '../services/audio';
import { storageService, normalizeItemName } from '../services/storage';
import { CurrencyInput, parseCurrencyInput } from './CurrencyInput';
import { CategoryCardsBrowser } from './CategoryCardsBrowser';
import { 
  X, 
  Search, 
  Plus, 
  Sparkles, 
  Star, 
  AlertCircle, 
  Check, 
  CornerDownLeft, 
  Zap,
  TrendingUp,
  ChevronRight
} from 'lucide-react';

interface QuickAddDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  listId: string;
  existingItems: ListItem[];
  onAddItem: (itemData: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateExistingQuantity: (itemId: string, additionalQty: number) => void;
  currentUser: { name: string; avatar: string };
}

export const QuickAddDrawer: React.FC<QuickAddDrawerProps> = ({
  isOpen,
  onClose,
  listId,
  existingItems,
  onAddItem,
  onUpdateExistingQuantity,
  currentUser,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeCardCategoryId, setActiveCardCategoryId] = useState<string | null>(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState('mercearia');
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<UnitType>('un');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [note, setNote] = useState('');
  const [keepAdding, setKeepAdding] = useState(true);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  // Duplicate Warning Modal state
  const [duplicateWarning, setDuplicateWarning] = useState<{
    existingItem: ListItem;
    pendingQuantity: number;
    pendingItem?: { name: string; unit: UnitType; category: string; price?: number };
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync with user's customized catalog & favorites
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() => {
    return storageService.getCustomCatalog();
  });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCatalogItems(storageService.getCustomCatalog());
    const unsubscribe = storageService.subscribeCatalog(() => {
      setCatalogItems([...storageService.getCustomCatalog()]);
    });
    return unsubscribe;
  }, [isOpen]);

  if (!isOpen) return null;

  // Real-time Autocomplete suggestions from Custom Supermarket Catalog
  const trimmedSearch = searchTerm.trim().toLowerCase();
  const suggestions = trimmedSearch 
    ? catalogItems.filter(item => {
        if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
        return (
          item.name.toLowerCase().includes(trimmedSearch) ||
          item.subcategory.toLowerCase().includes(trimmedSearch) ||
          item.category.toLowerCase().includes(trimmedSearch)
        );
      }).slice(0, 8) 
    : [];

  // User's favorited items (the exact ones favorited in "Produtos")
  const userFavorites = catalogItems.filter(c => c.isFavorite);

  const handleSelectSuggestion = (item: CatalogItem) => {
    setName(item.name);
    setSearchTerm(item.name);
    setCategory(item.category);
    setUnit(item.defaultUnit);
    setUnitPrice(''); // Leave price clean for the user to insert in-store
    // Expand details so user can inspect or change quantity
    setIsDetailsExpanded(true);
  };

  const handleDirectAddCatalogItem = (item: CatalogItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    // Check for duplicate in existing items — never add a repeated row
    const existing = existingItems.find(
      i => normalizeItemName(i.name) === normalizeItemName(item.name)
    );

    if (existing) {
      onUpdateExistingQuantity(existing.id, 1);
      soundService.playAddSound();
      setToastMessage(`✓ "${existing.name}" já na lista — quantidade aumentada!`);
      setTimeout(() => setToastMessage(null), 2000);
      return;
    }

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

    const existing = existingItems.find(
      i => normalizeItemName(i.name) === normalizeItemName(itemName)
    );
    if (existing) {
      onUpdateExistingQuantity(existing.id, 1);
      soundService.playAddSound();
      setToastMessage(`✓ Quantidade de "${existing.name}" aumentada!`);
      setTimeout(() => setToastMessage(null), 2000);
    } else {
      commitAddItem(itemName, 1, unitForCat, catId, undefined, undefined);
    }
  };

  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanName = (name || searchTerm).trim();
    if (!cleanName) return;

    // Check for duplicate in existing items of this list
    const existing = existingItems.find(
      i => normalizeItemName(i.name) === normalizeItemName(cleanName)
    );

    const priceVal = parseCurrencyInput(unitPrice);

    if (existing) {
      setDuplicateWarning({
        existingItem: existing,
        pendingQuantity: quantity,
        pendingItem: {
          name: cleanName,
          unit,
          category,
          price: priceVal,
        }
      });
      return;
    }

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
    soundService.playAddSound();
    onAddItem({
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
    });

    setToastMessage(`✓ "${itemName}" adicionado com sucesso!`);
    setTimeout(() => setToastMessage(null), 2200);

    // Reset or prepare next addition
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

  // Duplicate resolution
  const handleIncreaseExisting = () => {
    if (!duplicateWarning) return;
    onUpdateExistingQuantity(
      duplicateWarning.existingItem.id,
      duplicateWarning.pendingQuantity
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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="w-full sm:max-w-xl max-h-[92vh] sm:max-h-[88vh] flex flex-col bg-white dark:bg-[#1D2521] rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] text-white flex items-center justify-center font-bold shadow-xs">
              <Plus className="w-5 h-5 stroke-[3]" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 dark:text-white text-base leading-tight">
                Adicionar Produto
              </h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500 font-medium">
                Digite uma letra e veja as sugestões automáticas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast confirmation */}
        {toastMessage && (
          <div className="mx-5 mt-2.5 px-3.5 py-2 rounded-2xl bg-[#16A36A] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#16A36A]/20 animate-in fade-in duration-200">
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TOP SEARCH / TYPE ANY PRODUCT INPUT */}
          <div className="space-y-1.5">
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
                  className="text-[11px] text-gray-400 hover:text-[#E05252] font-medium"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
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
                className="w-full pl-10 pr-10 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-2 border-gray-200 dark:border-gray-700 rounded-2xl text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] focus:ring-4 focus:ring-[#16A36A]/10 transition shadow-inner"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setName('');
                  }}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* INSTANT SUGGESTIONS WHEN TYPING */}
          {trimmedSearch && suggestions.length > 0 && (
            <div className="bg-[#16A36A]/5 dark:bg-[#16A36A]/10 border-2 border-[#16A36A]/30 rounded-2xl p-2.5 space-y-1.5 shadow-sm animate-in fade-in duration-150">
              <div className="px-2 py-0.5 text-[11px] font-extrabold text-[#16A36A] dark:text-[#21B77A] uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Sugestões ({suggestions.length})
                </span>
                <span className="text-[10px] text-gray-400 font-normal">
                  ⭐ favoritar • ⚡ adicionar
                </span>
              </div>

              <div className="space-y-1">
                {suggestions.map(catItem => {
                  const itemCat = getCategoryById(catItem.category);
                  const isAlreadyInList = existingItems.some(
                    i => normalizeItemName(i.name) === normalizeItemName(catItem.name)
                  );

                  return (
                    <div
                      key={catItem.id}
                      onClick={() => handleSelectSuggestion(catItem)}
                      className="w-full flex items-center justify-between p-2 rounded-xl text-left bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A] transition cursor-pointer group shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0"
                          style={{ backgroundColor: `${itemCat.color}20`, color: itemCat.color }}
                        >
                          <CategoryIcon name={itemCat.iconName} className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-[#16A36A] truncate">
                              {catItem.name}
                            </span>
                            {isAlreadyInList && (
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.2 rounded-md">
                                Já na lista
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-gray-400 block truncate">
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
                          className={`p-1.5 rounded-xl border transition active:scale-90 ${
                            catItem.isFavorite
                              ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-500'
                              : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:text-amber-500'
                          }`}
                          title={catItem.isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                        >
                          <Star className={`w-3.5 h-3.5 ${catItem.isFavorite ? 'fill-amber-400' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={e => handleDirectAddCatalogItem(catItem, e)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] active:scale-95 text-white text-xs font-bold transition flex items-center gap-1 shadow-xs"
                          title="Adicionar 1 unidade direto na lista com 1 clique"
                        >
                          <Zap className="w-3 h-3 fill-white" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* COMPACT CATEGORY CARDS -> CLICK TO OPEN CATEGORY ITEMS FOR FAVORITING & ADDING */}
          {!trimmedSearch && (
            <CategoryCardsBrowser
              catalogItems={catalogItems}
              existingItems={existingItems}
              mode="picker"
              compact={true}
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
          )}

          {/* ACCORDION OR EXPANDABLE DETAILS: Quantity, Unit, Price, Note */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
              className="w-full flex items-center justify-between py-2 text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-[#16A36A] transition"
            >
              <span>
                {isDetailsExpanded ? '▼ Menos opções (Quantidade e Preço)' : '▶ Ajustar quantidade, unidade ou preço unitário'}
              </span>
              <span className="text-[11px] text-gray-400 font-normal">
                {quantity} {unit} {unitPrice ? `• R$ ${unitPrice}` : ''}
              </span>
            </button>

            {isDetailsExpanded && (
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/30 border border-gray-100 dark:border-gray-800 space-y-3 mt-1 animate-in fade-in duration-150">
                {/* Quantity & Unit Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Quantidade
                    </label>
                    <div className="flex items-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => setQuantity(prev => Math.max((unit === 'kg' ? 0.2 : 1), Math.round((prev - (unit === 'kg' ? 0.5 : 1)) * 10) / 10))}
                        className="w-7 h-7 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition"
                      >
                        -
                      </button>
                      <span className="w-full text-center text-sm font-bold text-gray-900 dark:text-white select-none">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(prev => Math.round((prev + (unit === 'kg' ? 0.5 : 1)) * 10) / 10)}
                        className="w-7 h-7 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition"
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
                      className="w-full py-2 px-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                    >
                      {UNIT_LIST.map(u => (
                        <option key={u.id} value={u.id}>
                          {u.label} ({u.short})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Category & Price Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Categoria
                    </label>
                    <select
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      className="w-full py-2 px-2.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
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
                      className="w-full text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Optional Note */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Observação Opcional
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="Ex: Marca preferida, ponto de maturação..."
                    className="w-full px-3 py-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-xs text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-gray-100 dark:border-gray-800/80 bg-gray-50/50 dark:bg-gray-900/30 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-600 dark:text-gray-400 cursor-pointer self-start sm:self-auto">
            <input
              type="checkbox"
              checked={keepAdding}
              onChange={e => setKeepAdding(e.target.checked)}
              className="w-4 h-4 text-[#16A36A] rounded-md border-gray-300 focus:ring-[#16A36A]"
            />
            <span>Manter tela aberta para continuar adicionando</span>
          </label>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-800 transition"
            >
              Concluir
            </button>

            <button
              type="button"
              onClick={() => handleFormSubmit()}
              disabled={!(name || searchTerm).trim()}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-bold text-white rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-95 disabled:opacity-40 transition shadow-sm shadow-[#16A36A]/20"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Adicionar Produto</span>
            </button>
          </div>
        </div>

        {/* Duplicate Warning Dialog */}
        {duplicateWarning && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-sm p-5 bg-white dark:bg-[#1D2521] rounded-2xl shadow-2xl border border-amber-200 dark:border-amber-800/60 animate-in zoom-in-95 duration-200">
              <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 mb-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <h4 className="font-bold text-sm sm:text-base">Esse produto já está na lista!</h4>
              </div>

              <p className="text-xs text-gray-600 dark:text-gray-300 mb-4">
                <strong>{duplicateWarning.existingItem.name}</strong> já possui{' '}
                <strong>
                  {duplicateWarning.existingItem.quantity} {duplicateWarning.existingItem.unit}
                </strong>{' '}
                na sua lista. Não é permitido repetir o mesmo item — deseja somar a quantidade ao item existente?
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleIncreaseExisting}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#16A36A] text-white text-xs font-bold hover:bg-[#128958] transition"
                >
                  Somar ao item existente (+{duplicateWarning.pendingQuantity} {duplicateWarning.existingItem.unit})
                </button>

                <button
                  type="button"
                  onClick={() => setDuplicateWarning(null)}
                  className="w-full py-2 px-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 font-semibold transition"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
