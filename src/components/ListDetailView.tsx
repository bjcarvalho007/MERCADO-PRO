import React, { useState, useEffect } from 'react';
import { ShoppingList, ListItem, CatalogItem } from '../types';
import { BudgetSummaryCard } from './BudgetSummaryCard';
import { ItemCard } from './ItemCard';
import { PriceKeypadModal } from './PriceKeypadModal';
import { EditItemModal } from './EditItemModal';
import { getCategoryById, subscribeCategories } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import { CategoryCardsBrowser } from './CategoryCardsBrowser';
import { storageService, normalizeItemName } from '../services/storage';
import { 
  ArrowLeft, 
  Plus, 
  ShoppingCart, 
  Users, 
  Search, 
  Share2, 
  Download, 
  CheckCircle2, 
  Clock, 
  Send,
  SlidersHorizontal,
  FileSpreadsheet,
  Activity,
  Trash2,
  Star,
  Sparkles,
  Zap,
  Check,
  X,
  Filter
} from 'lucide-react';

import { INITIAL_CATALOG } from '../data/catalog';
import { soundService } from '../services/audio';

interface ListDetailViewProps {
  list: ShoppingList;
  onBack: () => void;
  onAddItem: (itemData: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'>) => void;
  onToggleBought: (itemId: string) => void;
  onUpdateQuantity: (itemId: string, newQty: number) => void;
  onUpdatePrice: (itemId: string, newPrice: number | undefined) => void;
  onUpdateItem?: (itemId: string, updates: Partial<Pick<ListItem, 'name' | 'category' | 'unit' | 'quantity' | 'note'>>) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenQuickAdd: () => void;
  onOpenShareModal: () => void;
  onStartSupermarketMode: () => void;
  onEditBudget: () => void;
  onDeleteList?: () => void;
}

export const ListDetailView: React.FC<ListDetailViewProps> = ({
  list,
  onBack,
  onAddItem,
  onToggleBought,
  onUpdateQuantity,
  onUpdatePrice,
  onUpdateItem,
  onDeleteItem,
  onOpenQuickAdd,
  onOpenShareModal,
  onStartSupermarketMode,
  onEditBudget,
  onDeleteList,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'bought'>('all');
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [keypadItem, setKeypadItem] = useState<ListItem | null>(null);
  const [editingItem, setEditingItem] = useState<ListItem | null>(null);
  const [, setCategoriesVersion] = useState(0);

  useEffect(() => {
    return subscribeCategories(() => {
      setCategoriesVersion(v => v + 1);
    });
  }, []);

  const [showCategoryCards, setShowCategoryCards] = useState<boolean>(() => list.items.length === 0);
  const [activeCardCategoryId, setActiveCardCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (list.items.length === 0) {
      setShowCategoryCards(true);
    }
  }, [list.items.length]);

  // Full catalog & favorites synced directly with storage
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() =>
    storageService.getCustomCatalog()
  );

  useEffect(() => {
    setCatalogItems(storageService.getCustomCatalog());
    const unsubscribe = storageService.subscribeCatalog(() => {
      setCatalogItems([...storageService.getCustomCatalog()]);
    });
    return unsubscribe;
  }, []);

  const favorites = catalogItems.filter(c => c.isFavorite);

  // Ultra-fast inline addition state
  const [inlineInput, setInlineInput] = useState('');
  const [inlineToast, setInlineToast] = useState<string | null>(null);

  const showInlineToast = (msg: string) => {
    setInlineToast(msg);
    setTimeout(() => setInlineToast(null), 2200);
  };

  // Predictive suggestions for inline bar from customized catalog
  const catalogList = catalogItems;
  const inlineSuggestions = inlineInput.trim()
    ? catalogList.filter(c =>
        c.name.toLowerCase().includes(inlineInput.trim().toLowerCase())
      ).slice(0, 5)
    : [];

  const handleSelectInlineSuggestion = (item: CatalogItem) => {
    const existing = list.items.find(i => normalizeItemName(i.name) === normalizeItemName(item.name));
    if (existing) {
      onUpdateQuantity(existing.id, Math.round((existing.quantity + 1) * 10) / 10);
      showInlineToast(`"${existing.name}" já estava na lista — quantidade atualizada!`);
    } else {
      onAddItem({
        name: item.name,
        category: item.category,
        quantity: 1,
        unit: item.defaultUnit,
        unitPrice: undefined, // Prices left clean so user enters real supermarket price in store
        isBought: false,
      });
    }
    soundService.playAddSound();
    setInlineInput('');
  };

  const handleQuickAddNamedItem = (name: string) => {
    const existing = list.items.find(i => normalizeItemName(i.name) === normalizeItemName(name));
    if (existing) {
      onUpdateQuantity(existing.id, Math.round((existing.quantity + 1) * 10) / 10);
      showInlineToast(`"${existing.name}" já estava na lista — quantidade atualizada!`);
    } else {
      // If exact or close match in catalog, adopt category and unit
      const matched = catalogList.find(c => normalizeItemName(c.name) === normalizeItemName(name));
      onAddItem({
        name: name.trim(),
        category: matched ? matched.category : 'mercearia',
        quantity: 1,
        unit: matched ? matched.defaultUnit : 'un',
        unitPrice: undefined, // Prices left clean
        isBought: false,
      });
    }
    soundService.playAddSound();
    setInlineInput('');
  };

  // 1-Tap Add Favorite directly to list (with clean price!)
  const handleAddFavorite = (fav: CatalogItem) => {
    const existing = list.items.find(i => normalizeItemName(i.name) === normalizeItemName(fav.name));
    if (existing) {
      onUpdateQuantity(existing.id, Math.round((existing.quantity + 1) * 10) / 10);
    } else {
      onAddItem({
        name: fav.name,
        category: fav.category,
        quantity: 1,
        unit: fav.defaultUnit,
        unitPrice: undefined, // Clean price!
        isBought: false,
      });
    }
    soundService.playAddSound();
  };

  // Batch Add all favorites that are not yet in the list
  const handleAddAllFavorites = () => {
    let addedCount = 0;
    favorites.forEach(fav => {
      const existing = list.items.find(i => normalizeItemName(i.name) === normalizeItemName(fav.name));
      if (!existing) {
        onAddItem({
          name: fav.name,
          category: fav.category,
          quantity: 1,
          unit: fav.defaultUnit,
          unitPrice: undefined, // Clean price!
          isBought: false,
        });
        addedCount++;
      }
    });
    if (addedCount > 0) {
      soundService.playSuccessSound();
    }
  };

  const handleToggleFavorite = (item: CatalogItem) => {
    storageService.toggleFavoriteCatalogItem(item.id);
    setCatalogItems([...storageService.getCustomCatalog()]);
  };

  const handleAddCustomInCategory = (
    itemName: string,
    categoryId: string,
    alsoFavorite = true
  ) => {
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
      showInlineToast(`"${existing.name}" já estava na lista — quantidade atualizada!`);
    } else {
      onAddItem({
        name: itemName,
        category: categoryId,
        quantity: 1,
        unit,
        unitPrice: undefined,
        isBought: false,
      });
    }
    soundService.playAddSound();
  };

  const remainingFavoritesCount = favorites.filter(
    fav => !list.items.some(i => normalizeItemName(i.name) === normalizeItemName(fav.name))
  ).length;

  // Activity logs
  const activityLogs = storageService.getActivityLogs(list.id);

  // Filter items
  const filteredItems = list.items.filter(item => {
    if (statusFilter === 'pending' && item.isBought) return false;
    if (statusFilter === 'bought' && !item.isBought) return false;
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;

    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      (item.note && item.note.toLowerCase().includes(q))
    );
  });

  const categoriesInList = Array.from(new Set(list.items.map(i => i.category)));

  const handleExportCSV = () => {
    const csvContent = storageService.exportListToCSV(list.id);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${list.name.replace(/\s+/g, '_')}_MercadoPro.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShareWhatsApp = () => {
    const text = storageService.exportListToWhatsApp(list.id);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="space-y-5 pb-24 md:pb-8">
      {/* Top Header Navigation */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            onClick={onBack}
            className="p-2 text-gray-500 hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition active:scale-95 shrink-0"
            title="Voltar para listas"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-snug break-words">
                {list.name}
              </h2>
              {list.isShared && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                  <Users className="w-3 h-3" />
                  Casal & Família
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400 block leading-snug mt-0.5">
              Modo Lista (Preparação) • {list.items.length} itens • {list.date}
            </span>
          </div>
        </div>

        {/* Top Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 ml-auto">
          {list.isShared && (
            <button
              onClick={onOpenShareModal}
              className="p-2.5 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-[#16A36A]/40 text-gray-700 dark:text-gray-200 hover:bg-[#16A36A]/10 hover:text-[#16A36A] transition"
              title="Compartilhar lista com parceiro(a)"
            >
              <Users className="w-4 h-4" />
            </button>
          )}

          {onDeleteList && (
            <button
              type="button"
              onClick={onDeleteList}
              className="p-2.5 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-[#E05252]/40 text-gray-500 hover:text-[#E05252] hover:bg-[#E05252]/10 transition"
              title="Excluir esta lista de compras"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={onStartSupermarketMode}
            className="flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-xs sm:text-sm font-bold shadow-sm shadow-[#16A36A]/20 hover:brightness-105 active:scale-95 transition"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="hidden sm:inline">Modo Supermercado</span>
            <span className="sm:hidden">Compras</span>
          </button>
        </div>
      </div>

      {/* Budget Summary Tracker */}
      <BudgetSummaryCard list={list} onEditBudget={onEditBudget} />

      {/* Clear 2-Step Workflow Banner: 1. Build List -> 2. Supermarket Mode */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50/60 dark:from-emerald-950/35 dark:to-teal-950/20 border border-[#16A36A]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
          <div className="inline-flex items-center gap-1.5 font-extrabold text-[#16A36A] dark:text-[#21B77A]">
            <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[10px] font-black flex items-center justify-center shrink-0">
              1
            </span>
            <span>Monte sua lista aqui</span>
          </div>
          <span className="text-gray-300 dark:text-gray-600 hidden xs:inline">→</span>
          <div className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300 font-semibold">
            <span className="w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-[10px] font-black flex items-center justify-center shrink-0">
              2
            </span>
            <span>Chegou no supermercado? Inicie a compra!</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartSupermarketMode}
          className="px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition active:scale-95 shrink-0 cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>Entrar no Modo Supermercado</span>
        </button>
      </div>

      {/* Action Bar (Quick Add, WhatsApp, CSV, Activity) */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3 bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xs">
        <button
          onClick={onOpenQuickAdd}
          className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A36A] text-white text-xs sm:text-sm font-bold hover:bg-[#128958] active:scale-95 transition shadow-xs"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Adicionar Item</span>
        </button>

        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={handleShareWhatsApp}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-[#25D366] bg-[#25D366]/10 hover:bg-[#25D366]/20 transition text-xs font-semibold"
            title="Exportar no WhatsApp"
          >
            <Send className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="p-2 rounded-xl text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            title="Exportar planilha CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </button>

          {activityLogs.length > 0 && (
            <button
              onClick={() => setShowActivityDrawer(!showActivityDrawer)}
              className="p-2 rounded-xl text-gray-500 hover:text-[#16A36A] hover:bg-gray-100 dark:hover:bg-gray-800 transition relative"
              title="Histórico de atividades da lista"
            >
              <Activity className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#16A36A]" />
            </button>
          )}
        </div>
      </div>

      {/* Activity Log Drawer if opened */}
      {showActivityDrawer && (
        <div className="p-4 bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xs space-y-2 animate-in fade-in">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#16A36A]" />
              Atividades Recentes dos Participantes
            </span>
            <button
              onClick={() => setShowActivityDrawer(false)}
              className="text-[11px] text-gray-400 hover:text-gray-600"
            >
              Fechar
            </button>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {activityLogs.map(log => (
              <div key={log.id} className="text-xs flex items-center justify-between p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/40">
                <span className="text-gray-800 dark:text-gray-200">
                  <strong>{log.userName}:</strong> {log.details}
                </span>
                <span className="text-[10px] text-gray-400">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inline Ultra-Fast Add Bar with instant suggestions */}
      <div className="relative">
        <form
          onSubmit={e => {
            e.preventDefault();
            if (inlineInput.trim()) {
              handleQuickAddNamedItem(inlineInput.trim());
            }
          }}
          className="flex items-center gap-2 p-1.5 bg-white dark:bg-[#1D2521] border-2 border-[#16A36A]/40 focus-within:border-[#16A36A] rounded-2xl shadow-xs transition"
        >
          <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center shrink-0 ml-1">
            <Plus className="w-4 h-4 stroke-[3]" />
          </div>
          <input
            type="text"
            value={inlineInput}
            onChange={e => setInlineInput(e.target.value)}
            placeholder="Digite para adicionar rápido (ex: Arroz, Café, Leite, Tomate...)"
            className="flex-1 bg-transparent border-none text-xs sm:text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden"
          />
          {inlineInput.trim() && (
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-[#16A36A] text-white text-xs font-bold hover:bg-[#128958] active:scale-95 transition shrink-0"
            >
              + Adicionar
            </button>
          )}
        </form>

        {/* Predictive Suggestions Dropdown */}
        {inlineInput.trim().length > 0 && inlineSuggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 z-30 bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-800">
            <div className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800/50 flex items-center justify-between text-[11px] font-bold text-gray-500 dark:text-gray-400">
              <span>Sugestões rápidas do catálogo:</span>
              <span className="text-[10px] text-[#16A36A]">Toque para adicionar direto</span>
            </div>
            {inlineSuggestions.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectInlineSuggestion(item)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between hover:bg-[#16A36A]/5 dark:hover:bg-[#16A36A]/10 transition text-left group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-[#16A36A] transition truncate">
                    {item.name}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                    {item.defaultUnit}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-1 rounded-lg group-hover:bg-[#16A36A] group-hover:text-white transition flex items-center gap-1">
                    <Plus className="w-3 h-3 stroke-[3]" /> Adicionar
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {inlineToast && (
        <div className="px-3.5 py-2 rounded-2xl bg-[#16A36A] text-white text-xs font-bold flex items-center gap-2 shadow-xs animate-in fade-in duration-150">
          <Check className="w-4 h-4 stroke-[3] shrink-0" />
          <span>{inlineToast}</span>
        </div>
      )}

      {/* Compact Category Cards & Favorites Browser (Auto-open when list is empty, toggleable when items exist) */}
      {list.items.length > 0 && !showCategoryCards ? (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-gray-900 dark:text-white block truncate">
                Categorias & Favoritos ({favorites.length})
              </span>
              <span className="text-[10px] text-gray-400 block truncate">
                Toque nos cards de categoria para favoritar ou adicionar itens
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCategoryCards(true)}
            className="px-3 py-1.5 rounded-xl bg-[#16A36A]/10 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-xs font-bold transition active:scale-95 shrink-0 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span>Abrir Cards</span>
          </button>
        </div>
      ) : (
        <div className="p-3.5 bg-white dark:bg-[#1D2521] border-2 border-[#16A36A]/30 rounded-3xl shadow-xs space-y-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-gray-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-[#16A36A]" />
              <span>Adicionar por Categoria & Favoritos</span>
            </span>
            {list.items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowCategoryCards(false);
                  setActiveCardCategoryId(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-bold text-gray-600 dark:text-gray-300 transition active:scale-95 shrink-0"
                title="Fechar cards e ver lista"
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
            onToggleFavorite={handleToggleFavorite}
            onAddItemToList={handleAddFavorite}
            onAddCustomItem={handleAddCustomInCategory}
            onBatchAddFavorites={handleAddAllFavorites}
            remainingFavoritesCount={remainingFavoritesCount}
          />
        </div>
      )}

      {/* Search & Filter Strip */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Pesquisar item nesta lista..."
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-2xl text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
          />
        </div>

        {/* Status & Category Filter Controls */}
        <div className="p-3 bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl shadow-2xs space-y-2.5">
          {/* Status Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => { setStatusFilter('all'); setSelectedCategory('all'); }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-95 shrink-0 ${
                statusFilter === 'all' && selectedCategory === 'all'
                  ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-sm shadow-[#16A36A]/20'
                  : 'bg-gray-50 dark:bg-gray-800/70 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#16A36A]/50'
              }`}
            >
              Todos ({list.items.length})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-95 shrink-0 ${
                statusFilter === 'pending'
                  ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-sm shadow-[#16A36A]/20'
                  : 'bg-gray-50 dark:bg-gray-800/70 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#16A36A]/50'
              }`}
            >
              A Comprar ({list.items.filter(i => !i.isBought).length})
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('bought')}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-95 shrink-0 ${
                statusFilter === 'bought'
                  ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-sm shadow-[#16A36A]/20'
                  : 'bg-gray-50 dark:bg-gray-800/70 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-[#16A36A]/50'
              }`}
            >
              No Carrinho ({list.items.filter(i => i.isBought).length})
            </button>
          </div>

          {/* Clickable Category Filter Buttons */}
          {categoriesInList.length > 0 && (
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-[#16A36A]" />
                  <span>Toque em uma categoria para filtrar:</span>
                </span>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="text-[11px] font-bold text-[#16A36A] hover:underline flex items-center gap-0.5 shrink-0"
                  >
                    <X className="w-3 h-3" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-0.5 px-0.5">
                {categoriesInList.map(catId => {
                  const cat = getCategoryById(catId);
                  const isSelected = selectedCategory === catId;
                  const countInCat = list.items.filter(i => i.category === catId).length;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => setSelectedCategory(isSelected ? 'all' : catId)}
                      className={`px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold border-2 transition active:scale-95 shrink-0 flex items-center gap-2 shadow-2xs cursor-pointer ${
                        isSelected
                          ? 'bg-gray-900 dark:bg-white border-gray-900 dark:border-white text-white dark:text-gray-900 shadow-sm'
                          : 'bg-white dark:bg-[#17201B] border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 hover:border-[#16A36A] hover:bg-[#16A36A]/5'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-white/20 dark:bg-gray-900/15 text-current' : ''
                        }`}
                        style={!isSelected ? { backgroundColor: `${cat.color}20`, color: cat.color } : undefined}
                      >
                        <CategoryIcon name={cat.iconName} className="w-3.5 h-3.5" />
                      </span>
                      <span>{cat.name}</span>
                      <span
                        className={`min-w-[1.25rem] min-h-[1.25rem] px-1.5 py-0.5 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                          isSelected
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
      </div>

      {/* Product Items List */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-8 px-4 bg-white dark:bg-[#1D2521] rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 space-y-3">
          <div>
            <p className="text-base font-bold text-gray-900 dark:text-white mb-1">
              {list.items.length === 0 ? 'Sua lista está pronta para começar!' : 'Nenhum produto encontrado'}
            </p>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              {list.items.length === 0
                ? 'Toque nos cards de categoria ou nos seus favoritos acima para montar sua compra rapidamente.'
                : 'Tente alterar os filtros ou limpar a pesquisa.'}
            </p>
          </div>

          <div className="pt-1 flex items-center justify-center gap-2">
            <button
              onClick={onOpenQuickAdd}
              className="px-5 py-2.5 rounded-xl bg-[#16A36A] text-white text-xs sm:text-sm font-bold hover:bg-[#128958] transition shadow-xs"
            >
              + Buscar no Catálogo / Outro Produto
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredItems.map(item => (
            <ItemCard
              key={item.id}
              item={item}
              onToggleBought={onToggleBought}
              onUpdateQuantity={onUpdateQuantity}
              onUpdatePrice={onUpdatePrice}
              onDeleteItem={onDeleteItem}
              onEditItem={onUpdateItem ? target => setEditingItem(target) : undefined}
              onOpenPriceKeypad={targetItem => setKeypadItem(targetItem)}
            />
          ))}
        </div>
      )}

      {/* In-App Numeric Price Keypad Modal */}
      <PriceKeypadModal
        isOpen={Boolean(keypadItem)}
        onClose={() => setKeypadItem(null)}
        item={keypadItem}
        budgetLimit={list.maxLimit || list.targetGoal || list.budget || 0}
        currentCartTotal={list.items.filter(i => i.isBought).reduce((sum, item) => sum + (item.unitPrice ? item.unitPrice * item.quantity : 0), 0)}
        onConfirm={(itemId, unitPrice, quantity) => {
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
        }}
      />

      {/* Edit Item Modal (Name, Category, Unit, Qty, Note) */}
      <EditItemModal
        isOpen={Boolean(editingItem)}
        item={editingItem}
        mode="list"
        onClose={() => setEditingItem(null)}
        onSave={(id, updates) => {
          onUpdateItem?.(id, updates);
          soundService.playSuccessSound();
        }}
      />
    </div>
  );
};
