import { 
  ShoppingList, 
  ListItem, 
  UserProfile, 
  ShoppingHistoryRecord, 
  ActivityLogItem, 
  CatalogItem,
  SyncState 
} from '../types';
import { INITIAL_CATALOG } from '../data/catalog';
import { getStoredThemePreference } from './theme';

const STORAGE_KEYS = {
  USER_PROFILE: 'mercadopro_user_profile',
  LISTS: 'mercadopro_lists',
  HISTORY: 'mercadopro_history',
  CUSTOM_CATALOG: 'mercadopro_custom_catalog',
  ACTIVITY_LOG: 'mercadopro_activity_log',
  SYNC_QUEUE: 'mercadopro_sync_queue',
};

export const DEFAULT_USER: UserProfile = {
  id: 'usr_me',
  name: '', // Inicia limpo sem nome pré-definido
  email: '',
  avatar: 'avatar_cart', // Ícone pré-criado animado por padrão
  theme: 'light',
  fontSize: 'normal',
  defaultUnit: 'un',
  notificationsEnabled: true,
  soundEnabled: true,
  soundTheme: 'classic',
  budgetAlert50: true,
  budgetAlert75: true,
  budgetAlert90: true,
  budgetAlert100: true,
};

export const INITIAL_DEMO_LIST: ShoppingList = {
  id: 'list_demo_01',
  name: 'Compra do Mês — Família',
  ownerId: 'usr_me',
  ownerName: 'Ana Silva',
  date: new Date().toISOString().split('T')[0],
  budget: 650.00,
  targetGoal: 600.00,
  maxLimit: 700.00,
  notes: 'Aproveitar promoções de hortifruti na quarta-feira.',
  status: 'active',
  isShared: true,
  inviteCode: 'MP-7892',
  members: [
    {
      id: 'usr_me',
      name: 'Ana Silva',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      role: 'owner',
      joinedAt: Date.now() - 86400000 * 2,
    },
    {
      id: 'usr_bruno',
      name: 'Bruno Ramos',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      role: 'editor',
      joinedAt: Date.now() - 86400000,
    }
  ],
  items: [
    {
      id: 'item_1',
      listId: 'list_demo_01',
      name: 'Arroz branco (5kg)',
      category: 'mercearia',
      quantity: 1,
      unit: 'pct',
      unitPrice: 28.90,
      isBought: true,
      addedBy: { name: 'Ana Silva', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', isCurrentUser: true },
      boughtBy: { name: 'Ana Silva', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
      createdAt: Date.now() - 3600000 * 5,
      updatedAt: Date.now() - 1800000,
    },
    {
      id: 'item_2',
      listId: 'list_demo_01',
      name: 'Feijão carioca (1kg)',
      category: 'mercearia',
      quantity: 2,
      unit: 'pct',
      unitPrice: 8.50,
      isBought: true,
      addedBy: { name: 'Ana Silva', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', isCurrentUser: true },
      boughtBy: { name: 'Ana Silva', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
      createdAt: Date.now() - 3600000 * 5,
      updatedAt: Date.now() - 1200000,
    },
    {
      id: 'item_3',
      listId: 'list_demo_01',
      name: 'Leite integral',
      category: 'frios_laticinios',
      quantity: 6,
      unit: 'l',
      unitPrice: 4.99,
      isBought: false,
      addedBy: { name: 'Bruno Ramos', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' },
      createdAt: Date.now() - 3600000 * 4,
      updatedAt: Date.now() - 3600000 * 4,
    },
    {
      id: 'item_4',
      listId: 'list_demo_01',
      name: 'Picanha',
      category: 'carnes_bovinas',
      quantity: 1.5,
      unit: 'kg',
      unitPrice: 69.90,
      note: 'Peça macia para o fim de semana',
      isBought: false,
      addedBy: { name: 'Bruno Ramos', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' },
      createdAt: Date.now() - 3600000 * 3,
      updatedAt: Date.now() - 3600000 * 3,
    },
    {
      id: 'item_5',
      listId: 'list_demo_01',
      name: 'Tomate',
      category: 'hortifruti',
      quantity: 1.2,
      unit: 'kg',
      unitPrice: 7.90,
      isBought: false,
      addedBy: { name: 'Ana Silva', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', isCurrentUser: true },
      createdAt: Date.now() - 3600000 * 2,
      updatedAt: Date.now() - 3600000 * 2,
    },
    {
      id: 'item_6',
      listId: 'list_demo_01',
      name: 'Detergente líquido',
      category: 'limpeza_domestica',
      quantity: 3,
      unit: 'un',
      unitPrice: 2.79,
      isBought: false,
      addedBy: { name: 'Ana Silva', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', isCurrentUser: true },
      createdAt: Date.now() - 3600000,
      updatedAt: Date.now() - 3600000,
    },
    {
      id: 'item_7',
      listId: 'list_demo_01',
      name: 'Sabão em pó (1kg ou 2kg)',
      category: 'limpeza_domestica',
      quantity: 1,
      unit: 'cx',
      unitPrice: 18.90,
      isBought: false,
      addedBy: { name: 'Bruno Ramos', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' },
      createdAt: Date.now() - 1800000,
      updatedAt: Date.now() - 1800000,
    },
    {
      id: 'item_8',
      listId: 'list_demo_01',
      name: 'Queijo mussarela fatiado',
      category: 'frios_laticinios',
      quantity: 300,
      unit: 'g',
      isBought: false, // item without price intentionally to demo no-price handling
      addedBy: { name: 'Ana Silva', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', isCurrentUser: true },
      createdAt: Date.now() - 900000,
      updatedAt: Date.now() - 900000,
    }
  ],
  createdAt: Date.now() - 86400000 * 2,
  updatedAt: Date.now() - 900000,
};

export const INITIAL_DEMO_HISTORY: ShoppingHistoryRecord[] = [
  {
    id: 'hist_01',
    listId: 'list_prev_01',
    name: 'Feira & Hortifruti Semanal',
    date: new Date(Date.now() - 86400000 * 7).toISOString().split('T')[0],
    totalEstimated: 148.50,
    totalPaid: 142.20,
    itemCount: 9,
    boughtItemCount: 9,
    participants: ['Ana Silva', 'Bruno Ramos'],
    items: [
      { id: 'h1', listId: 'list_prev_01', name: 'Banana', category: 'hortifruti', quantity: 2, unit: 'kg', unitPrice: 6.50, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h2', listId: 'list_prev_01', name: 'Tomate', category: 'hortifruti', quantity: 1.5, unit: 'kg', unitPrice: 7.90, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h3', listId: 'list_prev_01', name: 'Batata', category: 'hortifruti', quantity: 2, unit: 'kg', unitPrice: 5.50, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h4', listId: 'list_prev_01', name: 'Alface', category: 'hortifruti', quantity: 2, unit: 'un', unitPrice: 3.50, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h5', listId: 'list_prev_01', name: 'Cheiro-verde', category: 'hortifruti', quantity: 1, unit: 'maço', unitPrice: 2.90, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h6', listId: 'list_prev_01', name: 'Ovos brancos', category: 'frios_laticinios', quantity: 1, unit: 'dz', unitPrice: 12.00, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h7', listId: 'list_prev_01', name: 'Melancia inteira', category: 'hortifruti', quantity: 1, unit: 'un', unitPrice: 18.00, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h8', listId: 'list_prev_01', name: 'Cenoura', category: 'hortifruti', quantity: 1, unit: 'kg', unitPrice: 6.00, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
      { id: 'h9', listId: 'list_prev_01', name: 'Alho a granel', category: 'hortifruti', quantity: 0.3, unit: 'kg', unitPrice: 28.00, isBought: true, addedBy: { name: 'Ana Silva', avatar: '' }, createdAt: 0, updatedAt: 0 },
    ],
    completedAt: Date.now() - 86400000 * 7,
  },
  {
    id: 'hist_02',
    listId: 'list_prev_02',
    name: 'Churrasco de Domingo',
    date: new Date(Date.now() - 86400000 * 14).toISOString().split('T')[0],
    totalEstimated: 320.00,
    totalPaid: 308.90,
    itemCount: 8,
    boughtItemCount: 8,
    participants: ['Ana Silva', 'Bruno Ramos'],
    items: [],
    completedAt: Date.now() - 86400000 * 14,
  }
];

export const normalizeItemName = (name: string): string =>
  name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

const deduplicateListItems = (items: ListItem[]): { items: ListItem[]; changed: boolean } => {
  const seen = new Map<string, number>();
  const result: ListItem[] = [];
  let changed = false;

  for (const item of items) {
    const key = normalizeItemName(item.name);
    const existingIdx = seen.get(key);
    if (existingIdx !== undefined) {
      changed = true;
      const existing = result[existingIdx];
      result[existingIdx] = {
        ...existing,
        quantity: Math.round((existing.quantity + (item.quantity || 1)) * 10) / 10,
        unitPrice: existing.unitPrice ?? item.unitPrice,
        isBought: existing.isBought || item.isBought,
        note: existing.note || item.note,
      };
    } else {
      seen.set(key, result.length);
      result.push(item);
    }
  }

  return { items: result, changed };
};

class StorageService {
  private memoryCache: {
    user?: UserProfile;
    lists?: ShoppingList[];
    history?: ShoppingHistoryRecord[];
    catalog?: CatalogItem[];
    activityLogs?: ActivityLogItem[];
  } = {};

  // Safe localStorage helper
  private getItem<T>(key: string, defaultValue: T): T {
    try {
      if (typeof window === 'undefined') return defaultValue;
      const data = localStorage.getItem(key);
      if (!data) return defaultValue;
      return JSON.parse(data) as T;
    } catch {
      return defaultValue;
    }
  }

  private setItem<T>(key: string, value: T): void {
    try {
      if (typeof window === 'undefined') return;
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Quota exceeded or private browsing
    }
  }

  // USER PROFILE
  public getUserProfile(): UserProfile {
    if (!this.memoryCache.user) {
      const stored = this.getItem<UserProfile>(STORAGE_KEYS.USER_PROFILE, DEFAULT_USER);
      if (stored && (stored.name === 'Ana Silva' || stored.avatar.includes('photo-1494790108377'))) {
        stored.name = '';
        stored.email = '';
        stored.avatar = 'avatar_cart';
        this.setItem(STORAGE_KEYS.USER_PROFILE, stored);
      }
      const explicitTheme = getStoredThemePreference();
      if (stored) {
        if (explicitTheme) {
          stored.theme = explicitTheme;
        } else if (!stored.theme || stored.theme === 'system') {
          stored.theme = 'light';
        }
      }
      this.memoryCache.user = stored;
    }
    return this.memoryCache.user;
  }

  public saveUserProfile(profile: UserProfile): void {
    this.memoryCache.user = profile;
    this.setItem(STORAGE_KEYS.USER_PROFILE, profile);
  }

  // SHOPPING LISTS
  public getLists(): ShoppingList[] {
    if (!this.memoryCache.lists) {
      const stored = this.getItem<ShoppingList[] | null>(STORAGE_KEYS.LISTS, null);
      if (!stored) {
        this.memoryCache.lists = [];
        this.setItem(STORAGE_KEYS.LISTS, []);
      } else {
        // Purge any pre-existing demo list and merge any duplicate items by name
        let anyChanged = false;
        const cleaned = stored
          .filter(l => l.id !== 'list_demo_01')
          .map(l => {
            const { items: deduped, changed } = deduplicateListItems(l.items || []);
            if (changed) anyChanged = true;
            return changed ? { ...l, items: deduped } : l;
          });
        this.memoryCache.lists = cleaned;
        if (cleaned.length !== stored.length || anyChanged) {
          this.setItem(STORAGE_KEYS.LISTS, cleaned);
        }
      }
    }
    return this.memoryCache.lists;
  }

  public saveLists(lists: ShoppingList[]): void {
    this.memoryCache.lists = lists;
    this.setItem(STORAGE_KEYS.LISTS, lists);
  }

  public getListById(id: string): ShoppingList | undefined {
    return this.getLists().find(l => l.id === id);
  }

  public createList(listData: Partial<ShoppingList>): ShoppingList {
    const lists = this.getLists();
    const user = this.getUserProfile();
    const now = Date.now();
    
    // Generate clean invite code like MP-4892
    const randomCode = 'MP-' + Math.floor(1000 + Math.random() * 9000);

    const effectiveOwnerId = listData.ownerId || user.id;
    const newList: ShoppingList = {
      id: 'list_' + now + '_' + Math.random().toString(36).substring(2, 6),
      name: listData.name?.trim() || 'Nova Lista',
      ownerId: effectiveOwnerId,
      ownerName: listData.ownerName || user.name,
      date: listData.date || new Date().toISOString().split('T')[0],
      budget: listData.budget || undefined,
      targetGoal: listData.targetGoal || undefined,
      maxLimit: listData.maxLimit || undefined,
      notes: listData.notes?.trim() || '',
      status: 'active',
      isShared: listData.isShared || false,
      inviteCode: randomCode,
      memberIds: listData.memberIds && listData.memberIds.length > 0 ? listData.memberIds : [effectiveOwnerId],
      members:
        listData.members && listData.members.length > 0
          ? listData.members
          : [
              {
                id: effectiveOwnerId,
                name: user.name,
                avatar: user.avatar,
                role: 'owner',
                joinedAt: now,
              },
            ],
      recentActivity: listData.recentActivity || [],
      items: deduplicateListItems(listData.items || []).items,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newList, ...lists];
    this.saveLists(updated);

    this.logActivity(newList.id, user.name, user.avatar, 'join_list', `Criou a lista "${newList.name}"`);
    return newList;
  }

  public updateList(id: string, updates: Partial<ShoppingList>): ShoppingList | null {
    const lists = this.getLists();
    const index = lists.findIndex(l => l.id === id);
    if (index === -1) return null;

    const current = lists[index];
    const updatedList: ShoppingList = {
      ...current,
      ...updates,
      updatedAt: Date.now(),
    };

    lists[index] = updatedList;
    this.saveLists([...lists]);
    return updatedList;
  }

  public deleteList(id: string): boolean {
    const lists = this.getLists();
    const filtered = lists.filter(l => l.id !== id);
    if (filtered.length !== lists.length) {
      this.saveLists(filtered);
      return true;
    }
    return false;
  }

  public duplicateList(id: string): ShoppingList | null {
    const original = this.getListById(id);
    if (!original) return null;

    const user = this.getUserProfile();
    const duplicatedItems: ListItem[] = original.items.map(item => ({
      ...item,
      id: 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      isBought: false,
      boughtBy: undefined,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }));

    return this.createList({
      name: `${original.name} (Cópia)`,
      budget: original.budget,
      targetGoal: original.targetGoal,
      maxLimit: original.maxLimit,
      notes: original.notes,
      items: duplicatedItems,
      isShared: original.isShared,
    });
  }

  // ITEMS INSIDE LIST (strict deduplication: never allow repeated items in the same list)
  public addItemToList(listId: string, itemData: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'>): ListItem | null {
    const list = this.getListById(listId);
    if (!list) return null;

    const now = Date.now();
    const userProfile = this.getUserProfile();
    const effectiveAddedBy = itemData.addedBy || {
      name: userProfile.name || 'Você',
      avatar: userProfile.avatar || 'avatar_cart',
      isCurrentUser: true,
    };

    const incomingKey = normalizeItemName(itemData.name);
    const existingIdx = list.items.findIndex(i => normalizeItemName(i.name) === incomingKey);

    if (existingIdx !== -1) {
      const existing = list.items[existingIdx];
      const addedQty = itemData.quantity || 1;
      const mergedItem: ListItem = {
        ...existing,
        quantity: Math.round((existing.quantity + addedQty) * 10) / 10,
        unitPrice: existing.unitPrice ?? itemData.unitPrice,
        note: existing.note || itemData.note,
        updatedAt: now,
      };
      const updatedItems = [...list.items];
      updatedItems[existingIdx] = mergedItem;
      this.updateList(listId, { items: updatedItems });

      this.logActivity(
        listId,
        effectiveAddedBy.name,
        effectiveAddedBy.avatar,
        'add_item',
        `Atualizou "${mergedItem.name}" (${mergedItem.quantity} ${mergedItem.unit})`
      );

      return mergedItem;
    }

    const newItem: ListItem = {
      ...itemData,
      name: itemData.name.trim(),
      id: 'item_' + now + '_' + Math.random().toString(36).substring(2, 6),
      listId,
      addedBy: effectiveAddedBy,
      createdAt: now,
      updatedAt: now,
    };

    const updatedItems = [newItem, ...list.items];
    this.updateList(listId, { items: updatedItems });

    this.logActivity(
      listId,
      effectiveAddedBy.name,
      effectiveAddedBy.avatar,
      'add_item',
      `Adicionou "${newItem.name}" (${newItem.quantity} ${newItem.unit})`
    );

    return newItem;
  }

  public updateItem(listId: string, itemId: string, updates: Partial<ListItem>): ListItem | null {
    const list = this.getListById(listId);
    if (!list) return null;

    const itemIdx = list.items.findIndex(i => i.id === itemId);
    if (itemIdx === -1) return null;

    const user = this.getUserProfile();
    const current = list.items[itemIdx];
    const updatedItem: ListItem = {
      ...current,
      ...updates,
      updatedAt: Date.now(),
    };

    list.items[itemIdx] = updatedItem;
    this.updateList(listId, { items: [...list.items] });

    if (updates.isBought !== undefined && updates.isBought !== current.isBought) {
      if (updates.isBought) {
        this.logActivity(listId, user.name, user.avatar, 'buy_item', `Marcou "${updatedItem.name}" no carrinho`);
      } else {
        this.logActivity(listId, user.name, user.avatar, 'unbuy_item', `Desmarcou "${updatedItem.name}"`);
      }
    }

    return updatedItem;
  }

  public removeItem(listId: string, itemId: string): boolean {
    const list = this.getListById(listId);
    if (!list) return false;

    const user = this.getUserProfile();
    const item = list.items.find(i => i.id === itemId);
    const filtered = list.items.filter(i => i.id !== itemId);
    
    if (filtered.length !== list.items.length) {
      this.updateList(listId, { items: filtered });
      if (item) {
        this.logActivity(listId, user.name, user.avatar, 'remove_item', `Removeu "${item.name}"`);
      }
      return true;
    }
    return false;
  }

  // ACTIVITY LOGS
  public getActivityLogs(listId?: string): ActivityLogItem[] {
    const all = this.getItem<ActivityLogItem[]>(STORAGE_KEYS.ACTIVITY_LOG, []);
    if (!listId) return all;
    return all.filter(l => l.listId === listId).slice(0, 50);
  }

  public logActivity(
    listId: string, 
    userName: string, 
    userAvatar: string, 
    action: ActivityLogItem['action'], 
    details: string
  ): void {
    const all = this.getItem<ActivityLogItem[]>(STORAGE_KEYS.ACTIVITY_LOG, []);
    const newLog: ActivityLogItem = {
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      listId,
      userName,
      userAvatar,
      action,
      details,
      timestamp: Date.now(),
    };
    const updated = [newLog, ...all].slice(0, 100);
    this.setItem(STORAGE_KEYS.ACTIVITY_LOG, updated);
  }

  // HISTORY
  public getHistory(): ShoppingHistoryRecord[] {
    if (!this.memoryCache.history) {
      const stored = this.getItem<ShoppingHistoryRecord[] | null>(STORAGE_KEYS.HISTORY, null);
      if (!stored) {
        this.memoryCache.history = [];
        this.setItem(STORAGE_KEYS.HISTORY, []);
      } else {
        const cleaned = stored.filter(h => h.id !== 'hist_01' && h.id !== 'hist_02');
        this.memoryCache.history = cleaned;
        if (cleaned.length !== stored.length) {
          this.setItem(STORAGE_KEYS.HISTORY, cleaned);
        }
      }
    }
    return this.memoryCache.history;
  }

  public saveHistory(history: ShoppingHistoryRecord[]): void {
    this.memoryCache.history = history;
    this.setItem(STORAGE_KEYS.HISTORY, history);
  }

  public addHistoryRecord(record: Omit<ShoppingHistoryRecord, 'id' | 'completedAt'>): ShoppingHistoryRecord {
    const history = this.getHistory();
    const newRecord: ShoppingHistoryRecord = {
      ...record,
      id: 'hist_' + Date.now(),
      completedAt: Date.now(),
    };
    const updated = [newRecord, ...history];
    this.saveHistory(updated);
    return newRecord;
  }

  public deleteHistoryRecord(id: string): boolean {
    const history = this.getHistory();
    const updated = history.filter(h => h.id !== id);
    if (updated.length !== history.length) {
      this.saveHistory(updated);
      return true;
    }
    return false;
  }

  // CATALOG CUSTOMIZATION & FAVORITES
  private catalogListeners: Set<() => void> = new Set();

  public subscribeCatalog(listener: () => void): () => void {
    this.catalogListeners.add(listener);
    return () => {
      this.catalogListeners.delete(listener);
    };
  }

  private notifyCatalog(): void {
    this.catalogListeners.forEach(fn => {
      try { fn(); } catch (e) { console.error(e); }
    });
  }

  public getCustomCatalog(): CatalogItem[] {
    if (!this.memoryCache.catalog) {
      this.memoryCache.catalog = this.getItem<CatalogItem[]>(STORAGE_KEYS.CUSTOM_CATALOG, INITIAL_CATALOG);
    }
    return this.memoryCache.catalog;
  }

  public saveCustomCatalog(catalog: CatalogItem[]): void {
    this.memoryCache.catalog = catalog;
    this.setItem(STORAGE_KEYS.CUSTOM_CATALOG, catalog);
    this.notifyCatalog();
  }

  public toggleFavoriteCatalogItem(itemId: string): void {
    const catalog = this.getCustomCatalog();
    const idx = catalog.findIndex(c => c.id === itemId);
    if (idx !== -1) {
      catalog[idx].isFavorite = !catalog[idx].isFavorite;
      this.saveCustomCatalog([...catalog]);
    }
  }

  public addCustomCatalogItem(item: Omit<CatalogItem, 'id'>): CatalogItem {
    const catalog = this.getCustomCatalog();
    const key = normalizeItemName(item.name);
    const existingIdx = catalog.findIndex(c => normalizeItemName(c.name) === key);
    if (existingIdx !== -1) {
      const existing = catalog[existingIdx];
      if (item.isFavorite && !existing.isFavorite) {
        const updated = [...catalog];
        updated[existingIdx] = { ...existing, isFavorite: true };
        this.saveCustomCatalog(updated);
        return updated[existingIdx];
      }
      return existing;
    }

    const newItem: CatalogItem = {
      ...item,
      name: item.name.trim(),
      id: 'custom_' + Date.now(),
    };
    const updated = [newItem, ...catalog];
    this.saveCustomCatalog(updated);
    return newItem;
  }

  public updateCatalogItem(
    itemId: string,
    updates: Partial<Pick<CatalogItem, 'name' | 'category' | 'defaultUnit' | 'subcategory' | 'defaultPrice'>>
  ): CatalogItem | null {
    const catalog = this.getCustomCatalog();
    const idx = catalog.findIndex(c => c.id === itemId);
    if (idx === -1) return null;

    const current = catalog[idx];
    const updatedItem: CatalogItem = {
      ...current,
      ...updates,
      name: updates.name ? updates.name.trim() : current.name,
    };
    const next = [...catalog];
    next[idx] = updatedItem;
    this.saveCustomCatalog(next);
    return updatedItem;
  }

  public resetAllData(): void {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEYS.ACTIVITY_LOG);
        localStorage.removeItem(STORAGE_KEYS.SYNC_QUEUE);
        localStorage.removeItem('mercadopro_intro_seen');
        localStorage.removeItem('mercadopro_saved_contacts');
      }
    } catch {
      // Ignore storage access errors
    }

    this.memoryCache = {};
    this.saveUserProfile({ ...DEFAULT_USER });
    this.saveLists([]);
    this.saveHistory([]);
    const cleanCatalog = INITIAL_CATALOG.map(item => ({
      ...item,
      isFavorite: false,
    }));
    this.saveCustomCatalog(cleanCatalog);
  }

  // BACKUP & RESTORE
  public exportBackupJSON(): string {
    let contacts: unknown[] = [];
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem('mercadopro_saved_contacts');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) contacts = parsed;
        }
      }
    } catch {
      // Ignore
    }
    const backup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      user: this.getUserProfile(),
      lists: this.getLists(),
      history: this.getHistory(),
      catalog: this.getCustomCatalog(),
      contacts,
    };
    return JSON.stringify(backup, null, 2);
  }

  public importBackupJSON(jsonStr: string): boolean {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.lists && Array.isArray(parsed.lists)) {
        this.saveLists(parsed.lists);
      }
      if (parsed.history && Array.isArray(parsed.history)) {
        this.saveHistory(parsed.history);
      }
      if (parsed.user) {
        this.saveUserProfile(parsed.user);
      }
      if (parsed.catalog && Array.isArray(parsed.catalog)) {
        this.saveCustomCatalog(parsed.catalog);
      }
      if (parsed.contacts && Array.isArray(parsed.contacts) && typeof window !== 'undefined') {
        localStorage.setItem('mercadopro_saved_contacts', JSON.stringify(parsed.contacts));
      }
      return true;
    } catch {
      return false;
    }
  }

  // EXPORT LIST TO CSV
  public exportListToCSV(listId: string): string {
    const list = this.getListById(listId);
    if (!list) return '';

    const headers = ['Produto', 'Categoria', 'Quantidade', 'Unidade', 'Preço Unitário (R$)', 'Subtotal (R$)', 'Comprado', 'Adicionado Por'];
    const rows = list.items.map(item => {
      const price = item.unitPrice ? item.unitPrice.toFixed(2) : '0.00';
      const subtotal = item.unitPrice ? (item.unitPrice * item.quantity).toFixed(2) : '0.00';
      return [
        `"${item.name.replace(/"/g, '""')}"`,
        `"${item.category}"`,
        item.quantity,
        item.unit,
        price,
        subtotal,
        item.isBought ? 'Sim' : 'Não',
        `"${item.addedBy?.name || 'Você'}"`,
      ].join(';');
    });

    return [headers.join(';'), ...rows].join('\n');
  }

  // EXPORT LIST TO WHATSAPP FORMAT
  public exportListToWhatsApp(listId: string): string {
    const list = this.getListById(listId);
    if (!list) return '';

    const bought = list.items.filter(i => i.isBought);
    const pending = list.items.filter(i => !i.isBought);

    let text = `🛒 *MercadoPro — ${list.name}*\n`;
    text += `📅 Data: ${new Date().toLocaleDateString('pt-BR')}\n`;
    if (list.budget) text += `💰 Orçamento: R$ ${list.budget.toFixed(2)}\n`;
    text += `\n`;

    if (pending.length > 0) {
      text += `*A Comprar (${pending.length}):*\n`;
      pending.forEach(item => {
        const priceStr = item.unitPrice ? ` — R$ ${(item.unitPrice * item.quantity).toFixed(2)}` : '';
        text += `◽ ${item.name} (${item.quantity} ${item.unit})${priceStr}\n`;
      });
      text += `\n`;
    }

    if (bought.length > 0) {
      text += `*Já no Carrinho (${bought.length}):*\n`;
      bought.forEach(item => {
        text += `✅ ${item.name} (${item.quantity} ${item.unit})\n`;
      });
      text += `\n`;
    }

    text += `_Gerado pelo MercadoPro — Suas compras sob controle._`;
    return text;
  }
}

export const storageService = new StorageService();
