import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion } from 'motion/react';
import { resetBodyScrollLock } from './utils/scrollLock';
import { User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { ShoppingList, ListItem, UserProfile, ShoppingHistoryRecord, SyncState, CatalogItem, ActivityLogItem, CategoryDefinition, BroadcastMessage, DirectListInvite, SavedContact } from './types';
import { storageService, DEFAULT_USER, INITIAL_DEMO_LIST, normalizeItemName } from './services/storage';
import {
  getLocalContacts,
  saveLocalContacts,
  clearLocalContacts,
  mergeContacts,
  pushContactToCloud,
  deleteContactFromCloud,
  subscribeUserContacts,
} from './services/contacts';
import { soundService } from './services/audio';
import {
  registerServiceWorker,
  showSystemNotification,
  subscribeNotificationNavigation,
  isAppHiddenOrBackground,
  warmOfflineCache,
} from './services/notifications';
import { db, testFirestoreConnection } from './services/firebase';
import { subscribeAuthState, logoutUser, syncClaimDisplayName, isValidRealEmail, isAdminEmail, detectDeviceLabel } from './services/auth';
import {
  pushProfileToCloud,
  pushUserUsageSummary,
  pushListToCloud,
  deleteListFromCloud,
  pushHistoryToCloud,
  deleteHistoryFromCloud,
  pushCatalogPrefsToCloud,
  pushCustomCategoriesToCloud,
  pullAllUserData,
  mergeCatalogWithCloudPrefs,
  migrateLocalDataToCloudIfEmpty,
  clearCloudUserData,
  subscribeToUserRealtimeData,
  joinSharedListByCode,
  subscribeIncomingInvites,
  respondToDirectInvite,
  createActivityEntry,
  normalizeInviteCode,
  appendActivity,
  safeAvatarForCloud,
} from './services/cloudSync';
import {
  getCustomCategories,
  saveCustomCategories,
  subscribeCategories,
} from './data/categories';
import { Navigation, NavTab } from './components/Navigation';
import { OfflineIndicator } from './components/OfflineIndicator';
import { UserAvatar } from './components/UserAvatar';
import { DashboardView } from './components/DashboardView';
import { ListsView } from './components/ListsView';
import { ListDetailView } from './components/ListDetailView';
import { ProductsCatalogView } from './components/ProductsCatalogView';
import { ContactsView } from './components/ContactsView';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { BroadcastNoticeBanner } from './components/BroadcastNoticeBanner';
import { SupermarketModeView } from './components/SupermarketModeView';
import {
  subscribeBroadcasts,
  getDismissedBroadcastIds,
  dismissBroadcastId,
  getNotifiedBroadcastIds,
  markBroadcastNotified,
} from './services/broadcasts';
import { QuickAddDrawer } from './components/QuickAddDrawer';
import { CreateListModal } from './components/CreateListModal';
import { ShareListModal } from './components/ShareListModal';
import { PendingInvitesBanner } from './components/PendingInvitesBanner';
import { QRScannerModal } from './components/QRScannerModal';
import { EditProfileModal } from './components/EditProfileModal';
import { ConfirmModal } from './components/ConfirmModal';
import { IntroWelcomeModal } from './components/IntroWelcomeModal';
import { FaqGuideModal } from './components/FaqGuideModal';
import { AppStartupIntro } from './components/AppStartupIntro';
import { GuidedTourOverlay } from './components/GuidedTourOverlay';
import { AuthGateModal } from './components/AuthGateModal';
import { SharedActivityCelebration, SharedCelebrationEvent } from './components/SharedActivityCelebration';
import { FloatingInstallMascot } from './components/FloatingInstallMascot';
import { DuplicateItemAlertModal, DuplicateItemPrompt } from './components/DuplicateItemAlertModal';
import { Bell, Check, Users, Sparkles, X } from 'lucide-react';

import {
  applyTheme,
  applyFontSize,
  getStoredThemePreference,
  saveThemePreference,
  ThemeMode,
  FontSizeScale,
} from './services/theme';

const TAB_ORDER: Record<NavTab, number> = {
  dashboard: 0,
  lists: 1,
  catalog: 2,
  contacts: 3,
  history: 4,
  profile: 5,
  settings: 6,
  admin: 7,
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
    const safeTab: NavTab =
      tab === 'admin' && !isAdminEmail(firebaseUser?.email) ? 'dashboard' : tab;
    const currentRank = TAB_ORDER[activeTab];
    const nextRank = TAB_ORDER[safeTab];
    if (safeTab !== activeTab) {
      setNavDirection(nextRank >= currentRank ? 1 : -1);
    } else if (nextListId && !selectedListId) {
      setNavDirection(1);
    } else if (!nextListId && selectedListId) {
      setNavDirection(-1);
    }
    setActiveTab(safeTab);
    setSelectedListId(safeTab === 'lists' ? nextListId : null);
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
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [listToDelete, setListToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleteAlert, setDeleteAlert] = useState<{ title: string; message: string } | null>(null);
  const [duplicatePrompt, setDuplicatePrompt] = useState<DuplicateItemPrompt | null>(null);

  // App Startup Animated Intro (Runs every time the app is opened/initiated)
  const [showStartupIntro, setShowStartupIntro] = useState(true);
  const [isIntroOpen, setIsIntroOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isFaqOpen, setIsFaqOpen] = useState(false);

  // Firebase Auth & Cloud Sync State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Safety: never leave body scroll/pointer events locked when switching tabs or resuming app
  useEffect(() => {
    const ensureInteractive = () => {
      document.body.style.pointerEvents = '';
    };
    window.addEventListener('pageshow', ensureInteractive);
    return () => window.removeEventListener('pageshow', ensureInteractive);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    document.body.style.pointerEvents = '';
  }, [activeTab, selectedListId]);

  useEffect(() => {
    if (!showStartupIntro) {
      document.body.style.pointerEvents = '';
    }
  }, [showStartupIntro]);

  useEffect(() => {
    if (!firebaseUser) {
      resetBodyScrollLock();
    }
  }, [firebaseUser]);

  useEffect(() => {
    if (activeTab === 'admin' && !isAdminEmail(firebaseUser?.email)) {
      setActiveTab('dashboard');
      setSelectedListId(null);
    }
  }, [activeTab, firebaseUser]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authSessionKey, setAuthSessionKey] = useState(0);
  const [hasDismissedAuth, setHasDismissedAuth] = useState(false);
  const [activeBroadcast, setActiveBroadcast] = useState<BroadcastMessage | null>(null);
  const [incomingInvites, setIncomingInvites] = useState<DirectListInvite[]>([]);
  const [savedContacts, setSavedContacts] = useState<SavedContact[]>(() => getLocalContacts());
  const seenInviteIdsRef = useRef<Set<string>>(new Set());
  const seenBroadcastIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedBroadcastsOnceRef = useRef(false);
  const lastSummaryJsonRef = useRef<string>('');
  const suppressCatalogPushRef = useRef(false);
  const catalogPushTimerRef = useRef<number | null>(null);
  const suppressCategoriesPushRef = useRef(false);
  const categoriesPushTimerRef = useRef<number | null>(null);
  const handledUidRef = useRef<string | null>(null);
  const userRef = useRef<UserProfile>(user);
  const privateListsRef = useRef<ShoppingList[]>([]);
  const sharedListsRef = useRef<ShoppingList[]>([]);
  const pendingFlagsRef = useRef({
    profile: false,
    private: false,
    shared: false,
    history: false,
    catalog: false,
  });
  const seenActivityIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedSharedOnceRef = useRef(false);
  const pendingInviteCodeRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const recomputeSyncState = useCallback(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState('offline');
      return;
    }
    const anyPending = Object.values(pendingFlagsRef.current).some(Boolean);
    setSyncState(anyPending ? 'syncing' : 'synced');
  }, []);

  const mergeAndApplyLists = useCallback(() => {
    const mergedMap = new Map<string, ShoppingList>();
    privateListsRef.current.forEach(l => mergedMap.set(l.id, l));
    sharedListsRef.current.forEach(l => mergedMap.set(l.id, l));
    const merged = Array.from(mergedMap.values()).sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
    );
    setLists(merged);
    storageService.saveLists(merged);
  }, []);

  // Live Family Celebration Overlay
  const [familyToast, setFamilyToast] = useState<SharedCelebrationEvent | null>(null);

  const triggerFamilyToast = useCallback(
    (
      userName: string,
      avatar: string,
      message: string,
      meta?: {
        listId?: string;
        listName?: string;
        action?: ActivityLogItem['action'];
        sendSystemNotif?: boolean;
      }
    ) => {
      const action = meta?.action;
      if (action) {
        soundService.playPartnerEventSound(action);
      } else {
        soundService.playAddSound();
      }

      setFamilyToast({
        id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userName,
        avatar,
        message,
        listId: meta?.listId,
        listName: meta?.listName,
        action,
        timestamp: Date.now(),
      });

      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setFamilyToast(null);
      }, 5500);

      // Show native OS notification with sound/vibration (appears on lock screen when app is in background or screen is off)
      if (
        meta?.sendSystemNotif &&
        userRef.current.notificationsEnabled &&
        isAppHiddenOrBackground()
      ) {
        const title = meta.listName
          ? `${userName} • ${meta.listName}`
          : `${userName} no MercadoPro`;
        showSystemNotification({
          title,
          body: message,
          listId: meta.listId,
          tag: meta.listId ? `mp-list-${meta.listId}` : `mp-evt-${Date.now()}`,
        });
      }
    },
    []
  );

  // Track browser online/offline transitions in real time
  useEffect(() => {
    const handleOnline = () => {
      recomputeSyncState();
      warmOfflineCache();
      if (handledUidRef.current) {
        lastSummaryJsonRef.current = '';
      }
    };
    const handleOffline = () => {
      setSyncState('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState('offline');
    }
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [recomputeSyncState]);

  // Run non-blocking Firestore connection check once on startup
  useEffect(() => {
    testFirestoreConnection().then(res => {
      if (!res.ok && res.reason === 'offline') {
        setSyncState('offline');
      }
    });
  }, []);

  /**
   * Fires Firestore writes even while offline so IndexedDB queues them
   * and Firestore automatically uploads everything when back online.
   */
  const runCloudTask = useCallback((task: () => Promise<void>) => {
    if (!firebaseUser) return;
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    setSyncState(isOffline ? 'offline' : 'syncing');
    task()
      .then(() => {
        recomputeSyncState();
      })
      .catch(err => {
        console.error('MercadoPro sync error:', err);
        setSyncState(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      });
  }, [firebaseUser, recomputeSyncState]);

  const hydrateFromCloud = useCallback(async (uid: string, allowMigrateIfEmpty = false, profileOverride?: UserProfile) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState('offline');
      return;
    }
    setSyncState('syncing');
    try {
      const localListsBefore = storageService.getLists();
      const localHistoryBefore = storageService.getHistory();
      const localCatalogBefore = storageService.getCustomCatalog();

      const cloud = await pullAllUserData(uid);

      const effectiveProfile: UserProfile = profileOverride
        ? { ...DEFAULT_USER, ...profileOverride, id: uid }
        : cloud.profile
        ? { ...DEFAULT_USER, ...cloud.profile, id: uid }
        : { ...DEFAULT_USER, ...userRef.current, id: uid };

      const storedThemePref = getStoredThemePreference();
      if (effectiveProfile.theme === 'system' && !storedThemePref) {
        effectiveProfile.theme = 'light';
      } else if (effectiveProfile.theme === 'light' || effectiveProfile.theme === 'dark') {
        saveThemePreference(effectiveProfile.theme);
      } else if (storedThemePref) {
        effectiveProfile.theme = storedThemePref;
      }

      if (cloud.profile && !profileOverride) {
        setUser(effectiveProfile);
        storageService.saveUserProfile(effectiveProfile);
      }

      const cloudIsEmpty =
        cloud.lists.length === 0 &&
        cloud.history.length === 0 &&
        (!cloud.catalogPrefs ||
          (cloud.catalogPrefs.favoriteIds.length === 0 &&
            cloud.catalogPrefs.customItems.length === 0));

      if (
        allowMigrateIfEmpty &&
        cloudIsEmpty &&
        (localListsBefore.length > 0 ||
          localHistoryBefore.length > 0 ||
          localCatalogBefore.some(c => c.isFavorite))
      ) {
        await migrateLocalDataToCloudIfEmpty(
          uid,
          effectiveProfile,
          localListsBefore,
          localHistoryBefore,
          localCatalogBefore
        );
      } else {
        privateListsRef.current = cloud.lists.filter(l => !l.isShared);
        sharedListsRef.current = cloud.lists.filter(l => l.isShared);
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

      recomputeSyncState();
    } catch {
      setSyncState(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    }
  }, [recomputeSyncState]);

  // Listen to Firebase Auth state changes (with safety timeout when offline)
  useEffect(() => {
    let resolved = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!resolved) {
        setAuthReady(true);
      }
    }, 3000);
    const unsubscribe = subscribeAuthState(fbUser => {
      resolved = true;
      window.clearTimeout(fallbackTimer);
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        handledUidRef.current = null;
        privateListsRef.current = [];
        sharedListsRef.current = [];
        seenActivityIdsRef.current.clear();
        seenInviteIdsRef.current.clear();
        setIncomingInvites([]);
        hasLoadedSharedOnceRef.current = false;
        lastSummaryJsonRef.current = '';
      }
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  // Real-time global announcements from Admin BJC (runs ALWAYS — logged in or logged out, foreground or screen locked)
  useEffect(() => {
    const unsubscribe = subscribeBroadcasts(messages => {
      const dismissed = new Set(getDismissedBroadcastIds());
      const notified = new Set(getNotifiedBroadcastIds());
      const activeList = messages.filter(m => m && m.active && !dismissed.has(m.id));
      const latest = activeList[0] || null;

      if (!latest) {
        setActiveBroadcast(null);
        return;
      }

      const isNewToSession = !seenBroadcastIdsRef.current.has(latest.id);
      seenBroadcastIdsRef.current.add(latest.id);
      setActiveBroadcast(latest);

      // Fire native OS lock-screen notification + sound once per device per broadcast
      if (!notified.has(latest.id)) {
        markBroadcastNotified(latest.id);
        soundService.playPartnerEventSound('add_item');
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate([240, 100, 240, 100, 320]);
          } catch {
            // Ignore vibrate restriction
          }
        }
        showSystemNotification({
          title: latest.title,
          body: latest.message,
          tag: `broadcast-${latest.id}`,
          requireInteraction: true,
        }).catch(() => {});
      } else if (hasLoadedBroadcastsOnceRef.current && isNewToSession) {
        soundService.playPartnerEventSound('add_item');
      }

      hasLoadedBroadcastsOnceRef.current = true;
    });
    return unsubscribe;
  }, []);

  // Real-time direct list invitations sent to this user's @username
  useEffect(() => {
    if (!firebaseUser) {
      setIncomingInvites([]);
      seenInviteIdsRef.current.clear();
      return;
    }
    const uid = firebaseUser.uid;
    const unsubscribe = subscribeIncomingInvites(
      uid,
      invites => {
        setIncomingInvites(invites);
        const newest = invites[0];
        if (newest && !seenInviteIdsRef.current.has(newest.id)) {
          seenInviteIdsRef.current.add(newest.id);
          soundService.playPartnerEventSound('join_list');
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            try {
              navigator.vibrate([120, 60, 120]);
            } catch {
              // Ignore vibrate restriction
            }
          }
          showSystemNotification({
            title: 'Convite de Lista Compartilhada',
            body: `${newest.fromName} convidou você para "${newest.listName}".`,
            tag: `invite-${newest.id}`,
            requireInteraction: true,
          }).catch(() => {});
        }
      },
      err => {
        console.warn('Direct invites listener error:', err);
      }
    );
    return unsubscribe;
  }, [firebaseUser]);

  // Real-time private contacts sync (offline-first with localStorage)
  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeUserContacts(firebaseUser.uid, cloudContacts => {
      setSavedContacts(prev => {
        const merged = mergeContacts(prev, cloudContacts);
        saveLocalContacts(merged);
        return merged;
      });
    });
    return unsubscribe;
  }, [firebaseUser]);

  const handleSaveContact = useCallback(
    (contact: SavedContact) => {
      setSavedContacts(prev => {
        const next = [contact, ...prev.filter(c => c.id !== contact.id)].sort((a, b) =>
          a.name.localeCompare(b.name, 'pt-BR')
        );
        saveLocalContacts(next);
        return next;
      });
      if (firebaseUser) {
        pushContactToCloud(firebaseUser.uid, contact);
      }
    },
    [firebaseUser]
  );

  const handleDeleteContact = useCallback(
    (contactId: string) => {
      setSavedContacts(prev => {
        const next = prev.filter(c => c.id !== contactId);
        saveLocalContacts(next);
        return next;
      });
      if (firebaseUser) {
        deleteContactFromCloud(firebaseUser.uid, contactId);
      }
    },
    [firebaseUser]
  );

  const handleAcceptDirectInvite = useCallback(async (invite: DirectListInvite) => {
    if (!firebaseUser) return;
    const joined = await respondToDirectInvite(invite, 'accept', firebaseUser.uid, userRef.current);
    setIncomingInvites(prev => prev.filter(i => i.id !== invite.id));
    if (joined) {
      (joined.recentActivity || []).forEach(a => {
        if (a?.id) seenActivityIdsRef.current.add(a.id);
      });
      sharedListsRef.current = [
        joined,
        ...sharedListsRef.current.filter(l => l.id !== joined.id),
      ];
      mergeAndApplyLists();
      setIsSupermarketMode(false);
      navigateToTab('lists', joined.id);
      soundService.playSuccessSound();
      triggerFamilyToast(
        invite.fromName,
        invite.fromAvatar,
        `Você entrou na lista "${joined.name}" ao vivo!`
      );
    }
  }, [firebaseUser, mergeAndApplyLists, triggerFamilyToast]);

  const handleDeclineDirectInvite = useCallback(async (invite: DirectListInvite) => {
    if (!firebaseUser) return;
    await respondToDirectInvite(invite, 'decline', firebaseUser.uid, userRef.current);
    setIncomingInvites(prev => prev.filter(i => i.id !== invite.id));
  }, [firebaseUser]);

  // Privacy-safe session & list-count summary sync (no item names or prices ever sent)
  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    pushUserUsageSummary(uid, {
      lastSeenAt: Date.now(),
      lastDevice: detectDeviceLabel(),
    });
  }, [firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const timer = window.setTimeout(() => {
      const privateListsCount = lists.filter(l => !l.isShared).length;
      const sharedListsCount = lists.filter(l => l.isShared).length;
      const activeListsCount = lists.filter(l => l.status === 'active').length;
      const completedListsCount = lists.filter(l => l.status === 'completed').length;
      const hasLists = lists.length > 0;
      const summary = {
        hasLists,
        privateListsCount,
        sharedListsCount,
        activeListsCount,
        completedListsCount,
        appUsed: hasLists || lists.some(l => (l.items || []).length > 0),
        lastSeenAt: Date.now(),
        lastDevice: detectDeviceLabel(),
      };
      const signature = JSON.stringify({
        h: summary.hasLists,
        p: summary.privateListsCount,
        s: summary.sharedListsCount,
        a: summary.activeListsCount,
        c: summary.completedListsCount,
        u: summary.appUsed,
      });
      if (signature !== lastSummaryJsonRef.current) {
        lastSummaryJsonRef.current = signature;
        pushUserUsageSummary(uid, summary);
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [firebaseUser, lists]);

  // Real-time Firestore subscriptions (works online & offline via persistentLocalCache)
  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    handledUidRef.current = uid;
    hasLoadedSharedOnceRef.current = false;
    seenActivityIdsRef.current.clear();

    // Seed refs from localStorage so offline/partial snapshots never wipe cached lists
    const cachedLists = storageService.getLists();
    if (cachedLists.length > 0 && privateListsRef.current.length === 0 && sharedListsRef.current.length === 0) {
      privateListsRef.current = cachedLists.filter(l => !l.isShared);
      sharedListsRef.current = cachedLists.filter(l => l.isShared);
    }

    const unsubscribe = subscribeToUserRealtimeData(uid, {
      onProfile: (profile, hasPendingWrites) => {
        pendingFlagsRef.current.profile = hasPendingWrites;
        if (profile) {
          const authEmail = firebaseUser.email && isValidRealEmail(firebaseUser.email) ? firebaseUser.email : '';
          const shouldSyncAuthEmail = Boolean(authEmail && profile.email !== authEmail);
          const remoteCategories = (profile as UserProfile & { customCategories?: CategoryDefinition[] }).customCategories;
          const cleanProfile = { ...profile } as UserProfile & { customCategories?: CategoryDefinition[] };
          delete cleanProfile.customCategories;

          const mergedProfile: UserProfile = {
            ...DEFAULT_USER,
            ...cleanProfile,
            id: uid,
            email: authEmail || cleanProfile.email || '',
          };
          const storedThemePref = getStoredThemePreference();
          if (mergedProfile.theme === 'system' && !storedThemePref) {
            mergedProfile.theme = 'light';
          } else if (mergedProfile.theme === 'light' || mergedProfile.theme === 'dark') {
            saveThemePreference(mergedProfile.theme);
          } else if (storedThemePref) {
            mergedProfile.theme = storedThemePref;
          }
          userRef.current = mergedProfile;
          setUser(mergedProfile);
          storageService.saveUserProfile(mergedProfile);

          if (Array.isArray(remoteCategories)) {
            const localCats = getCustomCategories();
            if (JSON.stringify(localCats) !== JSON.stringify(remoteCategories)) {
              suppressCategoriesPushRef.current = true;
              saveCustomCategories(remoteCategories);
              window.setTimeout(() => {
                suppressCategoriesPushRef.current = false;
              }, 120);
            }
          }

          if (shouldSyncAuthEmail && !hasPendingWrites) {
            pushProfileToCloud(uid, mergedProfile).catch(() => {});
          }
        }
        recomputeSyncState();
      },
      onPrivateLists: (privateData, hasPendingWrites) => {
        pendingFlagsRef.current.private = hasPendingWrites;
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
        if (isOffline && privateData.length === 0 && privateListsRef.current.length > 0) {
          recomputeSyncState();
          return;
        }
        privateListsRef.current = privateData;
        mergeAndApplyLists();
        recomputeSyncState();
      },
      onSharedLists: (sharedData, hasPendingWrites) => {
        pendingFlagsRef.current.shared = hasPendingWrites;
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
        if (isOffline && sharedData.length === 0 && sharedListsRef.current.length > 0) {
          recomputeSyncState();
          return;
        }

        if (!hasLoadedSharedOnceRef.current) {
          sharedData.forEach(list => {
            (list.recentActivity || []).forEach(act => {
              if (act?.id) seenActivityIdsRef.current.add(act.id);
            });
          });
          hasLoadedSharedOnceRef.current = true;
        } else {
          const myNames = new Set(
            [userRef.current.name?.trim(), userRef.current.username?.trim()]
              .filter(Boolean)
              .map(s => (s as string).toLowerCase())
          );

          const newlySeen: Array<{ act: ActivityLogItem; listId: string; listName: string }> = [];
          sharedData.forEach(list => {
            (list.recentActivity || []).forEach(act => {
              if (!act?.id || seenActivityIdsRef.current.has(act.id)) return;
              seenActivityIdsRef.current.add(act.id);
              const isRecent = Date.now() - (act.timestamp || 0) < 120000;
              const isFromMe = myNames.has((act.userName || '').trim().toLowerCase());
              if (isRecent && !isFromMe) {
                newlySeen.push({ act, listId: list.id, listName: list.name });
              }
            });
          });

          if (newlySeen.length > 0) {
            const latest = newlySeen.sort(
              (a, b) => (b.act.timestamp || 0) - (a.act.timestamp || 0)
            )[0];
            triggerFamilyToast(
              latest.act.userName,
              latest.act.userAvatar,
              latest.act.details,
              {
                listId: latest.listId,
                listName: latest.listName,
                action: latest.act.action,
                sendSystemNotif: true,
              }
            );
          }
        }

        sharedListsRef.current = sharedData;
        mergeAndApplyLists();
        recomputeSyncState();
      },
      onHistory: (historyData, hasPendingWrites) => {
        pendingFlagsRef.current.history = hasPendingWrites;
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
        if (isOffline && historyData.length === 0 && storageService.getHistory().length > 0) {
          recomputeSyncState();
          return;
        }
        setHistory(historyData);
        storageService.saveHistory(historyData);
        recomputeSyncState();
      },
      onCatalogPrefs: (prefs, hasPendingWrites) => {
        pendingFlagsRef.current.catalog = hasPendingWrites;
        suppressCatalogPushRef.current = true;
        storageService.saveCustomCatalog(mergeCatalogWithCloudPrefs(prefs));
        window.setTimeout(() => {
          suppressCatalogPushRef.current = false;
        }, 120);
        recomputeSyncState();
      },
      onError: err => {
        console.error('MercadoPro realtime listener error:', err);
        setSyncState(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
      },
    });

    return () => {
      unsubscribe();
    };
  }, [firebaseUser, mergeAndApplyLists, recomputeSyncState, triggerFamilyToast]);

  // Debounced cloud sync for catalog favorites & custom items
  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = storageService.subscribeCatalog(() => {
      if (suppressCatalogPushRef.current) return;
      if (catalogPushTimerRef.current) window.clearTimeout(catalogPushTimerRef.current);
      catalogPushTimerRef.current = window.setTimeout(() => {
        const snapshot = storageService.getCustomCatalog();
        runCloudTask(() => pushCatalogPrefsToCloud(firebaseUser.uid, snapshot));
      }, 600);
    });
    return () => {
      unsub();
      if (catalogPushTimerRef.current) window.clearTimeout(catalogPushTimerRef.current);
    };
  }, [firebaseUser, runCloudTask]);

  // Real-time cloud sync for custom categories across devices
  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = subscribeCategories(() => {
      if (suppressCategoriesPushRef.current) return;
      if (categoriesPushTimerRef.current) window.clearTimeout(categoriesPushTimerRef.current);
      categoriesPushTimerRef.current = window.setTimeout(() => {
        const snapshot = getCustomCategories();
        runCloudTask(() => pushCustomCategoriesToCloud(firebaseUser.uid, snapshot));
      }, 400);
    });
    return () => {
      unsub();
      if (categoriesPushTimerRef.current) window.clearTimeout(categoriesPushTimerRef.current);
    };
  }, [firebaseUser, runCloudTask]);

  const handleJoinSharedList = useCallback(async (rawCode: string) => {
    const code = normalizeInviteCode(rawCode);
    if (!code || code.length < 4) {
      throw new Error('Digite um código válido (ex: MP-7892).');
    }

    if (!firebaseUser) {
      pendingInviteCodeRef.current = code;
      setIsAuthModalOpen(true);
      triggerFamilyToast(
        'MercadoPro',
        'avatar_cart',
        `Entre ou crie seu usuário para acessar a lista ${code}.`
      );
      return;
    }

    const joined = await joinSharedListByCode(code, firebaseUser.uid, userRef.current);
    (joined.recentActivity || []).forEach(a => {
      if (a?.id) seenActivityIdsRef.current.add(a.id);
    });
    sharedListsRef.current = [
      joined,
      ...sharedListsRef.current.filter(l => l.id !== joined.id),
    ];
    mergeAndApplyLists();
    navigateToTab('lists', joined.id);
    soundService.playSuccessSound();
    triggerFamilyToast(
      userRef.current.name || 'Você',
      userRef.current.avatar || 'avatar_cart',
      `Entrou na lista "${joined.name}" ao vivo!`
    );
  }, [firebaseUser, mergeAndApplyLists, triggerFamilyToast]);

  // Propagate profile name/avatar edits to active shared lists so partners see updates right away
  const syncProfileToSharedLists = useCallback((updatedProfile: UserProfile) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const cleanName = (updatedProfile.name?.trim() || updatedProfile.username || 'Usuário').slice(0, 60);
    const cleanAvatar = safeAvatarForCloud(updatedProfile.avatar);

    sharedListsRef.current.forEach(list => {
      if (!list.isShared) return;
      const memberIdx = (list.members || []).findIndex(m => m.id === uid);
      if (memberIdx === -1) return;
      const currentMember = list.members[memberIdx];
      if (currentMember.name === cleanName && currentMember.avatar === cleanAvatar) return;

      const updatedMembers = list.members.map(m =>
        m.id === uid ? { ...m, name: cleanName, avatar: cleanAvatar } : m
      );
      const nextList: ShoppingList = {
        ...list,
        members: updatedMembers,
        updatedAt: Date.now(),
      };
      runCloudTask(() => pushListToCloud(uid, nextList, updatedProfile));
    });
  }, [firebaseUser, runCloudTask]);

  const handleAuthenticated = async (
    fbUser: FirebaseUser,
    profile: UserProfile,
    isNewAccount: boolean
  ) => {
    handledUidRef.current = fbUser.uid;
    setFirebaseUser(fbUser);
    setUser(profile);
    userRef.current = profile;
    storageService.saveUserProfile(profile);
    setIsAuthModalOpen(false);
    setHasDismissedAuth(true);
    soundService.playSuccessSound();

    if (isNewAccount) {
      await hydrateFromCloud(fbUser.uid, true, profile);
    }

    // If user opened an #invite=CODE link before logging in, join automatically now!
    if (pendingInviteCodeRef.current) {
      const code = pendingInviteCodeRef.current;
      pendingInviteCodeRef.current = null;
      try {
        const joined = await joinSharedListByCode(code, fbUser.uid, profile);
        (joined.recentActivity || []).forEach(a => {
          if (a?.id) seenActivityIdsRef.current.add(a.id);
        });
        sharedListsRef.current = [
          joined,
          ...sharedListsRef.current.filter(l => l.id !== joined.id),
        ];
        mergeAndApplyLists();
        setActiveTab('lists');
        setSelectedListId(joined.id);
        triggerFamilyToast(profile.name || 'Você', profile.avatar || 'avatar_cart', `Entrou na lista "${joined.name}"!`);
        return;
      } catch (err: any) {
        triggerFamilyToast('Convite', 'avatar_cart', err?.message || 'Não foi possível entrar na lista.');
      }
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

  const clearLocalSessionState = () => {
    if (catalogPushTimerRef.current) {
      window.clearTimeout(catalogPushTimerRef.current);
      catalogPushTimerRef.current = null;
    }
    if (categoriesPushTimerRef.current) {
      window.clearTimeout(categoriesPushTimerRef.current);
      categoriesPushTimerRef.current = null;
    }
    handledUidRef.current = null;
    privateListsRef.current = [];
    sharedListsRef.current = [];
    seenActivityIdsRef.current.clear();
    pendingInviteCodeRef.current = null;
    setFirebaseUser(null);
    suppressCatalogPushRef.current = true;
    suppressCategoriesPushRef.current = true;
    storageService.resetAllData();
    clearLocalContacts();
    setSavedContacts([]);
    saveCustomCategories([]);
    suppressCatalogPushRef.current = false;
    suppressCategoriesPushRef.current = false;
    const persistedTheme = getStoredThemePreference() || 'light';
    const cleanGuestUser: UserProfile = { ...DEFAULT_USER, theme: persistedTheme };
    userRef.current = cleanGuestUser;
    setUser(cleanGuestUser);
    applyTheme(persistedTheme);
    setLists([]);
    setHistory([]);
    setSelectedListId(null);
    setIsSupermarketMode(false);
    setSupermarketList(null);
    setIsQuickAddOpen(false);
    setIsQrScannerOpen(false);
    setActiveTab('dashboard');
    setSyncState('synced');
    lastSummaryJsonRef.current = '';
    setHasDismissedAuth(false);
    setAuthSessionKey(k => k + 1);
    setIsAuthModalOpen(true);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore logout error
    }
    clearLocalSessionState();
  };

  const handleAccountDeleted = () => {
    clearLocalSessionState();
    triggerFamilyToast('MercadoPro', 'avatar_cart', 'Sua conta foi excluída permanentemente.');
  };

  // Immediately kick out and clear local session if admin deletes/revokes this account while online
  const clearSessionRef = useRef(clearLocalSessionState);
  clearSessionRef.current = clearLocalSessionState;
  const familyToastRef = useRef(triggerFamilyToast);
  familyToastRef.current = triggerFamilyToast;

  useEffect(() => {
    if (!firebaseUser || isAdminEmail(firebaseUser.email)) return;
    const unsubscribe = onSnapshot(
      doc(db, 'revokedUsers', firebaseUser.uid),
      snap => {
        if (snap.exists()) {
          logoutUser().catch(() => {});
          clearSessionRef.current();
          familyToastRef.current(
            'MercadoPro',
            'avatar_cart',
            'Esta conta foi excluída pelo administrador.'
          );
        }
      },
      () => {
        // Ignore offline/permission errors to avoid disrupting normal sessions
      }
    );
    return unsubscribe;
  }, [firebaseUser]);

  const handleEmailReloginRequired = async (newEmail: string) => {
    try {
      await logoutUser();
    } catch {
      // Ignore logout errors if token already expired
    }
    clearLocalSessionState();
    triggerFamilyToast(
      'E-mail confirmado!',
      'avatar_cart',
      newEmail
        ? `Entre agora com ${newEmail} e sua senha.`
        : 'Entre agora usando seu novo e-mail e sua senha.'
    );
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

  // (familyToast state moved above real-time listener)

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

  // Sync user's selected sound theme & enabled preference
  useEffect(() => {
    soundService.setEnabled(user.soundEnabled);
    soundService.setTheme(user.soundTheme || 'classic');
  }, [user.soundEnabled, user.soundTheme]);

  // Register Service Worker for background/lock-screen notifications & handle notification taps
  useEffect(() => {
    registerServiceWorker();

    const unsub = subscribeNotificationNavigation(listId => {
      setIsSupermarketMode(false);
      setActiveTab('lists');
      setSelectedListId(listId);
    });

    if (typeof window !== 'undefined' && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      const openListId = params.get('openList');
      if (openListId) {
        setActiveTab('lists');
        setSelectedListId(openListId);
        params.delete('openList');
        const nextSearch = params.toString();
        window.history.replaceState(
          null,
          '',
          window.location.pathname + (nextSearch ? `?${nextSearch}` : '') + window.location.hash
        );
      }
    }

    return unsub;
  }, []);

  const handleToggleTheme = () => {
    // Direct toggle between light and dark; persists until user changes it again
    const isCurrentlyDark =
      user.theme === 'dark' ||
      (user.theme === 'system' &&
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    const nextTheme: ThemeMode = isCurrentlyDark ? 'light' : 'dark';
    const updated = { ...user, theme: nextTheme };
    saveThemePreference(nextTheme);
    setUser(updated);
    userRef.current = updated;
    storageService.saveUserProfile(updated);
    if (firebaseUser) {
      runCloudTask(() => pushProfileToCloud(firebaseUser.uid, updated));
    }
    applyTheme(nextTheme);
  };

  // Handle invite code in URL hash (e.g. #invite=MP-7892) from QR Code or link
  useEffect(() => {
    const readInviteHash = () => {
      if (typeof window === 'undefined' || !window.location.hash) return;
      const match = window.location.hash.match(/invite=([A-Za-z0-9-]+)/);
      if (match && match[1]) {
        const code = normalizeInviteCode(match[1]);
        pendingInviteCodeRef.current = code;
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };
    readInviteHash();
    window.addEventListener('hashchange', readInviteHash);
    return () => window.removeEventListener('hashchange', readInviteHash);
  }, []);

  useEffect(() => {
    if (!authReady || !pendingInviteCodeRef.current) return;
    if (!firebaseUser) {
      setIsAuthModalOpen(true);
      return;
    }
    const code = pendingInviteCodeRef.current;
    pendingInviteCodeRef.current = null;
    handleJoinSharedList(code).catch((err: any) => {
      triggerFamilyToast('Convite', 'avatar_cart', err?.message || 'Não foi possível entrar na lista.');
    });
  }, [authReady, firebaseUser, handleJoinSharedList, triggerFamilyToast]);

  // Find currently selected list (only active lists can receive new products via +)
  const currentList = selectedListId ? lists.find(l => l.id === selectedListId) : null;
  const activeLists = useMemo(() => lists.filter(l => l.status === 'active'), [lists]);
  const targetListForQuickAdd = (isSupermarketMode && supermarketList)
    ? (activeLists.find(l => l.id === supermarketList.id) || (supermarketList.status === 'active' ? supermarketList : null))
    : ((currentList && currentList.status === 'active' ? currentList : null) || activeLists[0] || null);

  const handleTriggerQuickAdd = () => {
    if (activeLists.length === 0) {
      setIsQuickAddOpen(false);
      setIsCreateListOpen(true);
    } else {
      setIsQuickAddOpen(true);
    }
  };

  // LIST OPERATIONS
  const handleCreateList = (listData: Partial<ShoppingList>) => {
    const ownerUid = firebaseUser?.uid || user.id;
    const created = storageService.createList({
      ...listData,
      ownerId: ownerUid,
      memberIds: [ownerUid],
      members: [
        {
          id: ownerUid,
          name: user.name?.trim() || user.username || 'Você',
          avatar: safeAvatarForCloud(user.avatar),
          role: 'owner',
          joinedAt: Date.now(),
        },
      ],
    });
    setLists(storageService.getLists());
    if (firebaseUser) {
      const entry = created.isShared
        ? createActivityEntry(created.id, user, 'join_list', `Criou a lista compartilhada "${created.name}"`)
        : null;
      if (entry) seenActivityIdsRef.current.add(entry.id);
      runCloudTask(() => pushListToCloud(firebaseUser.uid, created, user, entry));
    }
    navigateToTab('lists', created.id);
    soundService.playSuccessSound();
  };

  const handleUpdateList = (listId: string, updates: Partial<ShoppingList>) => {
    const previousList = storageService.getListById(listId);
    storageService.updateList(listId, updates);
    const all = storageService.getLists();
    setLists(all);
    const updatedList = all.find(l => l.id === listId);
    if (firebaseUser && updatedList) {
      const currentActor = userRef.current;
      const entry = updatedList.isShared
        ? createActivityEntry(
            listId,
            currentActor,
            'update_budget',
            updates.isShared === true
              ? `Ativou o compartilhamento ao vivo da lista`
              : updates.budget !== undefined
              ? `Atualizou o orçamento para R$ ${(updates.budget || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
              : `Atualizou os detalhes da lista`
          )
        : null;
      if (entry) seenActivityIdsRef.current.add(entry.id);
      const turnedSharedOn = Boolean(previousList && !previousList.isShared && updatedList.isShared);
      const turnedSharedOff = Boolean(previousList && previousList.isShared && !updatedList.isShared);
      runCloudTask(() =>
        pushListToCloud(firebaseUser.uid, updatedList, currentActor, entry, {
          cleanupPrivate: turnedSharedOn,
          cleanupShared: turnedSharedOff,
        })
      );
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

  const isListCreator = (list: ShoppingList, currentUid?: string | null): boolean => {
    if (!list.isShared) return true;
    if (!list.ownerId || list.ownerId === 'usr_me') return true;
    if (currentUid && list.ownerId === currentUid) return true;
    return false;
  };

  const getListCreatorName = (list: ShoppingList): string => {
    const fromOwnerField = list.ownerName?.trim();
    if (fromOwnerField) return fromOwnerField;
    const ownerMember = (list.members || []).find(
      m => m.id === list.ownerId || m.role === 'owner'
    );
    return ownerMember?.name?.trim() || 'outro usuário';
  };

  const handleDeleteList = (listId: string) => {
    const target = storageService.getListById(listId) || lists.find(l => l.id === listId);
    if (!target) return;

    const currentUid = firebaseUser?.uid || userRef.current.id;
    if (!isListCreator(target, currentUid)) {
      const creatorName = getListCreatorName(target);
      setDeleteAlert({
        title: 'Somente quem criou pode apagar',
        message: `Esta lista compartilhada ("${target.name}") foi criada por ${creatorName}. Apenas quem criou a lista tem permissão para apagá-la.`,
      });
      return;
    }

    setListToDelete({ id: target.id, name: target.name });
  };

  const handleConfirmDeleteList = () => {
    if (!listToDelete) return;
    const deletedId = listToDelete.id;
    const targetList = storageService.getListById(deletedId) || lists.find(l => l.id === deletedId);
    const currentUid = firebaseUser?.uid || userRef.current.id;

    if (targetList && !isListCreator(targetList, currentUid)) {
      const creatorName = getListCreatorName(targetList);
      setListToDelete(null);
      setDeleteAlert({
        title: 'Somente quem criou pode apagar',
        message: `Esta lista compartilhada ("${targetList.name}") foi criada por ${creatorName}. Apenas quem criou a lista tem permissão para apagá-la.`,
      });
      return;
    }

    // Keep ref snapshots in sync immediately so concurrent realtime snapshots don't resurrect the deleted list
    privateListsRef.current = privateListsRef.current.filter(l => l.id !== deletedId);
    sharedListsRef.current = sharedListsRef.current.filter(l => l.id !== deletedId);
    storageService.deleteList(deletedId);
    setLists(storageService.getLists());

    if (selectedListId === deletedId) {
      setSelectedListId(null);
    }
    setListToDelete(null);

    if (firebaseUser && targetList) {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      setSyncState(isOffline ? 'offline' : 'syncing');
      deleteListFromCloud(firebaseUser.uid, {
        id: targetList.id,
        isShared: targetList.isShared,
        inviteCode: targetList.inviteCode,
        ownerId: targetList.ownerId,
      })
        .then(() => {
          recomputeSyncState();
          soundService.playSuccessSound();
        })
        .catch(err => {
          console.error('MercadoPro delete list error:', err);
          // Roll back local removal so the UI matches Firestore truth
          if (targetList.isShared) {
            sharedListsRef.current = [
              targetList,
              ...sharedListsRef.current.filter(l => l.id !== targetList.id),
            ];
          } else {
            privateListsRef.current = [
              targetList,
              ...privateListsRef.current.filter(l => l.id !== targetList.id),
            ];
          }
          mergeAndApplyLists();

          const errMsg = err instanceof Error ? err.message : String(err);
          const isPermissionIssue =
            errMsg.includes('NOT_LIST_OWNER') ||
            errMsg.includes('permission-denied') ||
            errMsg.includes('Missing or insufficient permissions');

          if (isPermissionIssue) {
            const creatorName = getListCreatorName(targetList);
            setDeleteAlert({
              title: 'Somente quem criou pode apagar',
              message: `Esta lista compartilhada ("${targetList.name}") foi criada por ${creatorName}. Apenas quem criou a lista tem permissão para apagá-la.`,
            });
          } else {
            setDeleteAlert({
              title: 'Não foi possível apagar agora',
              message: 'Verifique sua conexão com a internet e tente excluir a lista novamente.',
            });
          }
          setSyncState(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
        });
    } else {
      soundService.playSuccessSound();
    }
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

  const syncListById = (
    listId: string,
    activityAction?: ActivityLogItem['action'],
    activityDetails?: string
  ) => {
    const fresh = storageService.getListById(listId);
    if (!fresh) return;
    let entry: ActivityLogItem | null = null;
    if (fresh.isShared && activityAction && activityDetails) {
      entry = createActivityEntry(listId, userRef.current, activityAction, activityDetails);
      seenActivityIdsRef.current.add(entry.id);
      const nextActivity = appendActivity(fresh, entry);
      storageService.updateList(listId, { recentActivity: nextActivity });
      setLists(storageService.getLists());
    }
    if (firebaseUser) {
      const latest = storageService.getListById(listId) || fresh;
      runCloudTask(() => pushListToCloud(firebaseUser.uid, latest, userRef.current, entry));
    }
  };

  const checkDuplicateAndPrompt = (
    targetList: ShoppingList,
    itemName: string,
    pendingQty: number,
    pendingNote?: string,
    pendingUnitPrice?: number
  ): boolean => {
    const incomingKey = normalizeItemName(itemName);
    const existing = targetList.items.find(i => normalizeItemName(i.name) === incomingKey);
    if (!existing) return false;

    const myNames = new Set(
      [
        userRef.current.name?.trim(),
        userRef.current.username?.trim(),
        'Você',
        'voce',
      ]
        .filter(Boolean)
        .map(s => (s as string).toLowerCase())
    );
    const addedByName = (existing.addedBy?.name || '').trim();
    const addedByOther = Boolean(
      targetList.isShared &&
        addedByName &&
        !myNames.has(addedByName.toLowerCase()) &&
        !existing.addedBy?.isCurrentUser
    );

    setDuplicatePrompt({
      id: `dup_${existing.id}_${Date.now()}`,
      listId: targetList.id,
      listName: targetList.name,
      isShared: targetList.isShared,
      existingItem: existing,
      initialAddQty: pendingQty > 0 ? pendingQty : 1,
      addedByOther,
      otherPersonName: addedByName || 'Outra pessoa',
      otherPersonAvatar: existing.addedBy?.avatar || 'avatar_cart',
      pendingNote,
      pendingUnitPrice,
    });
    return true;
  };

  const handleConfirmDuplicateAdd = (prompt: DuplicateItemPrompt, addQty: number) => {
    const freshList = storageService.getListById(prompt.listId);
    const existing = freshList?.items.find(i => i.id === prompt.existingItem.id);
    if (!freshList || !existing) {
      setDuplicatePrompt(null);
      return;
    }

    const nextQty = Math.round((existing.quantity + addQty) * 100) / 100;
    const updates: Partial<ListItem> = { quantity: nextQty };
    if (!existing.note && prompt.pendingNote?.trim()) {
      updates.note = prompt.pendingNote.trim();
    }
    if ((existing.unitPrice === undefined || existing.unitPrice <= 0) && prompt.pendingUnitPrice && prompt.pendingUnitPrice > 0) {
      updates.unitPrice = prompt.pendingUnitPrice;
    }

    storageService.updateItem(prompt.listId, existing.id, updates);
    setLists(storageService.getLists());
    const addedLabel = Number.isInteger(addQty)
      ? String(addQty)
      : addQty.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    const totalLabel = Number.isInteger(nextQty)
      ? String(nextQty)
      : nextQty.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    syncListById(
      prompt.listId,
      'edit_item',
      `Somou +${addedLabel} ${existing.unit} em "${existing.name}" (total: ${totalLabel})`
    );
    soundService.playSuccessSound();
    setDuplicatePrompt(null);
  };

  // ITEM OPERATIONS
  const handleAddItemToList = (
    itemData: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'>,
    explicitListId?: string
  ) => {
    let listId = explicitListId || targetListForQuickAdd?.id;
    const candidateList = listId
      ? storageService.getListById(listId) || lists.find(l => l.id === listId)
      : undefined;

    if (!listId || !candidateList || candidateList.status !== 'active') {
      // Never add products to a completed/archived list — ask user to create a new list instead
      setIsQuickAddOpen(false);
      setIsCreateListOpen(true);
      return;
    }

    const targetList = candidateList;
    if (
      targetList &&
      checkDuplicateAndPrompt(
        targetList,
        itemData.name,
        itemData.quantity || 1,
        itemData.note,
        itemData.unitPrice
      )
    ) {
      return;
    }

    const currentActor = userRef.current;
    const enrichedItem: Omit<ListItem, 'id' | 'listId' | 'createdAt' | 'updatedAt'> = {
      ...itemData,
      addedBy: itemData.addedBy || {
        name: currentActor.name?.trim() || currentActor.username || 'Você',
        avatar: safeAvatarForCloud(currentActor.avatar),
        isCurrentUser: true,
      },
    };
    storageService.addItemToList(listId, enrichedItem);
    setLists(storageService.getLists());
    soundService.playAddSound();
    syncListById(listId, 'add_item', `Adicionou ${itemData.quantity}x ${itemData.name}`);
  };

  const handleUpdateItemQuantity = (listId: string, itemId: string, newQty: number) => {
    const item = storageService.getListById(listId)?.items.find(i => i.id === itemId);
    storageService.updateItem(listId, itemId, { quantity: newQty });
    setLists(storageService.getLists());
    syncListById(
      listId,
      'edit_item',
      item ? `Alterou "${item.name}" para ${newQty} ${item.unit}` : 'Alterou quantidade de um item'
    );
  };

  const handleUpdateItemPrice = (listId: string, itemId: string, newPrice: number | undefined) => {
    const item = storageService.getListById(listId)?.items.find(i => i.id === itemId);
    storageService.updateItem(listId, itemId, { unitPrice: newPrice });
    setLists(storageService.getLists());
    const priceLabel =
      newPrice !== undefined && newPrice > 0
        ? `R$ ${newPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
        : 'R$ 0,00';
    syncListById(
      listId,
      'edit_item',
      item ? `Definiu valor de "${item.name}": ${priceLabel}` : 'Atualizou preço de um item'
    );
  };

  const handleUpdateItemDetails = (
    listId: string,
    itemId: string,
    updates: Partial<Pick<ListItem, 'name' | 'category' | 'unit' | 'quantity' | 'note'>>
  ) => {
    const item = storageService.getListById(listId)?.items.find(i => i.id === itemId);
    storageService.updateItem(listId, itemId, updates);
    setLists(storageService.getLists());
    const nextName = updates.name || item?.name || 'item';
    syncListById(listId, 'edit_item', `Editou "${nextName}"`);
  };

  const handleToggleBought = (listId: string, itemId: string) => {
    const target = storageService.getListById(listId);
    if (!target) return;
    const item = target.items.find(i => i.id === itemId);
    if (!item) return;

    const currentActor = userRef.current;
    const willBeBought = !item.isBought;
    storageService.updateItem(listId, itemId, {
      isBought: willBeBought,
      boughtBy: willBeBought ? { name: currentActor.name, avatar: safeAvatarForCloud(currentActor.avatar) } : undefined,
    });
    setLists(storageService.getLists());
    syncListById(
      listId,
      willBeBought ? 'buy_item' : 'unbuy_item',
      willBeBought ? `Marcou "${item.name}" no carrinho` : `Desmarcou "${item.name}"`
    );
  };

  const handleDeleteItem = (listId: string, itemId: string) => {
    const item = storageService.getListById(listId)?.items.find(i => i.id === itemId);
    storageService.removeItem(listId, itemId);
    setLists(storageService.getLists());
    syncListById(listId, 'remove_item', item ? `Removeu "${item.name}" da lista` : 'Removeu um item');
  };

  const handleIncreaseExistingItemQuantity = (listId: string, itemId: string, additionalQty: number) => {
    const list = storageService.getListById(listId);
    const item = list?.items.find(i => i.id === itemId);
    if (item) {
      const nextQty = Math.round((item.quantity + additionalQty) * 10) / 10;
      storageService.updateItem(listId, itemId, {
        quantity: nextQty,
      });
      setLists(storageService.getLists());
      syncListById(listId, 'edit_item', `Alterou "${item.name}" para ${nextQty} ${item.unit}`);
    }
  };

  // CATALOG OPERATIONS
  const handleAddCatalogItemToList = (listId: string, catalogItem: CatalogItem, qty: number = 1) => {
    const targetList = storageService.getListById(listId) || lists.find(l => l.id === listId);
    if (targetList && checkDuplicateAndPrompt(targetList, catalogItem.name, qty)) {
      return;
    }

    const currentActor = userRef.current;
    storageService.addItemToList(listId, {
      name: catalogItem.name,
      category: catalogItem.category,
      quantity: qty,
      unit: catalogItem.defaultUnit,
      unitPrice: undefined, // Prices start clean so user inputs the real supermarket price in-store
      isBought: false,
      addedBy: {
        name: currentActor.name?.trim() || currentActor.username || 'Você',
        avatar: safeAvatarForCloud(currentActor.avatar),
        isCurrentUser: true,
      },
    });
    setLists(storageService.getLists());
    soundService.playAddSound();
    syncListById(listId, 'add_item', `Adicionou ${qty}x ${catalogItem.name}`);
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
          avatar: safeAvatarForCloud(user.avatar),
          isCurrentUser: true,
        },
      });
    });
    setLists(storageService.getLists());
    syncListById(listId, 'add_item', `Adicionou ${favorites.length} itens favoritos à lista`);
  };

  // SUPERMARKET IN-STORE MODE
  const handleStartSupermarketMode = (list: ShoppingList) => {
    setSupermarketList(list);
    setIsSupermarketMode(true);
  };

  const handleFinalizePurchase = (finalAmountPaid: number) => {
    if (!supermarketList) return;

    // Always read the freshest list snapshot so real prices, quantities and bought flags are preserved
    const freshList =
      storageService.getListById(supermarketList.id) ||
      lists.find(l => l.id === supermarketList.id) ||
      supermarketList;

    const finalizedItems = freshList.items.map(i => ({ ...i, isBought: true }));
    const itemsSum = finalizedItems.reduce(
      (sum, i) => sum + (i.unitPrice ? i.unitPrice * i.quantity : 0),
      0
    );
    const plannedBudget =
      freshList.budget || freshList.targetGoal || freshList.maxLimit || undefined;

    const record = storageService.addHistoryRecord({
      listId: freshList.id,
      name: freshList.name,
      date: new Date().toISOString().split('T')[0],
      budget: plannedBudget,
      totalEstimated: itemsSum,
      totalPaid: finalAmountPaid,
      itemCount: finalizedItems.length,
      boughtItemCount: finalizedItems.length,
      items: finalizedItems,
      participants: freshList.members.map(m => m.name),
    });

    // Mark list and all its items as completed/bought
    storageService.updateList(freshList.id, {
      status: 'completed',
      finalAmountPaid,
      completedAt: Date.now(),
      items: finalizedItems,
    });

    setLists(storageService.getLists());
    setHistory(storageService.getHistory());
    if (firebaseUser) {
      const updatedList = storageService.getListById(freshList.id);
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
    const sourceList = lists.find(l => l.id === record.listId);
    const sourceItems =
      record.items.some(i => (i.unitPrice || 0) > 0) || !sourceList
        ? record.items
        : sourceList.items;
    const plannedBudget =
      record.budget || sourceList?.budget || sourceList?.targetGoal || record.totalPaid || undefined;

    const ownerUid = firebaseUser?.uid || userRef.current.id;
    const newList = storageService.createList({
      name: `${record.name} (Reaproveitada)`,
      ownerId: ownerUid,
      memberIds: [ownerUid],
      members: [
        {
          id: ownerUid,
          name: userRef.current.name?.trim() || userRef.current.username || 'Você',
          avatar: safeAvatarForCloud(userRef.current.avatar),
          role: 'owner',
          joinedAt: Date.now(),
        },
      ],
      targetGoal: plannedBudget,
      budget: plannedBudget,
      items: sourceItems.map(item => ({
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

  // (Fake simulation handler removed in favor of real-time Firestore shared list collaboration)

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
    saveThemePreference('light');
    applyTheme('light');
    applyFontSize((freshUser.fontSize || 'normal') as FontSizeScale);
    soundService.setEnabled(freshUser.soundEnabled);
    soundService.playSuccessSound();
    setActiveTab('dashboard');
    setIsTourOpen(true);
  };

  // Mandatory login gate: users must sign in to save and use MercadoPro
  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-[#0F241B] via-[#123325] to-[#16A36A] flex flex-col items-center justify-center p-6 text-white">
        <div className="w-12 h-12 rounded-2xl border-4 border-white/25 border-t-white animate-spin mb-4" />
        <p className="text-sm font-bold tracking-wide text-emerald-50">
          Carregando MercadoPro...
        </p>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-[#0F241B] via-[#123325] to-[#16A36A] flex flex-col items-center justify-center p-4">
        <OfflineIndicator />
        <AuthGateModal
          key={`auth-gate-${authSessionKey}`}
          isOpen={!showStartupIntro}
          initialMode="login"
          canDismiss={false}
          onAuthenticated={handleAuthenticated}
        />

        {!showStartupIntro && <FloatingInstallMascot />}

        {/* REAL-TIME ADMIN BROADCASTS EVEN WHEN LOGGED OUT */}
        <BroadcastNoticeBanner
          message={!showStartupIntro ? activeBroadcast : null}
          onDismiss={id => {
            dismissBroadcastId(id);
            setActiveBroadcast(null);
          }}
        />

        {showStartupIntro && (
          <AppStartupIntro
            userName={user.name}
            activeListsCount={0}
            favoritesCount={0}
            onFinish={handleStartupIntroFinish}
          />
        )}
      </div>
    );
  }

  // If in active supermarket mode, render full-screen supermarket view
  if (isSupermarketMode && supermarketList) {
    const freshList = lists.find(l => l.id === supermarketList.id) || supermarketList;
    return (
      <>
        <OfflineIndicator />
        <SupermarketModeView
          list={freshList}
          onExit={() => setIsSupermarketMode(false)}
          onToggleBought={itemId => handleToggleBought(freshList.id, itemId)}
          onUpdateQuantity={(itemId, qty) => handleUpdateItemQuantity(freshList.id, itemId, qty)}
          onUpdatePrice={(itemId, price) => handleUpdateItemPrice(freshList.id, itemId, price)}
          onFinalizePurchase={handleFinalizePurchase}
          onAddItem={itemData => {
            handleAddItemToList(itemData, freshList.id);
          }}
          onDeleteItem={itemId => handleDeleteItem(freshList.id, itemId)}
          onOpenQuickAdd={() => setIsQuickAddOpen(true)}
          onUpdateBudget={newLimit => {
            handleUpdateList(freshList.id, { budget: newLimit, maxLimit: newLimit });
          }}
          onOpenFaq={() => setIsFaqOpen(true)}
        />

        {/* QUICK ADD FULL-SCREEN IN SUPERMARKET MODE */}
        <QuickAddDrawer
          isOpen={isQuickAddOpen}
          onClose={() => setIsQuickAddOpen(false)}
          listId={freshList.status === 'active' ? freshList.id : ''}
          availableLists={activeLists}
          existingItems={freshList.status === 'active' ? freshList.items : []}
          onAddItem={(itemData, chosenListId) => {
            handleAddItemToList(itemData, chosenListId || (freshList.status === 'active' ? freshList.id : undefined));
          }}
          onUpdateExistingQuantity={(itemId, addQty, chosenListId) => {
            const targetId = chosenListId || (freshList.status === 'active' ? freshList.id : undefined);
            if (targetId) handleIncreaseExistingItemQuantity(targetId, itemId, addQty);
          }}
          onCreateList={() => {
            setIsQuickAddOpen(false);
            setIsSupermarketMode(false);
            setIsCreateListOpen(true);
          }}
          currentUser={{ name: user.name || 'Você', avatar: user.avatar || 'avatar_cart' }}
        />

        {/* DUPLICATE ITEM ALERT MODAL IN SUPERMARKET MODE */}
        <DuplicateItemAlertModal
          prompt={duplicatePrompt}
          onConfirmAdd={handleConfirmDuplicateAdd}
          onClose={() => setDuplicatePrompt(null)}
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

        {/* SUPER CELEBRATION OVERLAY IN SUPERMARKET MODE */}
        <SharedActivityCelebration
          event={familyToast}
          onClose={() => setFamilyToast(null)}
          onOpenList={listId => {
            setIsSupermarketMode(false);
            navigateToTab('lists', listId);
          }}
        />

        {/* REAL-TIME ADMIN BROADCASTS IN SUPERMARKET MODE */}
        <BroadcastNoticeBanner
          message={activeBroadcast}
          onDismiss={id => {
            dismissBroadcastId(id);
            setActiveBroadcast(null);
          }}
        />

        {/* REAL-TIME @USERNAME LIST INVITES IN SUPERMARKET MODE */}
        {!showStartupIntro && !activeBroadcast && incomingInvites.length > 0 && (
          <PendingInvitesBanner
            invites={incomingInvites}
            onAccept={handleAcceptDirectInvite}
            onDecline={handleDeclineDirectInvite}
            savedContacts={savedContacts}
          />
        )}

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

      {/* REAL-TIME @USERNAME LIST INVITES */}
      {!showStartupIntro && !activeBroadcast && incomingInvites.length > 0 && (
        <PendingInvitesBanner
          invites={incomingInvites}
          onAccept={handleAcceptDirectInvite}
          onDecline={handleDeclineDirectInvite}
          savedContacts={savedContacts}
        />
      )}

      {/* Super Real-Time Shared List Celebration Animation */}
      <SharedActivityCelebration
        event={familyToast}
        onClose={() => setFamilyToast(null)}
        onOpenList={listId => navigateToTab('lists', listId)}
      />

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
          contactsCount={savedContacts.length}
          currentTheme={user.theme as ThemeMode}
          onToggleTheme={handleToggleTheme}
          onOpenFaq={() => setIsFaqOpen(true)}
          isAdmin={isAdminEmail(firebaseUser?.email)}
        />

        {/* Dynamic View Container (proper mobile bottom padding so content never hides behind navigation/FAB) */}
        <main className="w-full px-3.5 sm:px-6 lg:px-8 pt-3.5 sm:pt-6 pb-28 md:pb-12 flex-1 overflow-x-clip">
          <motion.div
            key={activeTab === 'lists' && currentList ? `list-detail-${currentList.id}` : activeTab}
            custom={navDirection}
            variants={pageTransitionVariants}
            initial="initial"
            animate="animate"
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
                      onUpdateItem={(itemId, updates) => handleUpdateItemDetails(currentList.id, itemId, updates)}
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
                      onJoinSharedList={handleJoinSharedList}
                      onOpenScanner={() => setIsQrScannerOpen(true)}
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

              {activeTab === 'contacts' && (
                <ContactsView
                  contacts={savedContacts}
                  onSaveContact={handleSaveContact}
                  onDeleteContact={handleDeleteContact}
                  lists={lists}
                  currentUserId={firebaseUser?.uid}
                  currentUser={user}
                  onCreateNewList={() => setIsCreateListOpen(true)}
                  onShareListPrepared={prepared => {
                    handleUpdateList(prepared.id, {
                      isShared: true,
                      inviteCode: prepared.inviteCode,
                    });
                  }}
                />
              )}

              {activeTab === 'history' && (
                <HistoryView
                  history={history}
                  lists={lists}
                  onReuseHistoryList={handleReuseHistoryList}
                  onDeleteHistoryRecord={handleDeleteHistoryRecord}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileView
                  user={user}
                  onUpdateUser={updated => {
                    setUser(updated);
                    userRef.current = updated;
                    storageService.saveUserProfile(updated);
                    if (firebaseUser) {
                      runCloudTask(async () => {
                        await pushProfileToCloud(firebaseUser.uid, updated);
                        if (updated.username && updated.name) {
                          await syncClaimDisplayName(updated.username, updated.name);
                        }
                      });
                      syncProfileToSharedLists(updated);
                    }
                  }}
                  onOpenSettings={() => navigateToTab('settings', null)}
                  isCloudAuthenticated={Boolean(firebaseUser)}
                  syncState={syncState}
                  onOpenAuth={() => setIsAuthModalOpen(true)}
                  onLogout={handleLogout}
                  onAccountDeleted={handleAccountDeleted}
                  onEmailReloginRequired={handleEmailReloginRequired}
                  onForceSync={() => {
                    if (firebaseUser) {
                      hydrateFromCloud(firebaseUser.uid, false);
                    }
                  }}
                  isAdmin={isAdminEmail(firebaseUser?.email)}
                  contactsCount={savedContacts.length}
                  onOpenContacts={() => navigateToTab('contacts', null)}
                  onOpenAdmin={() => navigateToTab('admin', null)}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  user={user}
                  onUpdateUser={updated => {
                    if (updated.theme) {
                      saveThemePreference(updated.theme as ThemeMode);
                      applyTheme(updated.theme as ThemeMode);
                    }
                    setUser(updated);
                    userRef.current = updated;
                    storageService.saveUserProfile(updated);
                    if (firebaseUser) {
                      runCloudTask(() => pushProfileToCloud(firebaseUser.uid, updated));
                    }
                  }}
                  onChangeFontSize={scale => {
                    setUser(prev => {
                      const updated = { ...prev, fontSize: scale };
                      userRef.current = updated;
                      storageService.saveUserProfile(updated);
                      if (firebaseUser) {
                        runCloudTask(() => pushProfileToCloud(firebaseUser.uid, updated));
                      }
                      return updated;
                    });
                    applyFontSize(scale);
                  }}
                  onResetAllData={handleResetAllData}
                  onOpenProfile={() => navigateToTab('profile', null)}
                  onOpenFaq={() => setIsFaqOpen(true)}
                  onOpenIntro={() => setShowStartupIntro(true)}
                  onOpenTour={() => setIsTourOpen(true)}
                />
              )}

              {activeTab === 'admin' && isAdminEmail(firebaseUser?.email) && (
                <AdminDashboardView adminEmail={firebaseUser?.email || undefined} />
              )}
          </motion.div>
        </main>
      </div>

      {/* QUICK ADD FULL-SCREEN */}
      <QuickAddDrawer
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        listId={targetListForQuickAdd?.id || ''}
        availableLists={activeLists}
        existingItems={targetListForQuickAdd?.items || []}
        onAddItem={(itemData, chosenListId) => {
          handleAddItemToList(itemData, chosenListId || targetListForQuickAdd?.id);
        }}
        onUpdateExistingQuantity={(itemId, addQty, chosenListId) => {
          const targetId = chosenListId || targetListForQuickAdd?.id;
          if (targetId) {
            handleIncreaseExistingItemQuantity(targetId, itemId, addQty);
          }
        }}
        onCreateList={() => {
          setIsQuickAddOpen(false);
          setIsCreateListOpen(true);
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
          currentUserId={firebaseUser?.uid}
          currentUser={user}
          savedContacts={savedContacts}
          onSaveContact={handleSaveContact}
          onOpenScanner={() => setIsQrScannerOpen(true)}
        />
      )}

      {/* IN-APP QR CODE SCANNER (CONNECT TO PARTNER'S SHARED LIST) */}
      <QRScannerModal
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        onCodeDetected={handleJoinSharedList}
      />

      {/* EDIT PROFILE & AVATAR MODAL */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        user={user}
        onSave={updated => {
          setUser(updated);
          userRef.current = updated;
          storageService.saveUserProfile(updated);
          if (firebaseUser) {
            runCloudTask(() => pushProfileToCloud(firebaseUser.uid, updated));
            syncProfileToSharedLists(updated);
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

      {/* DELETE PERMISSION / ERROR ALERT MODAL */}
      <ConfirmModal
        isOpen={Boolean(deleteAlert)}
        title={deleteAlert?.title || 'Aviso'}
        description={deleteAlert?.message || ''}
        confirmText="Entendi"
        hideCancel={true}
        isDestructive={true}
        onConfirm={() => setDeleteAlert(null)}
        onClose={() => setDeleteAlert(null)}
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
        key={`auth-modal-${authSessionKey}`}
        isOpen={isAuthModalOpen && !showStartupIntro}
        initialMode="login"
        canDismiss={true}
        onDismiss={() => {
          setHasDismissedAuth(true);
          setIsAuthModalOpen(false);
        }}
        onAuthenticated={handleAuthenticated}
      />

      {/* REAL-TIME GLOBAL ANNOUNCEMENTS FROM ADMIN BJC */}
      <BroadcastNoticeBanner
        message={activeBroadcast}
        onDismiss={id => {
          dismissBroadcastId(id);
          setActiveBroadcast(null);
        }}
      />

      {/* DUPLICATE ITEM ALERT MODAL */}
      <DuplicateItemAlertModal
        prompt={duplicatePrompt}
        onConfirmAdd={handleConfirmDuplicateAdd}
        onClose={() => setDuplicatePrompt(null)}
      />

      {/* FLOATING INSTALL MASCOT (ONLY SHOWN WHEN APP IS NOT INSTALLED) */}
      {!showStartupIntro && <FloatingInstallMascot />}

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
