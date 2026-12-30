import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { CatalogItem, ListItem, CategoryDefinition } from '../types';
import {
  getAllCategories,
  getCategoryById,
  addCustomCategory,
  subscribeCategories,
  CUSTOM_CATEGORY_COLORS,
  CUSTOM_CATEGORY_ICONS,
} from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import { soundService } from '../services/audio';
import { normalizeItemName } from '../services/storage';
import {
  Star,
  Plus,
  ArrowLeft,
  ChevronRight,
  Zap,
  Sparkles,
  Check,
  Edit3,
  X,
  FolderPlus,
} from 'lucide-react';

interface CategoryCardsBrowserProps {
  catalogItems: CatalogItem[];
  existingItems?: ListItem[];
  mode: 'catalog' | 'picker';
  onToggleFavorite: (item: CatalogItem) => void;
  onAddItemToList?: (item: CatalogItem) => void;
  onAddCustomItem?: (name: string, categoryId: string, alsoFavorite?: boolean) => void;
  onEditCatalogItem?: (item: CatalogItem) => void;
  onSelectItemForDetails?: (item: CatalogItem) => void;
  onBatchAddFavorites?: () => void;
  remainingFavoritesCount?: number;
  compact?: boolean;
  /** Optional controlled selected category id */
  selectedCategoryId?: string | null;
  onSelectCategoryChange?: (categoryId: string | null) => void;
}

export const CategoryCardsBrowser: React.FC<CategoryCardsBrowserProps> = ({
  catalogItems,
  existingItems = [],
  mode,
  onToggleFavorite,
  onAddItemToList,
  onAddCustomItem,
  onEditCatalogItem,
  onSelectItemForDetails,
  onBatchAddFavorites,
  remainingFavoritesCount = 0,
  compact = false,
  selectedCategoryId,
  onSelectCategoryChange,
}) => {
  const [internalCategoryId, setInternalCategoryId] = useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [onlyCategoryFavs, setOnlyCategoryFavs] = useState(false);
  const [customItemInput, setCustomItemInput] = useState('');
  const [starNewCustomItem, setStarNewCustomItem] = useState(true);
  const [allCategories, setAllCategories] = useState<CategoryDefinition[]>(() => getAllCategories());
  const [isNewCatModalOpen, setIsNewCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(CUSTOM_CATEGORY_COLORS[0]);
  const [newCatIcon, setNewCatIcon] = useState(CUSTOM_CATEGORY_ICONS[0]);
  const [newCatError, setNewCatError] = useState<string | null>(null);

  useEffect(() => {
    setAllCategories(getAllCategories());
    return subscribeCategories(() => {
      setAllCategories(getAllCategories());
    });
  }, []);

  useEffect(() => {
    if (!isNewCatModalOpen) return;
    setNewCatError(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsNewCatModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isNewCatModalOpen]);

  const activeCategoryId =
    selectedCategoryId !== undefined ? selectedCategoryId : internalCategoryId;

  const setActiveCategoryId = (id: string | null) => {
    if (onSelectCategoryChange) {
      onSelectCategoryChange(id);
    } else {
      setInternalCategoryId(id);
    }
    setOnlyCategoryFavs(false);
    setCustomItemInput('');
  };

  const sortedCategories = useMemo(() => allCategories, [allCategories]);

  const userFavorites = catalogItems.filter(c => c.isFavorite);
  const categoriesWithFavorites = sortedCategories.filter(cat =>
    userFavorites.some(f => f.category === cat.id)
  );

  // In catalog mode show all category cards sorted A–Z; in picker mode prioritize categories with favorites
  const categoriesToRender =
    mode === 'catalog' || showAllCategories || categoriesWithFavorites.length === 0
      ? sortedCategories
      : categoriesWithFavorites;

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCatName.trim();
    if (!cleaned) {
      setNewCatError('Digite um nome para a categoria.');
      return;
    }
    const alreadyExists = getAllCategories().some(
      c => c.name.toLowerCase() === cleaned.toLowerCase()
    );
    if (alreadyExists) {
      setNewCatError('Já existe uma categoria com esse nome.');
      return;
    }
    const created = addCustomCategory(cleaned, newCatColor, newCatIcon);
    soundService.playSuccessSound();
    setAllCategories(getAllCategories());
    setNewCatName('');
    setNewCatError(null);
    setIsNewCatModalOpen(false);
    setActiveCategoryId(created.id);
  };

  const handleToggleFav = (e: React.MouseEvent, item: CatalogItem) => {
    e.stopPropagation();
    soundService.playAddSound();
    onToggleFavorite(item);
  };

  const handleAddToList = (e: React.MouseEvent, item: CatalogItem) => {
    e.stopPropagation();
    if (!onAddItemToList) return;
    onAddItemToList(item);
  };

  const handleCreateCustomInCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customItemInput.trim();
    if (!trimmed || !activeCategoryId || !onAddCustomItem) return;
    onAddCustomItem(trimmed, activeCategoryId, mode === 'catalog' ? true : starNewCustomItem);
    soundService.playAddSound();
    setCustomItemInput('');
  };

  // VIEW B: OPENED CATEGORY -> LIST OF ITEMS TO FAVORITE AND ADD
  const renderOpenedCategory = (categoryId: string) => {
    const catDef = getCategoryById(categoryId);
    const categoryItems = catalogItems.filter(c => c.category === categoryId);
    const categoryFavCount = categoryItems.filter(c => c.isFavorite).length;

    const displayedItems = (
      onlyCategoryFavs ? categoryItems.filter(c => c.isFavorite) : categoryItems
    )
      .slice()
      .sort((a, b) => {
        if (a.isFavorite && !b.isFavorite) return -1;
        if (!a.isFavorite && b.isFavorite) return 1;
        return a.name.localeCompare(b.name, 'pt-BR');
      });

    return (
      <motion.div
        key={`cat-items-${categoryId}`}
        initial={{ opacity: 0, x: 24, scale: 0.99 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: -16, scale: 0.99 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-3 will-change-transform"
      >
        {/* Category Detail Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-gray-100 dark:border-gray-800/80">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveCategoryId(null)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-extrabold shadow-md shadow-[#16A36A]/25 ring-2 ring-[#16A36A]/20 transition active:scale-95 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 sm:w-[1.125rem] sm:h-[1.125rem] stroke-[2.75]" />
              <span>Voltar às Categorias</span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: `${catDef.color}20`, color: catDef.color }}
              >
                <CategoryIcon name={catDef.iconName} className="w-4 h-4" />
              </div>

              <div className="min-w-0">
                <h4 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white leading-tight break-words">
                  {catDef.name}
                </h4>
                <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                  {categoryItems.length} itens • ★ {categoryFavCount} favoritos
                </span>
              </div>
            </div>
          </div>

          {categoryFavCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyCategoryFavs(!onlyCategoryFavs)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition shrink-0 ${
                onlyCategoryFavs
                  ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
                  : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyCategoryFavs ? 'fill-white' : 'fill-amber-400'}`} />
              <span>Só Favoritos ({categoryFavCount})</span>
            </button>
          )}
        </div>

        {/* Hint bar */}
        <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 px-0.5">
          <span className="flex items-center gap-1">
            <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
            <span>Toque na estrela para adicionar aos favoritos</span>
          </span>
          {onAddItemToList && (
            <span className="hidden sm:inline text-[#16A36A] font-semibold">
              + adiciona direto na lista
            </span>
          )}
        </div>

        {/* Optional Quick Create Item in Category */}
        {onAddCustomItem && (
          <form onSubmit={handleCreateCustomInCategory} className="flex items-center gap-1.5">
            <input
              type="text"
              value={customItemInput}
              onChange={e => setCustomItemInput(e.target.value)}
              placeholder={
                mode === 'catalog'
                  ? `Novo produto em ${catDef.name} (já salva nos favoritos)...`
                  : `Digitar outro item em ${catDef.name}...`
              }
              className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
            {mode === 'picker' && (
              <button
                type="button"
                onClick={() => setStarNewCustomItem(!starNewCustomItem)}
                className={`p-2 rounded-xl border transition shrink-0 ${
                  starNewCustomItem
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-500'
                    : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400'
                }`}
                title={starNewCustomItem ? 'Também salvar nos favoritos' : 'Não salvar nos favoritos'}
              >
                <Star className={`w-4 h-4 ${starNewCustomItem ? 'fill-amber-400' : ''}`} />
              </button>
            )}
            <button
              type="submit"
              disabled={!customItemInput.trim()}
              className="px-3 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 transition active:scale-95 shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>{mode === 'catalog' ? 'Salvar' : 'Add'}</span>
            </button>
          </form>
        )}

        {/* Optimized Category Items List */}
        {displayedItems.length === 0 ? (
          <div className="py-6 text-center rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-dashed border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Nenhum produto encontrado nesta categoria.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-1.5 ${
              compact
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
            }`}
          >
            {displayedItems.map(item => {
              const inList = existingItems.find(
                i => normalizeItemName(i.name) === normalizeItemName(item.name)
              );

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (onSelectItemForDetails) {
                      onSelectItemForDetails(item);
                    } else if (onAddItemToList) {
                      onAddItemToList(item);
                    } else {
                      soundService.playAddSound();
                      onToggleFavorite(item);
                    }
                  }}
                  className={`px-3 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 transition cursor-pointer group ${
                    inList
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-[#16A36A]/45'
                      : item.isFavorite
                      ? 'bg-amber-50/40 dark:bg-amber-950/15 border-amber-200/70 dark:border-amber-800/40 hover:border-[#16A36A]/50'
                      : 'bg-white dark:bg-[#1D2521] border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/50'
                  }`}
                >
                  <div className="min-w-[8rem] flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white group-hover:text-[#16A36A] break-words leading-snug">
                        {item.name}
                      </span>
                      {inList && (
                        <span className="text-[10px] font-extrabold text-[#16A36A] bg-[#16A36A]/15 px-1.5 py-0.5 rounded-md shrink-0">
                          {inList.quantity} {inList.unit}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-400 block leading-snug break-words">
                      {item.subcategory} • {item.defaultUnit}
                      {mode === 'catalog' && item.defaultPrice
                        ? ` • R$ ${item.defaultPrice.toFixed(2)}`
                        : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Edit Catalog Item Button */}
                    {onEditCatalogItem && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onEditCatalogItem(item);
                        }}
                        className="p-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 hover:text-[#16A36A] hover:border-[#16A36A]/50 transition active:scale-90 cursor-pointer"
                        title="Editar nome ou categoria do item"
                        aria-label="Editar item"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Favorite Toggle Button */}
                    <button
                      type="button"
                      onClick={e => handleToggleFav(e, item)}
                      className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition active:scale-90 ${
                        item.isFavorite
                          ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400'
                          : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:text-amber-500 hover:border-amber-300'
                      }`}
                      title={item.isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          item.isFavorite ? 'fill-amber-400 text-amber-500' : ''
                        }`}
                      />
                      {mode === 'catalog' && (
                        <span className="hidden xs:inline">
                          {item.isFavorite ? 'Favorito' : 'Favoritar'}
                        </span>
                      )}
                    </button>

                    {/* 1-Tap Add to List Button */}
                    {onAddItemToList && (
                      <button
                        type="button"
                        onClick={e => handleAddToList(e, item)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition active:scale-90 shadow-2xs ${
                          inList
                            ? 'bg-[#16A36A] text-white hover:bg-[#128958]'
                            : 'bg-[#16A36A]/10 text-[#16A36A] hover:bg-[#16A36A] hover:text-white'
                        }`}
                        title="Adicionar à lista"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>{inList ? '+1' : 'Add'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    );
  };

  // VIEW A: COMPACT CATEGORY CARDS + UPFRONT FAVORITES (in picker mode)
  return (
    <>
    <AnimatePresence mode="wait" initial={false}>
      {activeCategoryId ? (
        renderOpenedCategory(activeCategoryId)
      ) : (
    <motion.div
      key="cat-cards-grid"
      initial={{ opacity: 0, x: -18, scale: 0.99 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 18, scale: 0.99 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-3.5 will-change-transform"
    >
      {/* Compact Category Cards Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-gray-800 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#16A36A]" />
            <span>
              {mode === 'catalog'
                ? 'Categorias (A–Z) — Toque para Favoritar'
                : 'Categorias (A–Z) — Toque para ver itens e favoritar'}
            </span>
          </span>

          {mode === 'picker' &&
            categoriesWithFavorites.length > 0 &&
            sortedCategories.length > categoriesWithFavorites.length && (
              <button
                type="button"
                onClick={() => setShowAllCategories(!showAllCategories)}
                className="text-[11px] font-bold text-[#16A36A] hover:underline shrink-0"
              >
                {showAllCategories ? 'Só com favoritos' : `Ver todas (${sortedCategories.length})`}
              </button>
            )}
        </div>

        <div
          className={`grid gap-2 ${
            compact
              ? 'grid-cols-2 sm:grid-cols-3'
              : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'
          }`}
        >
          {categoriesToRender.map(cat => {
            const catItems = catalogItems.filter(c => c.category === cat.id);
            const catFavCount = catItems.filter(c => c.isFavorite).length;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className="p-2 sm:p-2.5 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-200/80 dark:border-gray-800 hover:border-[#16A36A]/60 hover:bg-[#16A36A]/[0.03] shadow-2xs hover:shadow-xs transition active:scale-[0.98] flex items-center gap-2 text-left group"
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition group-hover:scale-105"
                  style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                >
                  <CategoryIcon name={cat.iconName} className="w-4 h-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <span className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-[#16A36A] block leading-snug break-words transition">
                    {cat.name}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5 text-[10px]">
                    <span className="text-gray-400">{catItems.length} itens</span>
                    {catFavCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-extrabold">
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500 shrink-0" />
                        {catFavCount}
                      </span>
                    )}
                  </div>
                </div>

                <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#16A36A] shrink-0 transition" />
              </button>
            );
          })}

          {/* Compact "+ Outras categorias" card when collapsed in picker mode */}
          {mode === 'picker' &&
            !showAllCategories &&
            categoriesWithFavorites.length > 0 &&
            sortedCategories.length > categoriesWithFavorites.length && (
              <button
                type="button"
                onClick={() => setShowAllCategories(true)}
                className="p-2 sm:p-2.5 rounded-2xl bg-gray-50/80 dark:bg-gray-800/40 border border-dashed border-gray-300 dark:border-gray-700 hover:border-[#16A36A] text-gray-600 dark:text-gray-300 hover:text-[#16A36A] transition active:scale-[0.98] flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>
                  Outras ({sortedCategories.length - categoriesWithFavorites.length})
                </span>
              </button>
            )}

          {/* Create New Custom Category Card */}
          <button
            type="button"
            onClick={() => setIsNewCatModalOpen(true)}
            className="p-2 sm:p-2.5 rounded-2xl bg-[#16A36A]/5 hover:bg-[#16A36A]/12 border border-dashed border-[#16A36A]/50 text-[#16A36A] transition active:scale-[0.98] flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <FolderPlus className="w-4 h-4 shrink-0" />
            <span>Nova Categoria</span>
          </button>
        </div>
      </div>

      {/* UPFRONT FAVORITES QUICK-ADD SHELF (Shown directly in picker mode) */}
      {mode === 'picker' && onAddItemToList && (
        <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 rounded-2xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
              <span>Seus Favoritos ({userFavorites.length})</span>
            </span>

            {onBatchAddFavorites && userFavorites.length > 0 && (
              <button
                type="button"
                onClick={onBatchAddFavorites}
                disabled={remainingFavoritesCount === 0}
                className="flex items-center gap-1 text-[11px] font-bold text-[#16A36A] hover:text-[#128958] bg-[#16A36A]/10 hover:bg-[#16A36A]/20 px-2.5 py-1 rounded-xl transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none shrink-0"
              >
                {remainingFavoritesCount === 0 ? (
                  <>
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>Todos na lista</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3 h-3 fill-[#16A36A]" />
                    <span>Add Todos ({remainingFavoritesCount})</span>
                  </>
                )}
              </button>
            )}
          </div>

          {userFavorites.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400 py-1.5 text-center">
              Toque em uma categoria acima e clique na ⭐ para adicionar itens aos favoritos.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {userFavorites.map(fav => {
                const inList = existingItems.find(
                  i => normalizeItemName(i.name) === normalizeItemName(fav.name)
                );

                return (
                  <button
                    key={fav.id}
                    type="button"
                    onClick={() => onAddItemToList(fav)}
                    className={`p-2 rounded-xl border text-left transition group active:scale-95 flex items-center justify-between gap-1.5 shadow-2xs ${
                      inList
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-[#16A36A]/50'
                        : 'bg-white dark:bg-[#1D2521] hover:bg-[#16A36A]/10 border-amber-100 dark:border-gray-800 hover:border-[#16A36A]/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-500 shrink-0" />
                        <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block truncate group-hover:text-[#16A36A]">
                          {fav.name}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400 block truncate">
                        {fav.defaultUnit}
                        {inList ? ` • +${inList.quantity}` : ''}
                      </span>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition ${
                        inList
                          ? 'bg-[#16A36A] text-white'
                          : 'bg-[#16A36A]/10 text-[#16A36A] group-hover:bg-[#16A36A] group-hover:text-white'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </motion.div>
      )}
    </AnimatePresence>

      {/* Create Custom Category Modal (rendered OUTSIDE AnimatePresence so mode="wait" never blocks it) */}
      {typeof document !== 'undefined' &&
        isNewCatModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => setIsNewCatModalOpen(false)}
          >
            <div
              className="w-full max-w-sm bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center">
                    <FolderPlus className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                    Nova Categoria
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNewCatModalOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Nome da categoria
                  </label>
                  <input
                    type="text"
                    value={newCatName}
                    onChange={e => {
                      setNewCatName(e.target.value);
                      if (newCatError) setNewCatError(null);
                    }}
                    placeholder="Ex: Churrasco, Suplementos, Farmácia..."
                    maxLength={40}
                    autoFocus
                    className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                  />
                  {newCatError && (
                    <p className="text-[11px] font-bold text-[#E05252] mt-1">
                      {newCatError}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Cor
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CUSTOM_CATEGORY_COLORS.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewCatColor(color)}
                        className={`w-7 h-7 rounded-full transition cursor-pointer ${
                          newCatColor === color ? 'ring-2 ring-offset-2 ring-gray-900 dark:ring-white scale-110' : ''
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`Selecionar cor ${color}`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Ícone
                  </span>
                  <div className="grid grid-cols-6 gap-1.5">
                    {CUSTOM_CATEGORY_ICONS.map(icon => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setNewCatIcon(icon)}
                        className={`p-2 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                          newCatIcon === icon
                            ? 'border-[#16A36A] bg-[#16A36A]/15 text-[#16A36A]'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500'
                        }`}
                      >
                        <CategoryIcon name={icon} className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsNewCatModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!newCatName.trim()}
                    className="px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Criar Categoria</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
