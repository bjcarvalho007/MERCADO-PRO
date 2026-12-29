import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User as FirebaseUser } from 'firebase/auth';
import { ShoppingList, ListItem, UserProfile, ShoppingHistoryRecord, SyncState, CatalogItem } from './types';
import { storageService, DEFAULT_USER, INITIAL_DEMO_LIST } from './services/storage';
import { soundService } from './services/audio';
import { testFirestoreConnection } from './services/firebase';
import { subscribeAuthState, logoutUser, syncClaimDisplayName } from './services/auth';
import {
  pushProfileToCloud,
  pushListToCloud,
  deleteListFromCloud,
  pushHistoryToCloud,
  deleteHistoryFromCloud,
  pushCatalogPrefsToCloud,
  pullAllUserData,
  mergeCatalogWithCloudPrefs,
  migrateLocalDataToCloudIfEmpty,
  clearCloudUserData,
} from './services/cloudSync';
import { Navigation, NavTab } from './components/Navigation';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DashboardView } from './components/DashboardView';
import { ListsView } from './components/ListsView';
import { ListDetailView } from './components/ListDetailView';
import { ProductsCatalogView } from './components/ProductsCatalogView';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { SupermarketModeView } from './components/SupermarketModeView';
import { QuickAddDrawer } from './components/QuickAddDrawer';
import { CreateListModal } from './components/CreateListModal';
import { ShareListModal } from './components/ShareListModal';
import { EditProfileModal } from './components/EditProfileModal';
import { ConfirmModal } from './components/ConfirmModal';
import { IntroWelcomeModal } from './components/IntroWelcomeModal';
import { FaqGuideModal } from './components/FaqGuideModal';
import { AppStartupIntro } from './components/AppStartupIntro';
import { GuidedTourOverlay } from './components/GuidedTourOverlay';
import { AuthGateModal } from './components/AuthGateModal';
import { Bell, Check, Users, Sparkles, X } from 'lucide-react';

import { applyTheme, applyFontSize, ThemeMode, FontSizeScale } from './services/theme';

const TAB_ORDER: Record<NavTab, number> = {
  dashboard: 0,
  lists: 1,
  catalog: 2,
  history: 3,
  profile: 4,
};

const pageTransitionVariants = {
  initial: (dir: number) => ({
    opacity: 0,
    x: dir * 28,
    y: 12,
    scale: 0.985,
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.3,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -22,
    y: -6,
    scale: 0.99,
    transition: {
      duration: 0.16,
      ease: [0.4, 0, 1, 1] as const,
    },
  }),
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [navDirection, setNavDirection] = useState<number>(1);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [isSupermarketMode, setIsSupermarketMode] = useState(false);
  const [supermarketList, setSupermarketList] = useState<ShoppingList | null>(null);

  const navigateToTab = (tab: NavTab, nextListId: string | null = null) => {
    const currentRank = TAB_ORDER[activeTab];
    const nextRank = TAB_ORDER[tab];
    if (tab !== activeTab) {
      setNavDirection(nextRank >= currentRank ? 1 : -1);
    } else if (nextListId && !selectedListId) {
      setNavDirection(1);
    } else if (!nextListId && selectedListId) {
      setNavDirection(-1);
    }
    setActiveTab(tab);
    setSelectedListId(tab === 'lists' ? nextListId : null);
  };

  // Core Data State
  const [user, setUser] = useState<UserProfile>(() => storageService.getUserProfile());
  const [lists, setLists] = useState<ShoppingList[]>(() => storageService.getLists());
  const [history, setHistory] = useState<ShoppingHistoryRecord[]>(() => storageService.getHistory());
  const [syncState, setSyncState] = useState<SyncState>('synced');

  // Modals
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isCreateListOpen, setIsCreateListOpen] = useState(false);
  const [editingList, setEditingList] = useState<ShoppingList | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [listToDelete, setListToDelete] = useState<{ id: string; name: string } | null>(null);

  // App Startup Animated Intro (Runs every time the app is opened/initiated)
  const [showStartupIntro, setShowStartupIntro] = useState(true);
  const [isIntroOpen, setIsIntroOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isFaqOpen, setIsFaqOpen] = useState(false);

  // Firebase Auth & Cloud Sync State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [hasDismissedAuth, setHasDismissedAuth] = useState(false);
  const suppressCatalogPushRef = useRef(false);
  const catalogPushTimerRef = useRef<number | null>(null);
  const handledUidRef = useRef<string | null>(null);

  // Run non-blocking Firestore connection check once on startup
  useEffect(() => {
    testFirestoreConnection().then(res => {
      if (!res.ok && res.reason === 'offline') {
        setSyncState('offline');
      }
    });
  }, []);

  const runCloudTask = useCallback(async (task: () => Promise<void>) => {
    if (!firebaseUser) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState('offline');
      return;
    }
    setSyncState('syncing');
    try {
      await task();
      setSyncState('synced');
    } catch {
      setSyncState(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    }
  }, [firebaseUser]);

  const hydrateFromCloud = useCallback(async (uid: string, allowMigrateIfEmpty = false) => {
    setSyncState('syncing');
    try {
      const localListsBefore = storageService.getLists();
      const localHistoryBefore = storageService.getHistory();
      const localCatalogBefore = storageService.getCustomCatalog();

      const cloud = await pullAllUserData(uid);

      if (cloud.profile) {
        const mergedProfile: UserProfile = {
          ...DEFAULT_USER,
          ...cloud.profile,
          id: uid,
        };
        setUser(mergedProfile);
        storageService.saveUserProfile(mergedProfile);
      }

      const cloudIsEmpty =
        cloud.lists.length === 0 &&
        cloud.history.length === 0 &&
        (!cloud.catalogPrefs ||
          (cloud.catalogPrefs.favoriteIds.length === 0 &&
            cloud.catalogPrefs.customItems.length === 0));

      if (allowMigrateIfEmpty && cloudIsEmpty && (localListsBefore.length > 0 || localHistoryBefore.length > 0 || localCatalogBefore.some(c => c.isFavorite))) {
        await migrateLocalDataToCloudIfEmpty(uid, localListsBefore, localHistoryBefore, localCatalogBefore);
      } else {
        setLists(cloud.lists);
        storageService.saveLists(cloud.lists);
        setHistory(cloud.history);
        storageService.saveHistory(cloud.history);
        suppressCatalogPushRef.current = true;
        storageService.saveCustomCatalog(mergeCatalogWithCloudPrefs(cloud.catalogPrefs));
        window.setTimeout(() => {
          suppressCatalogPushRef.current = false;
        }, 100);
      }

      setSyncState('synced');
    } catch {
      setSyncState(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    }
  }, []);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = subscribeAuthState(fbUser => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser && handledUidRef.current !== fbUser.uid) {
        handledUidRef.current = fbUser.uid;
        hydrateFromCloud(fbUser.uid, false);
      } else if (!fbUser) {
        handledUidRef.current = null;
      }
    });
    return unsubscribe;
  }, [hydrateFromCloud]);

  // Debounced cloud sync for catalog favorites & custom items
  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = storageService.subscribeCatalog(() => {
      if (suppressCatalogPushRef.current) return;
      if (catalogPushTimerRef.current) window.clearTimeout(catalogPushTimerRef.current);
      catalogPushTimerRef.current = window.setTimeout(() => {
        const snapshot = storageService.getCustomCatalog();
        runCloudTask(() => pushCatalogPrefsToCloud(firebaseUser.uid, snapshot));
      }, 800);
    });
    return () => {
      unsub();
      if (catalogPushTimerRef.current) window.clearTimeout(catalogPushTimerRef.current);
    };
  }, [firebaseUser, runCloudTask]);

  const handleAuthenticated = async (
    fbUser: FirebaseUser,
    profile: UserProfile,
    isNewAccount: boolean
  ) => {
    handledUidRef.current = fbUser.uid;
    setFirebaseUser(fbUser);
    setUser(profile);
    storageService.saveUserProfile(profile);
    setIsAuthModalOpen(false);
    setHasDismissedAuth(true);
    soundService.playSuccessSound();

    if (isNewAccount) {
      await hydrateFromCloud(fbUser.uid, true);
    } else {
      await hydrateFromCloud(fbUser.uid, false);
    }

    try {
      if (typeof window !== 'undefined' && localStorage.getItem('mercadopro_intro_seen') !== 'true') {
        setIsSupermarketMode(false);
        setActiveTab('dashboard');
        setSelectedListId(null);
        setIsTourOpen(true);
      }
    } catch {
      // Ignore storage access errors
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore logout error
    }
    handledUidRef.current = null;
    setFirebaseUser(null);
    suppressCatalogPushRef.current = true;
    storageService.resetAllData();
    suppressCatalogPushRef.current = false;
    setUser({ ...DEFAULT_USER });
    setLists([]);
    setHistory([]);
    setSelectedListId(null);
    setIsSupermarketMode(false);
    setSupermarketList(null);
    setActiveTab('dashboard');
    setSyncState('synced');
    setHasDismissedAuth(false);
    setIsAuthModalOpen(true);
  };

  const handleStartupIntroFinish = () => {
    setShowStartupIntro(false);
    if (authReady && !firebaseUser && !hasDismissedAuth) {
      setIsAuthModalOpen(true);
      return;
    }
    try {
      if (typeof window !== 'undefined' && localStorage.getItem('mercadopro_intro_seen') !== 'true') {
        setIsSupermarketMode(false);
        setActiveTab('dashboard');
        setSelectedListId(null);
        setIsTourOpen(true);
      }
    } catch {
      // Ignore storage access errors
    }
  };

  // Live Family Notification Toast
  const [familyToast, setFamilyToast] = useState<{
    userName: string;
    avatar: string;
    message: string;
  } | null>(null);

  // Initialize and apply theme on mount and user change
  useEffect(() => {
    applyTheme(user.theme as ThemeMode);

    // Listen to system changes if theme is system
    if (user.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const listener = () => applyTheme('system');
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    }
  }, [user.theme]);

  // Apply user's preferred app font size scale on mount and change
  useEffect(() => {
    applyFontSize((user.fontSize || 'normal') as FontSizeScale);
  }, [user.fontSize]);

  const handleToggleTheme = () => {
    // Cycle light -> dark -> system -> light
    const nextTheme: ThemeMode = user.theme === 'light' ? 'dark' : user.theme === 'dark' ? 'system' : 'light';
    const updated = { ...user, theme: nextTheme };
    setUser(updated);
    storageService.saveUserProfile(updated);
    if (firebaseUser) {
      runCloudTask(() => pushProfileToCloud(firebaseUser.uid, updated));
    }
    applyTheme(nextTheme);
  };

  useEffect(() => {

    // Check for invite code in URL hash (e.g. #invite=MP-7892)
    if (typeof window !== 'undefined' && window.location.hash) {
      const hash = window.location.hash;
      const match = hash.match(/invite=([A-Za-z0-9-]+)/);
      if (match && match[1]) {
        const inviteCode = match[1];
        const found = lists.find(l => l.inviteCode.toUpperCase() === inviteCode.toUpperCase());
        if (found) {
          setSelectedListId(found.id);
          setActiveTab('lists');
          triggerFamilyToast('Bruno Ramos', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150', `Entrou na lista compartilhada "${found.name}"`);
        }
      }
    }
  }, []);

  const triggerFamilyToast = (userName: string, avatar: string, message: string) => {
    soundService.playAddSound();
    setFamilyToast({ userName, avatar, message });
    setTimeout(() => {
      setFamilyToast(null);
    }, 4000);
  };

  // Find currently selected list
  const currentList = selectedListId ? lists.find(l => l.id === selectedListId) : null;
  const targetListForQuickAdd = (isSupermarketMode && supermarketList)
    ? (lists.find(l => l.id === supermarketList.id) || supermarketList)
    : (currentList || lists.find(l => l.status === 'active') || lists[0]);

  const handleTriggerQuickAdd = () => {
    if (lists.length === 0) {
      setIsCreateListOpen(true);
    } else {
      setIsQuickAddOpen(true);
    }
  };

  // LIST OPERATIONS
  const handleCreateList = (listData: Partial<ShoppingList>) => {
    const created = storageService.createList(listData);
    setLists(storageService.getLists());
    if (firebaseUser) {
      runCloudTask(() => pushListToCloud(firebaseUser.uid, created));
    }
    navigateToTab('lists', created.id);
    soundService.playSuccessSound();
  };

  const handleUpdateList = (listId: string, updates: Partial<ShoppingList>) => {
    storageService.updateList(listId, updates);
    const all = storageService.getLists();
    setLists(all);
    const updatedList = all.find(l => l.id === listId);
    if (firebaseUser && updatedList) {
      runCloudTask(() => pushListToCloud(firebaseUser.uid, updatedList));
    }
    if (updates.isShared === false) {
      setIsShareModalOpen(false);
    }
    soundService.playSuccessSound();
  };

  const handleDuplicateList = (listId: string) => {
    const dup = storageService.duplicateList(listId);
    if (dup) {
      setLists(storageService.getLists());
      if (firebaseUser) {
        runCloudTask(() => pushListToCloud(firebaseUser.uid, dup));
      }
      setSelectedListId(dup.id);
      soundService.playSuccessSound();
    }
  };

  const handleDeleteList = (listId: string) => {
    const target = lists.find(l => l.id === listId);
    if (target) {
      setListToDelete({ id: target.id, name: target.name });
    }
  };

  const handleConfirmDeleteList = () => {
    if (!listToDelete) return;
    const deletedId = listToDelete.id;
    storageService.deleteList(deletedId);
    setLists(storageService.getLists());
    if (firebaseUser) {
      runCloudTask(() => deleteListFromCloud(firebaseUser.uid, deletedId));
    }
    if (selectedListId === deletedId) {
      setSelectedListId(null);
    }
    soundService.playSuccessSound();
    setListToDelete(null);
  };

  const handleArchiveList = (listId: string) => {
    storageService.updateList(listId, { status: 'archived' });
    const all = storageService.getLists();
    setLists(all);
    const updated = all.find(l => l.id === listId);
    if (firebaseUser && updated) {
      runCloudTask(() => pushListToCloud(firebaseUser.uid, updated));
    }
  };

  const handleReopenList = (listId: string) => {
    storageService.updateList(listId, { status: 'active' });
    const all = storageService.getLists();
    setLists(all);
    const updated = all.find(l => l.id === listId);
    if (firebaseUser && updated) {
      runCloudTask(() => pushListToCloud(firebaseUser.uid, updated));
    }
  };

  const syncListById = (listId: string) => {
    if (!firebaseUser) return;
    const fresh = storageService.getListById(listId);
    if (fresh) {
      runCloudTask(() => pushListToCloud(firebaseUser.uid, fresh));
    }
  };

  // ITEM OPERATIONS
  const handleAddItemToList = (itemData: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'>) => {
    let listId = targetListForQuickAdd?.id;
    if (!listId) {
      // Auto-create initial list if user adds item directly
      const newList = storageService.createList({ name: 'Minhas Compras' });
      listId = newList.id;
      setSelectedListId(listId);
    }
    storageService.addItemToList(listId, itemData);
    setLists(storageService.getLists());
    syncListById(listId);
  };

  const handleUpdateItemQuantity = (listId: string, itemId: string, newQty: number) => {
    storageService.updateItem(listId, itemId, { quantity: newQty });
    setLists(storageService.getLists());
    syncListById(listId);
  };

  const handleUpdateItemPrice = (listId: string, itemId: string, newPrice: number | undefined) => {
    storageService.updateItem(listId, itemId, { unitPrice: newPrice });
    setLists(storageService.getLists());
    syncListById(listId);
  };

  const handleToggleBought = (listId: string, itemId: string) => {
    const target = lists.find(l => l.id === listId);
    if (!target) return;
    const item = target.items.find(i => i.id === itemId);
    if (!item) return;

    const willBeBought = !item.isBought;
    storageService.updateItem(listId, itemId, {
      isBought: willBeBought,
      boughtBy: willBeBought ? { name: user.name, avatar: user.avatar } : undefined,
    });
    setLists(storageService.getLists());
    syncListById(listId);
  };

  const handleDeleteItem = (listId: string, itemId: string) => {
    storageService.removeItem(listId, itemId);
    setLists(storageService.getLists());
    syncListById(listId);
  };

  const handleIncreaseExistingItemQuantity = (listId: string, itemId: string, additionalQty: number) => {
    const list = lists.find(l => l.id === listId);
    const item = list?.items.find(i => i.id === itemId);
    if (item) {
      storageService.updateItem(listId, itemId, {
        quantity: Math.round((item.quantity + additionalQty) * 10) / 10,
      });
      setLists(storageService.getLists());
      syncListById(listId);
    }
  };

  // CATALOG OPERATIONS
  const handleAddCatalogItemToList = (listId: string, catalogItem: CatalogItem, qty: number = 1) => {
    storageService.addItemToList(listId, {
      name: catalogItem.name,
      category: catalogItem.category,
      quantity: qty,
      unit: catalogItem.defaultUnit,
      unitPrice: undefined, // Prices start clean so user inputs the real supermarket price in-store
      isBought: false,
      addedBy: {
        name: user.name,
        avatar: user.avatar,
        isCurrentUser: true,
      },
    });
    setLists(storageService.getLists());
    syncListById(listId);
  };

  const handleBatchAddFavorites = (listId: string, favorites: CatalogItem[]) => {
    favorites.forEach(fav => {
      storageService.addItemToList(listId, {
        name: fav.name,
        category: fav.category,
        quantity: 1,
        unit: fav.defaultUnit,
        unitPrice: undefined, // Prices start clean
        isBought: false,
        addedBy: {
          name: user.name,
          avatar: user.avatar,
          isCurrentUser: true,
        },
      });
    });
    setLists(storageService.getLists());
    syncListById(listId);
  };

  // SUPERMARKET IN-STORE MODE
  const handleStartSupermarketMode = (list: ShoppingList) => {
    setSupermarketList(list);
    setIsSupermarketMode(true);
  };

  const handleFinalizePurchase = (finalAmountPaid: number) => {
    if (!supermarketList) return;

    // Record into history
    const boughtCount = supermarketList.items.filter(i => i.isBought).length;
    const totalEstimated = supermarketList.items.reduce(
      (sum, i) => sum + (i.unitPrice ? i.unitPrice * i.quantity : 0),
      0
    );

    const record = storageService.addHistoryRecord({
      listId: supermarketList.id,
      name: supermarketList.name,
      date: new Date().toISOString().split('T')[0],
      totalEstimated,
      totalPaid: finalAmountPaid,
      itemCount: supermarketList.items.length,
      boughtItemCount: boughtCount,
      items: supermarketList.items,
      participants: supermarketList.members.map(m => m.name),
    });

    // Mark list as completed
    storageService.updateList(supermarketList.id, {
      status: 'completed',
      finalAmountPaid,
      completedAt: Date.now(),
    });

    setLists(storageService.getLists());
    setHistory(storageService.getHistory());
    if (firebaseUser) {
      const updatedList = storageService.getListById(supermarketList.id);
      runCloudTask(async () => {
        await pushHistoryToCloud(firebaseUser.uid, record);
        if (updatedList) await pushListToCloud(firebaseUser.uid, updatedList);
      });
    }
    setIsSupermarketMode(false);
    setActiveTab('history');
  };

  // REUSE HISTORY TRIP
  const handleReuseHistoryList = (record: ShoppingHistoryRecord) => {
    const newList = storageService.createList({
      name: `${record.name} (Reaproveitada)`,
      targetGoal: record.totalEstimated,
      budget: record.totalPaid,
      items: record.items.map(item => ({
        ...item,
        id: 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        isBought: false,
        boughtBy: undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })),
      isShared: false,
    });

    setLists(storageService.getLists());
    if (firebaseUser) {
      runCloudTask(() => pushListToCloud(firebaseUser.uid, newList));
    }
    setSelectedListId(newList.id);
    setActiveTab('lists');
    soundService.playSuccessSound();
  };

  // DELETE HISTORY RECORD
  const handleDeleteHistoryRecord = (recordId: string) => {
    const success = storageService.deleteHistoryRecord(recordId);
    if (success) {
      setHistory(storageService.getHistory());
      if (firebaseUser) {
        runCloudTask(() => deleteHistoryFromCloud(firebaseUser.uid, recordId));
      }
      soundService.playSuccessSound();
    }
  };

  // SIMULATE FAMILY COLLABORATION ACTIONS (Section 12 requirement)
  const handleSimulatePartnerAction = (actionType: 'add_item' | 'buy_item' | 'change_qty') => {
    if (!targetListForQuickAdd) return;

    const partnerName = 'Bruno Ramos';
    const partnerAvatar = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';

    if (actionType === 'add_item') {
      const item = storageService.addItemToList(targetListForQuickAdd.id, {
        name: 'Leite condensado',
        category: 'frios_laticinios',
        quantity: 2,
        unit: 'cx',
        unitPrice: 5.90,
        isBought: false,
        addedBy: {
          name: partnerName,
          avatar: partnerAvatar,
        },
      });
      setLists(storageService.getLists());
      triggerFamilyToast(partnerName, partnerAvatar, 'Adicionou 2x Leite condensado à lista');
    } else if (actionType === 'buy_item') {
      const pendingItem = targetListForQuickAdd.items.find(i => !i.isBought);
      if (pendingItem) {
        storageService.updateItem(targetListForQuickAdd.id, pendingItem.id, {
          isBought: true,
          boughtBy: { name: partnerName, avatar: partnerAvatar },
        });
        setLists(storageService.getLists());
        triggerFamilyToast(partnerName, partnerAvatar, `Marcou "${pendingItem.name}" no carrinho`);
      }
    } else if (actionType === 'change_qty') {
      const first = targetListForQuickAdd.items[0];
      if (first) {
        storageService.updateItem(targetListForQuickAdd.id, first.id, {
          quantity: first.quantity + 1,
        });
        setLists(storageService.getLists());
        triggerFamilyToast(partnerName, partnerAvatar, `Aumentou quantidade de "${first.name}"`);
      }
    }
  };

  const handleResetAllData = () => {
    const preservedUsername = firebaseUser ? user.username : undefined;
    const preservedUid = firebaseUser ? firebaseUser.uid : DEFAULT_USER.id;
    suppressCatalogPushRef.current = true;
    storageService.resetAllData();
    const freshUser: UserProfile = {
      ...DEFAULT_USER,
      id: preservedUid,
      username: preservedUsername,
    };
    storageService.saveUserProfile(freshUser);
    suppressCatalogPushRef.current = false;

    if (firebaseUser) {
      runCloudTask(async () => {
        await clearCloudUserData(firebaseUser.uid);
        await pushProfileToCloud(firebaseUser.uid, freshUser);
      });
    }

    setUser(freshUser);
    setLists([]);
    setHistory([]);
    setSelectedListId(null);
    setIsSupermarketMode(false);
    setSupermarketList(null);
    applyTheme(freshUser.theme as ThemeMode);
    applyFontSize((freshUser.fontSize || 'normal') as FontSizeScale);
    soundService.setEnabled(freshUser.soundEnabled);
    soundService.playSuccessSound();
    setActiveTab('dashboard');
    setIsTourOpen(true);
  };

  // If in active supermarket mode, render full-screen supermarket view
  if (isSupermarketMode && supermarketList) {
    const freshList = lists.find(l => l.id === supermarketList.id) || supermarketList;
    return (
      <>
        <SupermarketModeView
          list={freshList}
          onExit={() => setIsSupermarketMode(false)}
          onToggleBought={itemId => handleToggleBought(freshList.id, itemId)}
          onUpdateQuantity={(itemId, qty) => handleUpdateItemQuantity(freshList.id, itemId, qty)}
          onUpdatePrice={(itemId, price) => handleUpdateItemPrice(freshList.id, itemId, price)}
          onFinalizePurchase={handleFinalizePurchase}
          onAddItem={itemData => {
            storageService.addItemToList(freshList.id, itemData);
            setLists(storageService.getLists());
            syncListById(freshList.id);
          }}
          onDeleteItem={itemId => handleDeleteItem(freshList.id, itemId)}
          onOpenQuickAdd={() => setIsQuickAddOpen(true)}
          onUpdateBudget={newLimit => {
            handleUpdateList(freshList.id, { budget: newLimit, maxLimit: newLimit });
          }}
          onOpenFaq={() => setIsFaqOpen(true)}
        />

        {/* QUICK ADD DRAWER IN SUPERMARKET MODE */}
        <QuickAddDrawer
          isOpen={isQuickAddOpen}
          onClose={() => setIsQuickAddOpen(false)}
          listId={freshList.id}
          existingItems={freshList.items}
          onAddItem={itemData => {
            storageService.addItemToList(freshList.id, itemData);
            setLists(storageService.getLists());
            syncListById(freshList.id);
          }}
          onUpdateExistingQuantity={(itemId, addQty) => {
            handleIncreaseExistingItemQuantity(freshList.id, itemId, addQty);
          }}
          currentUser={{ name: user.name || 'Você', avatar: user.avatar || 'avatar_cart' }}
        />

        {/* INTRO & FAQ MODALS IN SUPERMARKET MODE */}
        <IntroWelcomeModal
          isOpen={isIntroOpen}
          onClose={() => setIsIntroOpen(false)}
          onOpenFaq={() => setIsFaqOpen(true)}
          onStartCreateList={() => {
            setIsSupermarketMode(false);
            setIsCreateListOpen(true);
          }}
        />

        <FaqGuideModal
          isOpen={isFaqOpen}
          onClose={() => setIsFaqOpen(false)}
          onReplayIntro={() => setShowStartupIntro(true)}
        />

        {/* TIME-OF-DAY ANIMATED STARTUP INTRO */}
        {showStartupIntro && (
          <AppStartupIntro
            userName={user.name}
            activeListsCount={lists.filter(l => l.status === 'active').length}
            favoritesCount={storageService.getCustomCatalog().filter(c => c.isFavorite).length}
            onFinish={handleStartupIntroFinish}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9F8] dark:bg-[#121715] text-[#202824] dark:text-[#E8EFEA] flex flex-col">
      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Real-Time Family Notification Toast */}
      {familyToast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm flex items-center gap-3 p-3.5 bg-white dark:bg-[#1D2521] border-2 border-[#16A36A] rounded-2xl shadow-xl shadow-[#16A36A]/20 animate-in fade-in slide-in-from-top-4 duration-300">
          <img
            src={familyToast.avatar}
            alt={familyToast.userName}
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#16A36A]"
          />
          <div className="flex-1 min-w-0">
            <span className="text-[11px] font-bold text-[#16A36A] block leading-tight">
              {familyToast.userName} (Sincronização em Tempo Real)
            </span>
            <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block truncate">
              {familyToast.message}
            </span>
          </div>
          <button
            onClick={() => setFamilyToast(null)}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Responsive App Layout */}
      <div className="flex-1 md:pl-64 flex flex-col">
        {/* Sleek Top Shimmer Line on Screen Switch */}
        <motion.div
          key={`shimmer-${activeTab}-${selectedListId || 'root'}`}
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1, opacity: [1, 1, 0] }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="fixed top-0 inset-x-0 md:left-64 h-[3px] origin-left bg-gradient-to-r from-[#16A36A] via-[#34D399] to-[#10B981] z-50 pointer-events-none"
        />

        {/* Navigation Sidebar (Desktop) and Bottom Menu (Mobile) */}
        <Navigation
          activeTab={activeTab}
          onTabChange={tab => navigateToTab(tab, null)}
          onQuickAdd={handleTriggerQuickAdd}
          syncState={syncState}
          activeListCount={lists.filter(l => l.status === 'active').length}
          currentTheme={user.theme as ThemeMode}
          onToggleTheme={handleToggleTheme}
          onOpenFaq={() => setIsFaqOpen(true)}
        />

        {/* Dynamic View Container (proper mobile bottom padding so content never hides behind navigation/FAB) */}
        <main className="w-full px-3.5 sm:px-6 lg:px-8 pt-3.5 sm:pt-6 pb-28 md:pb-12 flex-1 overflow-x-clip">
          <AnimatePresence mode="wait" custom={navDirection}>
            <motion.div
              key={activeTab === 'lists' && currentList ? `list-detail-${currentList.id}` : activeTab}
              custom={navDirection}
              variants={pageTransitionVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onAnimationStart={definition => {
                if (definition === 'animate' && typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }
              }}
              className="w-full will-change-transform"
            >
              {activeTab === 'dashboard' && (
                <DashboardView
                  user={user}
                  lists={lists}
                  onSelectList={id => navigateToTab('lists', id)}
                  onCreateList={() => setIsCreateListOpen(true)}
                  onQuickAdd={handleTriggerQuickAdd}
                  onStartSupermarketMode={handleStartSupermarketMode}
                  onNavigateToTab={tab => navigateToTab(tab, null)}
                  onOpenProfileEdit={() => setIsEditProfileOpen(true)}
                  onOpenOnboarding={() => setIsTourOpen(true)}
                />
              )}

              {activeTab === 'lists' && (
                <>
                  {currentList ? (
                    <ListDetailView
                      list={currentList}
                      onBack={() => navigateToTab('lists', null)}
                      onAddItem={handleAddItemToList}
                      onToggleBought={itemId => handleToggleBought(currentList.id, itemId)}
                      onUpdateQuantity={(itemId, qty) => handleUpdateItemQuantity(currentList.id, itemId, qty)}
                      onUpdatePrice={(itemId, price) => handleUpdateItemPrice(currentList.id, itemId, price)}
                      onDeleteItem={itemId => handleDeleteItem(currentList.id, itemId)}
                      onOpenQuickAdd={() => setIsQuickAddOpen(true)}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                      onStartSupermarketMode={() => handleStartSupermarketMode(currentList)}
                      onDeleteList={() => handleDeleteList(currentList.id)}
                      onEditBudget={() => {
                        setEditingList(currentList);
                        setIsCreateListOpen(true);
                      }}
                    />
                  ) : (
                    <ListsView
                      lists={lists}
                      onSelectList={id => navigateToTab('lists', id)}
                      onCreateList={() => setIsCreateListOpen(true)}
                      onDuplicateList={handleDuplicateList}
                      onDeleteList={handleDeleteList}
                      onArchiveList={handleArchiveList}
                      onReopenList={handleReopenList}
                      onStartSupermarketMode={handleStartSupermarketMode}
                    />
                  )}
                </>
              )}

              {activeTab === 'catalog' && (
                <ProductsCatalogView
                  lists={lists}
                  onAddProductToList={handleAddCatalogItemToList}
                  onBatchAddFavorites={handleBatchAddFavorites}
                />
              )}

              {activeTab === 'history' && (
                <HistoryView
                  history={history}
                  onReuseHistoryList={handleReuseHistoryList}
                  onDeleteHistoryRecord={handleDeleteHistoryRecord}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileView
                  user={user}
                  onUpdateUser={updated => {
                    setUser(updated);
                    storageService.saveUserProfile(updated);
                    if (firebaseUser) {
                      runCloudTask(async () => {
                        await pushProfileToCloud(firebaseUser.uid, updated);
                        if (updated.username && updated.name) {
                          await syncClaimDisplayName(updated.username, updated.name);
                        }
                      });
                    }
                  }}
                  onChangeFontSize={scale => {
                    setUser(prev => {
                      const updated = { ...prev, fontSize: scale };
                      storageService.saveUserProfile(updated);
                      if (firebaseUser) {
                        runCloudTask(() => pushProfileToCloud(firebaseUser.uid, updated));
                      }
                      return updated;
                    });
                    applyFontSize(scale);
                  }}
                  onResetAllData={handleResetAllData}
                  onOpenFaq={() => setIsFaqOpen(true)}
                  onOpenIntro={() => setShowStartupIntro(true)}
                  onOpenTour={() => setIsTourOpen(true)}
                  isCloudAuthenticated={Boolean(firebaseUser)}
                  syncState={syncState}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onLogout={handleLogout}
                  onForceSync={() => {
                    if (firebaseUser) {
                      hydrateFromCloud(firebaseUser.uid, false);
                    }
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* QUICK ADD DRAWER MODAL */}
      <QuickAddDrawer
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        listId={targetListForQuickAdd?.id || 'list_demo_01'}
        existingItems={targetListForQuickAdd?.items || []}
        onAddItem={handleAddItemToList}
        onUpdateExistingQuantity={(itemId, addQty) => {
          if (targetListForQuickAdd) {
            handleIncreaseExistingItemQuantity(targetListForQuickAdd.id, itemId, addQty);
          }
        }}
        currentUser={{ name: user.name || 'Você', avatar: user.avatar || 'avatar_cart' }}
      />

      {/* CREATE / EDIT LIST MODAL */}
      <CreateListModal
        isOpen={isCreateListOpen}
        onClose={() => {
          setIsCreateListOpen(false);
          setEditingList(null);
        }}
        onCreate={handleCreateList}
        onSave={handleUpdateList}
        initialList={editingList}
      />

      {/* SHARE LIST & FAMILY COLLABORATION MODAL */}
      {currentList && currentList.isShared && (
        <ShareListModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          list={currentList}
          onSimulatePartnerAction={handleSimulatePartnerAction}
        />
      )}

      {/* EDIT PROFILE & AVATAR MODAL */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        user={user}
        onSave={updated => {
          setUser(updated);
          storageService.saveUserProfile(updated);
          if (firebaseUser) {
            runCloudTask(() => pushProfileToCloud(firebaseUser.uid, updated));
          }
        }}
      />

      {/* CONFIRM DELETE LIST MODAL */}
      <ConfirmModal
        isOpen={Boolean(listToDelete)}
        title="Excluir Lista de Compras?"
        description={
          listToDelete
            ? `Tem certeza que deseja excluir "${listToDelete.name}"? Todos os itens cadastrados nesta lista serão removidos.`
            : ''
        }
        confirmText="Excluir Lista"
        cancelText="Cancelar"
        onConfirm={handleConfirmDeleteList}
        onClose={() => setListToDelete(null)}
      />

      {/* ANIMATED INTRO / STEP-BY-STEP NEW USER GUIDE */}
      <IntroWelcomeModal
        isOpen={isIntroOpen}
        onClose={() => setIsIntroOpen(false)}
        onOpenFaq={() => setIsFaqOpen(true)}
        onStartCreateList={() => setIsCreateListOpen(true)}
      />

      {/* STEP-BY-STEP USER GUIDE & FAQ MODAL */}
      <FaqGuideModal
        isOpen={isFaqOpen}
        onClose={() => setIsFaqOpen(false)}
        onReplayIntro={() => setShowStartupIntro(true)}
      />

      {/* INTERACTIVE SPOTLIGHT GUIDED TOUR */}
      <GuidedTourOverlay
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onNavigateTab={tab => navigateToTab(tab, null)}
        onFinishCreateList={() => setIsCreateListOpen(true)}
      />

      {/* LOGIN FÁCIL / CADASTRO ÚNICO (Firebase Auth + Firestore) */}
      <AuthGateModal
        isOpen={isAuthModalOpen && !showStartupIntro}
        localPreferences={user}
        canDismiss={true}
        onDismiss={() => {
          setHasDismissedAuth(true);
          setIsAuthModalOpen(false);
        }}
        onAuthenticated={handleAuthenticated}
      />

      {/* TIME-OF-DAY ANIMATED STARTUP INTRO (Runs every time the app is launched) */}
      {showStartupIntro && (
        <AppStartupIntro
          userName={user.name}
          activeListsCount={lists.filter(l => l.status === 'active').length}
          favoritesCount={storageService.getCustomCatalog().filter(c => c.isFavorite).length}
          onFinish={handleStartupIntroFinish}
        />
      )}
    </div>
  );
}
