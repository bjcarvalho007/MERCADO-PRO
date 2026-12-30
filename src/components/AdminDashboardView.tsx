import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Users,
  ListChecks,
  Share2,
  History,
  KeyRound,
  BarChart3,
  RefreshCw,
  Search,
  MailCheck,
  AlertTriangle,
  Lock,
  Trash2,
  Eye,
  X,
  Check,
  Copy,
  ShoppingBag,
  Calendar,
  DollarSign,
  Loader2,
  ExternalLink,
  CheckCircle2,
  Clock,
  Archive,
  UserCheck,
  UserX,
  Sparkles,
} from 'lucide-react';
import {
  fetchAdminDashboardData,
  adminDeleteSharedList,
  AdminDashboardData,
  AdminUserRecord,
  AdminPrivateListRecord,
  AdminHistoryRecord,
  AdminInviteRecord,
} from '../services/admin';
import {
  ADMIN_EMAIL,
  isValidRealEmail,
  sendAdminEmailVerification,
} from '../services/auth';
import { ShoppingList } from '../types';
import { UserAvatar } from './UserAvatar';
import { ConfirmModal } from './ConfirmModal';

type AdminSubTab = 'users' | 'lists' | 'history' | 'invites' | 'summary';
type ListFilter = 'all' | 'shared' | 'private' | 'active' | 'completed';

interface AdminDashboardViewProps {
  adminEmail?: string;
}

interface UnifiedListItem {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  status: ShoppingList['status'];
  isShared: boolean;
  inviteCode?: string;
  itemCount: number;
  boughtCount: number;
  estimatedTotal: number;
  budget?: number;
  memberCount: number;
  updatedAt: number;
  createdAt: number;
  raw: ShoppingList | AdminPrivateListRecord;
}

const currencyFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function formatCurrency(value: number): string {
  return currencyFmt.format(Number.isFinite(value) ? value : 0);
}

function formatDateTime(ts?: number): string {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function formatDateShort(ts?: number): string {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function computeListEstimatedTotal(list: ShoppingList): number {
  return (list.items || []).reduce((acc, item) => {
    const qty = Number(item.quantity) || 0;
    const price = Number(item.unitPrice) || 0;
    return acc + qty * price;
  }, 0);
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  adminEmail = ADMIN_EMAIL,
}) => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [subTab, setSubTab] = useState<AdminSubTab>('users');

  // Verification flow state
  const [isSendingVerification, setIsSendingVerification] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Filters & search
  const [userSearch, setUserSearch] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [listFilter, setListFilter] = useState<ListFilter>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [inviteSearch, setInviteSearch] = useState('');

  // Modals & action states
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [selectedList, setSelectedList] = useState<UnifiedListItem | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<AdminHistoryRecord | null>(null);
  const [sharedListToDelete, setSharedListToDelete] = useState<UnifiedListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setActionToast({ type, text });
    window.setTimeout(() => {
      setActionToast(prev => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const result = await fetchAdminDashboardData();
      setData(result);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  // Escape key closes modals
  useEffect(() => {
    if (!selectedUser && !selectedList && !selectedHistory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedList) setSelectedList(null);
        else if (selectedHistory) setSelectedHistory(null);
        else if (selectedUser) setSelectedUser(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUser, selectedList, selectedHistory]);

  const handleSendVerification = async () => {
    setIsSendingVerification(true);
    setVerificationFeedback(null);
    try {
      await sendAdminEmailVerification();
      setVerificationFeedback({
        type: 'success',
        text: `Link de confirmação enviado para ${adminEmail}. Abra seu e-mail (confira também o Spam), clique no link e depois toque em "Já verifiquei — atualizar".`,
      });
    } catch (err) {
      setVerificationFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível enviar o e-mail de confirmação agora.',
      });
    } finally {
      setIsSendingVerification(false);
    }
  };

  const handleConfirmDeleteSharedList = async () => {
    if (!sharedListToDelete) return;
    setIsDeleting(true);
    try {
      await adminDeleteSharedList(sharedListToDelete.id, sharedListToDelete.inviteCode);
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          sharedLists: prev.sharedLists.filter(l => l.id !== sharedListToDelete.id),
          invites: prev.invites.filter(
            i =>
              i.listId !== sharedListToDelete.id &&
              (!sharedListToDelete.inviteCode ||
                i.inviteCode !== sharedListToDelete.inviteCode)
          ),
        };
      });
      if (selectedList?.id === sharedListToDelete.id) {
        setSelectedList(null);
      }
      showToast('success', `Lista compartilhada "${sharedListToDelete.name}" removida com sucesso.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'Não foi possível apagar esta lista compartilhada.'
      );
    } finally {
      setIsDeleting(false);
      setSharedListToDelete(null);
    }
  };

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    showToast('success', `Código ${code} copiado!`);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  // Lookups & Aggregations
  const userById = useMemo(() => {
    const map = new Map<string, AdminUserRecord>();
    (data?.users || []).forEach(u => map.set(u.id, u));
    return map;
  }, [data?.users]);

  const usernameByUid = useMemo(() => {
    const map = new Map<string, string>();
    (data?.usernames || []).forEach(claim => {
      if (claim.uid && claim.username) map.set(claim.uid, claim.username);
    });
    return map;
  }, [data?.usernames]);

  const unifiedLists = useMemo<UnifiedListItem[]>(() => {
    if (!data) return [];
    const seenSharedIds = new Set(data.sharedLists.map(l => l.id));

    const shared: UnifiedListItem[] = data.sharedLists.map(l => ({
      id: l.id,
      name: l.name,
      ownerId: l.ownerId,
      ownerName:
        l.ownerName ||
        userById.get(l.ownerId)?.name ||
        usernameByUid.get(l.ownerId) ||
        'Usuário',
      status: l.status,
      isShared: true,
      inviteCode: l.inviteCode,
      itemCount: (l.items || []).length,
      boughtCount: (l.items || []).filter(i => i.isBought).length,
      estimatedTotal: computeListEstimatedTotal(l),
      budget: l.budget,
      memberCount: (l.members || []).length || (l.memberIds || []).length || 1,
      updatedAt: l.updatedAt || l.createdAt || 0,
      createdAt: l.createdAt || 0,
      raw: l,
    }));

    const priv: UnifiedListItem[] = data.privateLists
      .filter(l => !seenSharedIds.has(l.id))
      .map(l => {
        const ownerId = l._ownerUid || l.ownerId;
        return {
          id: l.id,
          name: l.name,
          ownerId,
          ownerName:
            l.ownerName ||
            userById.get(ownerId)?.name ||
            usernameByUid.get(ownerId) ||
            'Usuário',
          status: l.status,
          isShared: Boolean(l.isShared),
          inviteCode: l.inviteCode,
          itemCount: (l.items || []).length,
          boughtCount: (l.items || []).filter(i => i.isBought).length,
          estimatedTotal: computeListEstimatedTotal(l),
          budget: l.budget,
          memberCount: (l.members || []).length || 1,
          updatedAt: l.updatedAt || l.createdAt || 0,
          createdAt: l.createdAt || 0,
          raw: l,
        };
      });

    return [...shared, ...priv].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [data, userById, usernameByUid]);

  const stats = useMemo(() => {
    const users = data?.users || [];
    const realEmailUsers = users.filter(u => isValidRealEmail(u.email || '')).length;
    const legacyUsers = users.length - realEmailUsers;

    const sharedCount = data?.sharedLists.length || 0;
    const privateOnlyCount = unifiedLists.filter(l => !l.isShared).length;
    const totalLists = unifiedLists.length;
    const activeLists = unifiedLists.filter(l => l.status === 'active').length;
    const completedLists = unifiedLists.filter(l => l.status === 'completed').length;
    const archivedLists = unifiedLists.filter(l => l.status === 'archived').length;

    const totalSharedMembers = (data?.sharedLists || []).reduce(
      (sum, l) => sum + ((l.members || []).length || (l.memberIds || []).length || 1),
      0
    );

    const history = data?.history || [];
    const totalVolume = history.reduce((sum, h) => sum + (Number(h.totalPaid) || 0), 0);
    const totalEstimatedVolume = history.reduce(
      (sum, h) => sum + (Number(h.totalEstimated) || 0),
      0
    );
    const invitesCount = data?.invites.length || 0;

    return {
      totalUsers: users.length,
      totalUsernames: data?.usernames.length || 0,
      realEmailUsers,
      legacyUsers,
      sharedCount,
      privateOnlyCount,
      totalLists,
      activeLists,
      completedLists,
      archivedLists,
      totalSharedMembers,
      historyCount: history.length,
      totalVolume,
      totalEstimatedVolume,
      invitesCount,
    };
  }, [data, unifiedLists]);

  const perUserStats = useMemo(() => {
    const map = new Map<
      string,
      { privateLists: number; sharedLists: number; purchases: number; totalSpent: number }
    >();

    const ensure = (uid: string) => {
      let cur = map.get(uid);
      if (!cur) {
        cur = { privateLists: 0, sharedLists: 0, purchases: 0, totalSpent: 0 };
        map.set(uid, cur);
      }
      return cur;
    };

    (data?.privateLists || []).forEach(l => {
      const uid = l._ownerUid || l.ownerId;
      if (uid) ensure(uid).privateLists += 1;
    });

    (data?.sharedLists || []).forEach(l => {
      const members = new Set<string>([l.ownerId, ...(l.memberIds || [])]);
      members.forEach(uid => {
        if (uid) ensure(uid).sharedLists += 1;
      });
    });

    (data?.history || []).forEach(h => {
      if (h._ownerUid) {
        const entry = ensure(h._ownerUid);
        entry.purchases += 1;
        entry.totalSpent += Number(h.totalPaid) || 0;
      }
    });

    return map;
  }, [data]);

  const filteredUsers = useMemo(() => {
    const list = data?.users || [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(u => {
      const handle = (u.username || usernameByUid.get(u.id) || '').toLowerCase();
      return (
        (u.name || '').toLowerCase().includes(q) ||
        handle.includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      );
    });
  }, [data?.users, userSearch, usernameByUid]);

  const filteredLists = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return unifiedLists.filter(l => {
      if (listFilter === 'shared' && !l.isShared) return false;
      if (listFilter === 'private' && l.isShared) return false;
      if (listFilter === 'active' && l.status !== 'active') return false;
      if (listFilter === 'completed' && l.status !== 'completed') return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.ownerName.toLowerCase().includes(q) ||
        (l.inviteCode || '').toLowerCase().includes(q)
      );
    });
  }, [unifiedLists, listFilter, listSearch]);

  const filteredHistory = useMemo(() => {
    const list = data?.history || [];
    const q = historySearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(h => {
      const owner = h._ownerUid ? userById.get(h._ownerUid) : undefined;
      const ownerHandle = h._ownerUid ? usernameByUid.get(h._ownerUid) || '' : '';
      return (
        (h.name || '').toLowerCase().includes(q) ||
        (owner?.name || '').toLowerCase().includes(q) ||
        ownerHandle.toLowerCase().includes(q) ||
        (h.participants || []).some(p => p.toLowerCase().includes(q))
      );
    });
  }, [data?.history, historySearch, userById, usernameByUid]);

  const filteredInvites = useMemo<AdminInviteRecord[]>(() => {
    const list = data?.invites || [];
    const q = inviteSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(inv => {
      const owner = userById.get(inv.ownerId);
      return (
        inv.inviteCode.toLowerCase().includes(q) ||
        inv.listName.toLowerCase().includes(q) ||
        (owner?.name || '').toLowerCase().includes(q)
      );
    });
  }, [data?.invites, inviteSearch, userById]);

  const topUsers = useMemo(() => {
    return (data?.users || [])
      .map(u => {
        const s = perUserStats.get(u.id) || {
          privateLists: 0,
          sharedLists: 0,
          purchases: 0,
          totalSpent: 0,
        };
        return { user: u, ...s };
      })
      .sort((a, b) => b.totalSpent - a.totalSpent || b.purchases - a.purchases || b.privateLists - a.privateLists)
      .slice(0, 6);
  }, [data?.users, perUserStats]);

  // Selected user drill-down datasets
  const selectedUserDetails = useMemo(() => {
    if (!selectedUser || !data) return null;
    const uid = selectedUser.id;
    const privLists = data.privateLists.filter(
      l => (l._ownerUid || l.ownerId) === uid
    );
    const sharedLists = data.sharedLists.filter(
      l => l.ownerId === uid || (l.memberIds || []).includes(uid)
    );
    const purchases = data.history.filter(h => h._ownerUid === uid);
    const totalSpent = purchases.reduce((sum, h) => sum + (Number(h.totalPaid) || 0), 0);
    return { privLists, sharedLists, purchases, totalSpent };
  }, [selectedUser, data]);

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto py-16 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#16A36A] to-emerald-400 text-white flex items-center justify-center shadow-lg shadow-[#16A36A]/25">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
            Carregando Painel Administrativo BJC
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Buscando usuários, listas, histórico e convites no Firebase...
          </p>
        </div>
      </div>
    );
  }

  // Error states (unauthorized / not_verified / permission_denied / network)
  if (data?.errorCode === 'unauthorized') {
    return (
      <div className="max-w-lg mx-auto py-16">
        <div className="bg-white dark:bg-[#1D2521] border border-red-200 dark:border-red-900/40 rounded-3xl p-8 text-center shadow-xs space-y-4">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-red-500/10 text-[#E05252] flex items-center justify-center">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
            Acesso Restrito
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            Esta área é exclusiva do administrador BJC ({ADMIN_EMAIL}).
          </p>
        </div>
      </div>
    );
  }

  if (data?.errorCode === 'not_verified') {
    return (
      <div className="max-w-xl mx-auto py-10 space-y-5">
        <div className="bg-white dark:bg-[#1D2521] border border-amber-300/60 dark:border-amber-700/50 rounded-3xl p-7 shadow-sm space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-13 h-13 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <MailCheck className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Segurança do Administrador
              </span>
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight">
                Confirme seu e-mail para liberar o Painel BJC
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                Por segurança máxima no servidor do Firebase, o acesso total só é liberado quando{' '}
                <strong className="text-gray-900 dark:text-white">{adminEmail}</strong> está verificado.
              </p>
            </div>
          </div>

          {verificationFeedback && (
            <div
              className={`p-3.5 rounded-2xl text-xs font-semibold leading-relaxed border ${
                verificationFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300/60 text-emerald-800 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/30 border-red-300/60 text-red-700 dark:text-red-200'
              }`}
            >
              {verificationFeedback.text}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleSendVerification}
              disabled={isSendingVerification}
              className="flex-1 py-3 px-4 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {isSendingVerification ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MailCheck className="w-4 h-4" />
              )}
              <span>Enviar link de confirmação</span>
            </button>

            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={isRefreshing}
              className="flex-1 py-3 px-4 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Já verifiquei — atualizar</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (data?.errorCode === 'permission_denied') {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-5">
        <div className="bg-white dark:bg-[#1D2521] border border-amber-300/60 dark:border-amber-700/50 rounded-3xl p-7 shadow-sm space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-13 h-13 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Ativação necessária no Firebase
              </span>
              <h2 className="text-xl font-extrabold text-gray-900 dark:text-white leading-tight">
                Publique as novas regras de segurança (firestore.rules)
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                O seu e-mail já está autorizado no aplicativo, mas o projeto{' '}
                <strong className="text-gray-900 dark:text-white">mercado-pro2027</strong> ainda
                não recebeu as regras atualizadas que liberam a leitura administrativa exclusiva para{' '}
                <strong className="text-gray-900 dark:text-white">{adminEmail}</strong>.
              </p>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700 rounded-2xl p-4 space-y-2.5 text-xs sm:text-sm text-gray-700 dark:text-gray-200">
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                Abra o arquivo <strong>firestore.rules</strong> na raiz do projeto e copie todo o conteúdo.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                No Firebase Console, acesse <strong>mercado-pro2027 → Firestore Database → Regras</strong>.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                Cole o conteúdo e clique em <strong>Publicar</strong>. Depois volte aqui e toque no botão abaixo.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={isRefreshing}
              className="py-3 px-5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Tentar novamente</span>
            </button>
            <a
              href="https://console.firebase.google.com/project/mercado-pro2027/firestore/rules"
              target="_blank"
              rel="noreferrer"
              className="py-3 px-5 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100 font-bold text-xs sm:text-sm flex items-center gap-2 transition active:scale-95"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Abrir Regras no Firebase</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (data?.errorCode === 'network') {
    return (
      <div className="max-w-lg mx-auto py-14">
        <div className="bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-3xl p-7 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
            Erro ao carregar dados
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            {data.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="mx-auto py-2.5 px-5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Tentar novamente</span>
          </button>
        </div>
      </div>
    );
  }

  const subTabs: { id: AdminSubTab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'users', label: 'Usuários', icon: Users, count: stats.totalUsers },
    { id: 'lists', label: 'Listas', icon: ListChecks, count: stats.totalLists },
    { id: 'history', label: 'Histórico', icon: History, count: stats.historyCount },
    { id: 'invites', label: 'Convites', icon: KeyRound, count: stats.invitesCount },
    { id: 'summary', label: 'Resumo', icon: BarChart3 },
  ];

  const listFilters: { id: ListFilter; label: string }[] = [
    { id: 'all', label: 'Todas' },
    { id: 'shared', label: 'Compartilhadas' },
    { id: 'private', label: 'Privadas' },
    { id: 'active', label: 'Ativas' },
    { id: 'completed', label: 'Concluídas' },
  ];

  const realPct = stats.totalUsers > 0 ? Math.round((stats.realEmailUsers / stats.totalUsers) * 100) : 0;
  const legacyPct = stats.totalUsers > 0 ? 100 - realPct : 0;
  const sharedPct = stats.totalLists > 0 ? Math.round((stats.sharedCount / stats.totalLists) * 100) : 0;
  const privatePct = stats.totalLists > 0 ? 100 - sharedPct : 0;
  const activePct = stats.totalLists > 0 ? Math.round((stats.activeLists / stats.totalLists) * 100) : 0;
  const completedPct = stats.totalLists > 0 ? Math.round((stats.completedLists / stats.totalLists) * 100) : 0;
  const archivedPct = stats.totalLists > 0 ? Math.max(0, 100 - activePct - completedPct) : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-24 md:pb-10">
      {/* Floating Action Toast */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {actionToast && (
              <motion.div
                initial={{ opacity: 0, y: -28, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.92 }}
                className={`fixed top-5 left-1/2 -translate-x-1/2 z-[180] w-[calc(100%-2rem)] max-w-sm px-4 py-3 rounded-2xl text-white text-xs sm:text-sm font-bold flex items-center gap-2.5 shadow-2xl pointer-events-none ${
                  actionToast.type === 'success'
                    ? 'bg-[#16A36A] shadow-[#16A36A]/40'
                    : 'bg-[#E05252] shadow-[#E05252]/40'
                }`}
              >
                {actionToast.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span className="leading-snug">{actionToast.text}</span>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Executive Admin Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F241B] via-[#133528] to-[#16A36A] text-white p-5 sm:p-6 shadow-lg shadow-[#16A36A]/15">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-emerald-300/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest bg-emerald-400/20 border border-emerald-300/30 text-emerald-100 px-2 py-0.5 rounded-full">
                  Exclusivo BJC
                </span>
                <span className="text-[11px] font-semibold text-emerald-100/80 truncate">
                  {adminEmail}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
                Painel Administrativo
              </h1>
              <p className="text-xs text-emerald-100/80 mt-0.5">
                Visão completa do MercadoPro · Atualizado em {formatDateTime(data?.fetchedAt)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="self-start sm:self-auto px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs flex items-center gap-2 transition active:scale-95 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Atualizando...' : 'Atualizar dados'}</span>
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Usuários Cadastrados
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            {stats.totalUsers}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            {stats.realEmailUsers} com e-mail · {stats.legacyUsers} antigas
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Listas Totais
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <ListChecks className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            {stats.totalLists}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            {stats.activeLists} ativas · {stats.completedLists} concluídas
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Compartilhadas ao Vivo
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Share2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            {stats.sharedCount}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            {stats.totalSharedMembers} participações no total
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Compras Concluídas
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            {stats.historyCount}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Registros no histórico global
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Volume Movimentado
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight truncate">
            {formatCurrency(stats.totalVolume)}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 truncate">
            Estimado: {formatCurrency(stats.totalEstimatedVolume)}
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Convites Ativos
            </span>
            <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            {stats.invitesCount}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Códigos MP-XXXX vigentes
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {subTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition active:scale-95 cursor-pointer border ${
                isActive
                  ? 'bg-[#16A36A] border-[#16A36A] text-white shadow-sm shadow-[#16A36A]/25'
                  : 'bg-white dark:bg-[#1D2521] border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-[#16A36A]/40'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB: USUÁRIOS */}
      {subTab === 'users' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={e => setUserSearch(e.target.value)}
              placeholder="Buscar por nome, @usuário ou e-mail..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
          </div>

          {filteredUsers.length === 0 ? (
            <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              Nenhum usuário encontrado com este filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredUsers.map(u => {
                const handle = u.username || usernameByUid.get(u.id);
                const hasRealEmail = isValidRealEmail(u.email || '');
                const uStats = perUserStats.get(u.id) || {
                  privateLists: 0,
                  sharedLists: 0,
                  purchases: 0,
                  totalSpent: 0,
                };
                const lastActive = u.updatedAt || u.createdAt;
                return (
                  <div
                    key={u.id}
                    className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs hover:border-[#16A36A]/35 transition flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar avatar={u.avatar} name={u.name} size="md" />
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-sm text-gray-900 dark:text-white truncate">
                            {u.name || 'Sem nome'}
                          </h3>
                          <p className="text-xs font-semibold text-[#16A36A] truncate">
                            @{handle || 'sem-username'}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                            {u.email || 'Sem e-mail cadastrado'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          hasRealEmail
                            ? 'bg-emerald-500/15 text-[#16A36A]'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {hasRealEmail ? 'E-mail real' : 'Conta antiga'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-center">
                      <div className="rounded-xl bg-gray-50 dark:bg-gray-800/40 py-2 px-1">
                        <p className="text-sm font-black text-gray-900 dark:text-white">
                          {uStats.privateLists + uStats.sharedLists}
                        </p>
                        <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                          Listas
                        </p>
                      </div>
                      <div className="rounded-xl bg-gray-50 dark:bg-gray-800/40 py-2 px-1">
                        <p className="text-sm font-black text-gray-900 dark:text-white">
                          {uStats.purchases}
                        </p>
                        <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                          Compras
                        </p>
                      </div>
                      <div className="rounded-xl bg-gray-50 dark:bg-gray-800/40 py-2 px-1">
                        <p className="text-xs font-black text-[#16A36A] truncate">
                          {formatCurrency(uStats.totalSpent)}
                        </p>
                        <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                          Gasto
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-gray-400 flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        Atualizado: {formatDateShort(lastActive)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#16A36A]/10 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver tudo</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: LISTAS */}
      {subTab === 'lists' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={listSearch}
                onChange={e => setListSearch(e.target.value)}
                placeholder="Buscar por nome da lista, dono ou código..."
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {listFilters.map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setListFilter(f.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    listFilter === f.id
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                      : 'bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-[#16A36A]/40'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredLists.length === 0 ? (
            <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              Nenhuma lista encontrada com este filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredLists.map(l => (
                <div
                  key={`${l.isShared ? 's' : 'p'}-${l.ownerId}-${l.id}`}
                  className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            l.isShared
                              ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                          }`}
                        >
                          {l.isShared ? 'Compartilhada' : 'Privada'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            l.status === 'active'
                              ? 'bg-emerald-500/15 text-[#16A36A]'
                              : l.status === 'completed'
                              ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {l.status === 'active'
                            ? 'Ativa'
                            : l.status === 'completed'
                            ? 'Concluída'
                            : 'Arquivada'}
                        </span>
                      </div>
                      <h3 className="font-extrabold text-sm text-gray-900 dark:text-white truncate">
                        {l.name}
                      </h3>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        Dono: <strong className="text-gray-700 dark:text-gray-200">{l.ownerName}</strong>
                        {l.isShared ? ` · ${l.memberCount} pessoa(s)` : ''}
                      </p>
                    </div>
                    <p className="text-sm font-black text-[#16A36A] shrink-0">
                      {formatCurrency(l.estimatedTotal)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-500 dark:text-gray-400">
                    <span>
                      {l.boughtCount}/{l.itemCount} itens pegos
                      {l.inviteCode && l.isShared ? ` · Cód: ${l.inviteCode}` : ''}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedList(l)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A] text-gray-700 dark:text-gray-200 hover:text-white text-[11px] font-bold transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver itens</span>
                      </button>
                      {l.isShared && (
                        <button
                          type="button"
                          onClick={() => setSharedListToDelete(l)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/30 hover:bg-[#E05252] text-[#E05252] hover:text-white text-[11px] font-bold transition cursor-pointer"
                          title="Excluir lista compartilhada"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Excluir</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: HISTÓRICO */}
      {subTab === 'history' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historySearch}
              onChange={e => setHistorySearch(e.target.value)}
              placeholder="Buscar compra por nome, usuário ou participante..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
          </div>

          {filteredHistory.length === 0 ? (
            <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              Nenhuma compra registrada no histórico.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredHistory.map(h => {
                const owner = h._ownerUid ? userById.get(h._ownerUid) : undefined;
                const handle = h._ownerUid ? usernameByUid.get(h._ownerUid) : undefined;
                const overBudget = h.budget ? h.totalPaid > h.budget : false;
                return (
                  <div
                    key={`${h._ownerUid || 'u'}-${h.id}`}
                    className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-sm text-gray-900 dark:text-white truncate">
                        {h.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDateTime(h.completedAt)}
                        </span>
                        <span>
                          Usuário:{' '}
                          <strong className="text-gray-700 dark:text-gray-200">
                            {owner?.name || (handle ? `@${handle}` : 'Usuário')}
                          </strong>
                        </span>
                        <span>
                          {h.boughtItemCount}/{h.itemCount} itens
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-black text-[#16A36A]">
                          {formatCurrency(h.totalPaid)}
                        </p>
                        {h.budget ? (
                          <p
                            className={`text-[10px] font-bold ${
                              overBudget ? 'text-[#E05252]' : 'text-gray-400'
                            }`}
                          >
                            Orçamento: {formatCurrency(h.budget)}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedHistory(h)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A] text-gray-700 dark:text-gray-200 hover:text-white text-xs font-bold transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Detalhes</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: CONVITES */}
      {subTab === 'invites' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inviteSearch}
              onChange={e => setInviteSearch(e.target.value)}
              placeholder="Buscar por código MP-XXXX, lista ou dono..."
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
          </div>

          {filteredInvites.length === 0 ? (
            <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              Nenhum código de convite ativo encontrado.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredInvites.map(inv => {
                const owner = userById.get(inv.ownerId);
                const handle = usernameByUid.get(inv.ownerId);
                return (
                  <div
                    key={inv.inviteCode}
                    className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-black text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2.5 py-1 rounded-xl">
                        {inv.inviteCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(inv.inviteCode)}
                        className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-[#16A36A] text-gray-600 dark:text-gray-300 hover:text-white transition cursor-pointer"
                        title="Copiar código"
                      >
                        {copiedCode === inv.inviteCode ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-gray-900 dark:text-white truncate">
                        {inv.listName}
                      </h4>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        Dono: {owner?.name || (handle ? `@${handle}` : inv.ownerId)}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Criado em {formatDateShort(inv.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: RESUMO */}
      {subTab === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Email types breakdown */}
          <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#16A36A]" />
              <span>Contas com e-mail real vs Contas antigas</span>
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-gray-700 dark:text-gray-200">E-mail real cadastrado</span>
                  <span className="text-[#16A36A]">
                    {stats.realEmailUsers} ({realPct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#16A36A] transition-all duration-500"
                    style={{ width: `${realPct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                    <UserX className="w-3.5 h-3.5 text-amber-500" />
                    Contas antigas (sem e-mail real)
                  </span>
                  <span className="text-amber-600 dark:text-amber-400">
                    {stats.legacyUsers} ({legacyPct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-500"
                    style={{ width: `${legacyPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Lists shared vs private */}
          <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
              <Share2 className="w-4 h-4 text-purple-500" />
              <span>Listas compartilhadas vs Privadas</span>
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-gray-700 dark:text-gray-200">Compartilhadas ao vivo</span>
                  <span className="text-purple-600 dark:text-purple-400">
                    {stats.sharedCount} ({sharedPct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-purple-500 transition-all duration-500"
                    style={{ width: `${sharedPct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-gray-700 dark:text-gray-200">Privadas</span>
                  <span className="text-gray-600 dark:text-gray-300">
                    {stats.privateOnlyCount} ({privatePct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-500 transition-all duration-500"
                    style={{ width: `${privatePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Status breakdown */}
          <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
              <Archive className="w-4 h-4 text-blue-500" />
              <span>Status das listas</span>
            </h3>
            <div className="space-y-3">
              {[
                { label: 'Ativas', count: stats.activeLists, pct: activePct, color: 'bg-[#16A36A]' },
                { label: 'Concluídas', count: stats.completedLists, pct: completedPct, color: 'bg-blue-500' },
                { label: 'Arquivadas', count: stats.archivedLists, pct: archivedPct, color: 'bg-amber-500' },
              ].map(row => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="text-gray-700 dark:text-gray-200">{row.label}</span>
                    <span className="text-gray-500 dark:text-gray-400">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color} transition-all duration-500`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top users */}
          <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs space-y-3">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Usuários mais ativos</span>
            </h3>
            {topUsers.length === 0 ? (
              <p className="text-xs text-gray-400">Sem dados suficientes ainda.</p>
            ) : (
              <div className="space-y-2.5">
                {topUsers.map((entry, idx) => {
                  const handle = entry.user.username || usernameByUid.get(entry.user.id);
                  return (
                    <button
                      key={entry.user.id}
                      type="button"
                      onClick={() => setSelectedUser(entry.user)}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 hover:bg-[#16A36A]/10 transition text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-black text-gray-400 w-5 text-center shrink-0">
                          {idx + 1}º
                        </span>
                        <UserAvatar avatar={entry.user.avatar} name={entry.user.name} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                            {entry.user.name || 'Sem nome'}
                          </p>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                            @{handle || 'usuario'} · {entry.purchases} compra(s)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-[#16A36A] shrink-0">
                        {formatCurrency(entry.totalSpent)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: USER DRILL-DOWN */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedUser && selectedUserDetails && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                onClick={() => setSelectedUser(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  onClick={e => e.stopPropagation()}
                  className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-2xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
                >
                  <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar avatar={selectedUser.avatar} name={selectedUser.name} size="lg" />
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-base text-gray-900 dark:text-white truncate">
                          {selectedUser.name || 'Usuário'}
                        </h3>
                        <p className="text-xs font-bold text-[#16A36A] truncate">
                          @{selectedUser.username || usernameByUid.get(selectedUser.id) || 'sem-username'}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                          {selectedUser.email || 'Sem e-mail cadastrado'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedUser(null)}
                      className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 hover:text-gray-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 overflow-y-auto space-y-5">
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/50">
                        <p className="text-lg font-black text-gray-900 dark:text-white">
                          {selectedUserDetails.privLists.length}
                        </p>
                        <p className="text-[10px] font-semibold text-gray-500">Listas Privadas</p>
                      </div>
                      <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/30">
                        <p className="text-lg font-black text-purple-600 dark:text-purple-400">
                          {selectedUserDetails.sharedLists.length}
                        </p>
                        <p className="text-[10px] font-semibold text-gray-500">Compartilhadas</p>
                      </div>
                      <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30">
                        <p className="text-sm sm:text-base font-black text-[#16A36A] truncate">
                          {formatCurrency(selectedUserDetails.totalSpent)}
                        </p>
                        <p className="text-[10px] font-semibold text-gray-500">
                          {selectedUserDetails.purchases.length} Compra(s)
                        </p>
                      </div>
                    </div>

                    {/* Shared Lists */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                        Listas Compartilhadas ({selectedUserDetails.sharedLists.length})
                      </h4>
                      {selectedUserDetails.sharedLists.length === 0 ? (
                        <p className="text-xs text-gray-400">Nenhuma lista compartilhada.</p>
                      ) : (
                        selectedUserDetails.sharedLists.map(l => (
                          <div
                            key={l.id}
                            className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 dark:text-white truncate">
                                {l.name}
                              </p>
                              <p className="text-[10px] text-gray-500">
                                {(l.items || []).length} itens · {(l.members || []).length} pessoa(s) ·{' '}
                                {l.ownerId === selectedUser.id ? 'Criador' : 'Participante'}
                              </p>
                            </div>
                            <span className="font-black text-[#16A36A] shrink-0">
                              {formatCurrency(computeListEstimatedTotal(l))}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Private Lists */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                        Listas Privadas ({selectedUserDetails.privLists.length})
                      </h4>
                      {selectedUserDetails.privLists.length === 0 ? (
                        <p className="text-xs text-gray-400">Nenhuma lista privada.</p>
                      ) : (
                        selectedUserDetails.privLists.map(l => (
                          <div
                            key={l.id}
                            className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 dark:text-white truncate">
                                {l.name}
                              </p>
                              <p className="text-[10px] text-gray-500">
                                {(l.items || []).length} itens · Status: {l.status}
                              </p>
                            </div>
                            <span className="font-black text-[#16A36A] shrink-0">
                              {formatCurrency(computeListEstimatedTotal(l))}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Purchase History */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                        Histórico de Compras ({selectedUserDetails.purchases.length})
                      </h4>
                      {selectedUserDetails.purchases.length === 0 ? (
                        <p className="text-xs text-gray-400">Nenhuma compra finalizada.</p>
                      ) : (
                        selectedUserDetails.purchases.map(h => (
                          <div
                            key={h.id}
                            className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 dark:text-white truncate">
                                {h.name}
                              </p>
                              <p className="text-[10px] text-gray-500">
                                {formatDateTime(h.completedAt)} · {h.boughtItemCount}/{h.itemCount} itens
                              </p>
                            </div>
                            <span className="font-black text-[#16A36A] shrink-0">
                              {formatCurrency(h.totalPaid)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-[10px] text-gray-400 break-all">
                      UID: {selectedUser.id} · Tema: {selectedUser.theme} · Atualizado em{' '}
                      {formatDateTime(selectedUser.updatedAt || selectedUser.createdAt)}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* MODAL: LIST ITEMS INSPECTOR */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedList && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                onClick={() => setSelectedList(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  onClick={e => e.stopPropagation()}
                  className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
                >
                  <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-base text-gray-900 dark:text-white truncate">
                        {selectedList.name}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Dono: {selectedList.ownerName} · {selectedList.boughtCount}/{selectedList.itemCount}{' '}
                        itens · Estimado: {formatCurrency(selectedList.estimatedTotal)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedList(null)}
                      className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 hover:text-gray-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 overflow-y-auto space-y-2">
                    {(selectedList.raw.items || []).length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-8">
                        Esta lista ainda não possui itens.
                      </p>
                    ) : (
                      (selectedList.raw.items || []).map(item => (
                        <div
                          key={item.id}
                          className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p
                              className={`font-bold truncate ${
                                item.isBought
                                  ? 'line-through text-gray-400'
                                  : 'text-gray-900 dark:text-white'
                              }`}
                            >
                              {item.name}
                            </p>
                            <p className="text-[10px] text-gray-500">
                              {item.quantity} {item.unit} · {item.category}
                              {item.addedBy?.name ? ` · por ${item.addedBy.name}` : ''}
                            </p>
                          </div>
                          <span className="font-bold text-gray-700 dark:text-gray-200 shrink-0">
                            {item.unitPrice
                              ? formatCurrency(item.quantity * item.unitPrice)
                              : '—'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* MODAL: HISTORY RECEIPT DETAILS */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedHistory && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[160] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                onClick={() => setSelectedHistory(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  onClick={e => e.stopPropagation()}
                  className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
                >
                  <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-base text-gray-900 dark:text-white truncate">
                        {selectedHistory.name}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {formatDateTime(selectedHistory.completedAt)} · Pago:{' '}
                        <strong className="text-[#16A36A]">
                          {formatCurrency(selectedHistory.totalPaid)}
                        </strong>
                        {selectedHistory.budget
                          ? ` · Orçamento: ${formatCurrency(selectedHistory.budget)}`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedHistory(null)}
                      className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 hover:text-gray-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 overflow-y-auto space-y-2">
                    {(selectedHistory.items || []).length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-8">
                        Nenhum item salvo neste registro.
                      </p>
                    ) : (
                      (selectedHistory.items || []).map(item => (
                        <div
                          key={item.id}
                          className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 dark:text-white truncate">
                              {item.name}
                            </p>
                            <p className="text-[10px] text-gray-500">
                              {item.quantity} {item.unit} · {item.category}
                            </p>
                          </div>
                          <span className="font-bold text-gray-700 dark:text-gray-200 shrink-0">
                            {item.unitPrice
                              ? formatCurrency(item.quantity * item.unitPrice)
                              : '—'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* CONFIRM DELETE SHARED LIST */}
      <ConfirmModal
        isOpen={Boolean(sharedListToDelete)}
        title="Excluir lista compartilhada?"
        description={
          sharedListToDelete
            ? `Como administrador BJC, deseja excluir definitivamente a lista compartilhada "${sharedListToDelete.name}" (de ${sharedListToDelete.ownerName}) e o código de convite vinculado? Esta ação não pode ser desfeita.`
            : ''
        }
        confirmText={isDeleting ? 'Excluindo...' : 'Sim, excluir lista'}
        cancelText="Cancelar"
        onConfirm={handleConfirmDeleteSharedList}
        onClose={() => !isDeleting && setSharedListToDelete(null)}
      />
    </div>
  );
};
