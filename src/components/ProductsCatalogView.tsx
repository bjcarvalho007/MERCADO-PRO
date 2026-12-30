import React, { useState, useEffect } from 'react';
import { CatalogItem, ShoppingList } from '../types';
import { getCategoryById } from '../data/categories';
import { CategoryIcon } from './CategoryIcon';
import { CategoryCardsBrowser } from './CategoryCardsBrowser';
import { EditItemModal } from './EditItemModal';
import { storageService, normalizeItemName } from '../services/storage';
import { soundService } from '../services/audio';
import {
  Search,
  Star,
  Plus,
  Check,
  ArrowLeft,
  ListPlus,
  X,
  Edit3,
} from 'lucide-react';

interface ProductsCatalogViewProps {
  lists: ShoppingList[];
  onAddProductToList: (listId: string, item: CatalogItem, qty?: number) => void;
  onBatchAddFavorites: (listId: string, favorites: CatalogItem[]) => void;
}

export const ProductsCatalogView: React.FC<ProductsCatalogViewProps> = ({
  lists,
  onAddProductToList,
  onBatchAddFavorites,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() => {
    return storageService.getCustomCatalog();
  });

  useEffect(() => {
    setCatalogItems(storageService.getCustomCatalog());
    const unsub = storageService.subscribeCatalog(() => {
      setCatalogItems([...storageService.getCustomCatalog()]);
    });
    return unsub;
  }, []);

  const [targetListId, setTargetListId] = useState<string>(() => {
    const active = lists.find(l => l.status === 'active');
    return active ? active.id : (lists[0]?.id || '');
  });

  const [addedToast, setAddedToast] = useState<string | null>(null);
  const [editingCatalogItem, setEditingCatalogItem] = useState<CatalogItem | null>(null);

  const activeLists = lists.filter(l => l.status === 'active');
  const targetList = lists.find(l => l.id === targetListId);

  const showToast = (msg: string) => {
    setAddedToast(msg);
    setTimeout(() => setAddedToast(null), 2000);
  };

  // Toggle favorite
  const handleToggleFavorite = (item: CatalogItem) => {
    const willBeFav = !item.isFavorite;
    storageService.toggleFavoriteCatalogItem(item.id);
    setCatalogItems([...storageService.getCustomCatalog()]);
    showToast(
      willBeFav
        ? `★ "${item.name}" adicionado aos favoritos!`
        : `"${item.name}" removido dos favoritos`
    );
  };

  const handleAddDirect = (item: CatalogItem) => {
    if (!targetListId) return;
    const existing = targetList?.items.find(
      i => normalizeItemName(i.name) === normalizeItemName(item.name)
    );
    soundService.playAddSound();
    onAddProductToList(targetListId, item, 1);
    showToast(
      existing
        ? `"${item.name}" já estava na lista — quantidade atualizada!`
        : `"${item.name}" adicionado à lista!`
    );
  };

  const handleCreateCustomItem = (name: string, categoryId: string, alsoFavorite = true) => {
    const created = storageService.addCustomCatalogItem({
      name,
      category: categoryId,
      subcategory: 'Personalizado',
      defaultUnit: categoryId === 'hortifruti' || categoryId.includes('carnes') ? 'kg' : 'un',
      isFavorite: alsoFavorite,
    });
    setCatalogItems([...storageService.getCustomCatalog()]);
    showToast(`★ "${created.name}" salvo nos favoritos!`);
  };

  const handleBatchAddFavs = () => {
    if (!targetListId) return;
    const favs = catalogItems.filter(
      c =>
        c.isFavorite &&
        !targetList?.items.some(
          i => normalizeItemName(i.name) === normalizeItemName(c.name)
        )
    );
    if (favs.length === 0) {
      showToast('Todos os favoritos já estão na lista selecionada!');
      return;
    }
    soundService.playAddSound();
    onBatchAddFavorites(targetListId, favs);
    showToast(`${favs.length} favoritos adicionados à lista!`);
  };

  const trimmedSearch = searchTerm.trim().toLowerCase();
  const isShowingSearchOrFavFilter = Boolean(trimmedSearch) || onlyFavorites;

  // Filter items when searching or viewing favorites filter
  const filtered = isShowingSearchOrFavFilter
    ? catalogItems
        .filter(item => {
          if (onlyFavorites && !item.isFavorite) return false;
          if (!trimmedSearch) return true;
          return (
            item.name.toLowerCase().includes(trimmedSearch) ||
            item.subcategory.toLowerCase().includes(trimmedSearch) ||
            item.category.toLowerCase().includes(trimmedSearch)
          );
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }))
    : [];

  const favoritesCount = catalogItems.filter(c => c.isFavorite).length;

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Produtos & Favoritos
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Toque em uma categoria para abrir os itens e marcar seus favoritos
          </p>
        </div>

        {activeLists.length > 0 && (
          <div className="flex items-center gap-2 bg-white dark:bg-[#1D2521] p-1.5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-xs">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 pl-2">
              Adicionar em:
            </span>
            <select
              value={targetListId}
              onChange={e => setTargetListId(e.target.value)}
              className="py-1 px-2.5 bg-gray-50 dark:bg-gray-800 border-none rounded-xl text-xs font-bold text-[#16A36A] focus:outline-hidden"
            >
              {activeLists.map(l => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {addedToast && (
        <div className="px-4 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-semibold flex items-center gap-2 shadow-xs animate-in fade-in">
          <Check className="w-4 h-4" />
          <span>{addedToast}</span>
        </div>
      )}

      {/* Batch Favorite Actions Banner */}
      <div className="p-3.5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-transparent border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 fill-amber-500" />
          </div>
          <div>
            <h4 className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white">
              Produtos Favoritos ({favoritesCount})
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Favoritos ficam disponíveis logo de cara nas suas listas e no Modo Supermercado
            </p>
          </div>
        </div>

        {activeLists.length > 0 && favoritesCount > 0 && (
          <button
            type="button"
            onClick={handleBatchAddFavs}
            className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold text-xs shadow-xs transition shrink-0"
          >
            <ListPlus className="w-4 h-4" />
            <span>Adicionar Todos na Lista</span>
          </button>
        )}
      </div>

      {/* Search Bar & Favorite Filter Toggle */}
      <div className="flex flex-wrap sm:flex-nowrap gap-2">
        <div className="relative flex-1 min-w-[12rem]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar produto por nome..."
            className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-2xl text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setOnlyFavorites(!onlyFavorites);
            setSelectedCategoryId(null);
          }}
          className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition shrink-0 ${
            onlyFavorites
              ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
              : 'bg-white dark:bg-[#1D2521] border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-white' : 'fill-amber-400 text-amber-500'}`} />
          <span>Favoritos ({favoritesCount})</span>
        </button>
      </div>

      {/* Main Browser: Search/Favorites Results OR Compact Category Cards -> Category Items */}
      {isShowingSearchOrFavFilter ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200">
              {onlyFavorites && !trimmedSearch
                ? `Seus Produtos Favoritos (${filtered.length})`
                : `Resultados encontrados (${filtered.length})`}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setOnlyFavorites(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-extrabold shadow-md shadow-[#16A36A]/25 ring-2 ring-[#16A36A]/20 transition active:scale-95 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 sm:w-[1.125rem] sm:h-[1.125rem] stroke-[2.75]" />
              <span>Voltar às Categorias</span>
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="py-10 text-center rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Nenhum produto encontrado.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-1.5">
              {filtered.map(item => {
                const cat = getCategoryById(item.category);
                const inList = targetList?.items.find(
                  i => normalizeItemName(i.name) === normalizeItemName(item.name)
                );

                return (
                  <div
                    key={item.id}
                    onClick={() => (targetListId ? handleAddDirect(item) : handleToggleFavorite(item))}
                    className={`px-3 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 transition cursor-pointer group ${
                      inList
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-[#16A36A]/45'
                        : item.isFavorite
                        ? 'bg-amber-50/40 dark:bg-amber-950/15 border-amber-200/70 dark:border-amber-800/40'
                        : 'bg-white dark:bg-[#1D2521] border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${cat.color}18`, color: cat.color }}
                      >
                        <CategoryIcon name={cat.iconName} className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate group-hover:text-[#16A36A]">
                            {item.name}
                          </span>
                          {inList && (
                            <span className="text-[10px] font-extrabold text-[#16A36A] bg-[#16A36A]/15 px-1.5 py-0.2 rounded-md shrink-0">
                              {inList.quantity} {inList.unit}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-400 block truncate">
                          {cat.name} • {item.defaultUnit}
                          {item.defaultPrice ? ` • R$ ${item.defaultPrice.toFixed(2)}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setEditingCatalogItem(item);
                        }}
                        className="p-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 hover:text-[#16A36A] hover:border-[#16A36A]/50 transition active:scale-90 cursor-pointer"
                        title="Editar nome ou categoria do item"
                        aria-label="Editar item"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          soundService.playAddSound();
                          handleToggleFavorite(item);
                        }}
                        className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition active:scale-90 ${
                          item.isFavorite
                            ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400'
                            : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:text-amber-500'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${item.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`} />
                        <span className="hidden xs:inline">
                          {item.isFavorite ? 'Favorito' : 'Favoritar'}
                        </span>
                      </button>

                      {targetListId && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleAddDirect(item);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition active:scale-90 ${
                            inList
                              ? 'bg-[#16A36A] text-white'
                              : 'bg-[#16A36A]/10 text-[#16A36A] hover:bg-[#16A36A] hover:text-white'
                          }`}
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
        </div>
      ) : (
        <div data-tour="catalog-categories">
          <CategoryCardsBrowser
            catalogItems={catalogItems}
            existingItems={targetList?.items || []}
            mode="catalog"
            selectedCategoryId={selectedCategoryId}
            onSelectCategoryChange={setSelectedCategoryId}
            onToggleFavorite={handleToggleFavorite}
            onAddItemToList={targetListId ? handleAddDirect : undefined}
            onAddCustomItem={handleCreateCustomItem}
            onEditCatalogItem={item => setEditingCatalogItem(item)}
          />
        </div>
      )}

      {/* Edit Catalog Item Modal */}
      <EditItemModal
        isOpen={Boolean(editingCatalogItem)}
        item={
          editingCatalogItem
            ? {
                id: editingCatalogItem.id,
                name: editingCatalogItem.name,
                category: editingCatalogItem.category,
                unit: editingCatalogItem.defaultUnit,
              }
            : null
        }
        mode="catalog"
        onClose={() => setEditingCatalogItem(null)}
        onSave={(id, updates) => {
          const updated = storageService.updateCatalogItem(id, {
            name: updates.name,
            category: updates.category,
            defaultUnit: updates.unit,
          });
          if (updated) {
            setCatalogItems([...storageService.getCustomCatalog()]);
            soundService.playSuccessSound();
            showToast(`"${updated.name}" atualizado!`);
          }
        }}
      />
    </div>
  );
};
