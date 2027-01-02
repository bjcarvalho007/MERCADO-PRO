import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Shield,
  Users,
  Megaphone,
  BarChart3,
  RefreshCw,
  Search,
  MailCheck,
  AlertTriangle,
  Lock,
  Trash2,
  Send,
  Clock,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Smartphone,
  ListChecks,
  Sparkles,
  Info,
  Power,
  PowerOff,
  UserCheck,
  UserX,
  Activity,
} from 'lucide-react';
import {
  fetchAdminDashboardData,
  adminDeleteUserAccount,
  AdminDashboardData,
  AdminUserRecord,
} from '../services/admin';
import {
  sendGlobalBroadcast,
  setBroadcastActive,
  deleteBroadcast,
} from '../services/broadcasts';
import {
  ADMIN_EMAIL,
  isAdminEmail,
  isValidRealEmail,
  sendAdminEmailVerification,
} from '../services/auth';
import { auth } from '../services/firebase';
import { BroadcastMessage, BroadcastType } from '../types';
import { UserAvatar } from './UserAvatar';
import { ConfirmModal } from './ConfirmModal';

type AdminSubTab = 'users' | 'broadcasts' | 'summary';
type UserFilter = 'all' | 'has_lists' | 'no_lists' | 'used_app' | 'real_email' | 'legacy';

interface AdminDashboardViewProps {
  adminEmail?: string;
}

const BROADCAST_TYPES: {
  id: BroadcastType;
  label: string;
  badgeClass: string;
  icon: React.ElementType;
}[] = [
  {
    id: 'info',
    label: 'Aviso',
    badgeClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    icon: Info,
  },
  {
    id: 'feature',
    label: 'Novidade',
    badgeClass: 'bg-emerald-500/15 text-[#16A36A]',
    icon: Sparkles,
  },
  {
    id: 'warning',
    label: 'Importante',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    icon: AlertTriangle,
  },
  {
    id: 'urgent',
    label: 'Urgente',
    badgeClass: 'bg-red-500/15 text-[#E05252]',
    icon: Megaphone,
  },
];

function formatDateTime(ts?: number): string {
  if (!ts) return 'Sem registro';
  try {
    return new Date(ts).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Sem registro';
  }
}

function formatRelative(ts?: number): string {
  if (!ts) return '—';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `há ${diffH}h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 30) return `há ${diffD} dia(s)`;
  return new Date(ts).toLocaleDateString('pt-BR');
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
  const [userFilter, setUserFilter] = useState<UserFilter>('all');

  // Broadcast composer state
  const [bcTitle, setBcTitle] = useState('');
  const [bcMessage, setBcMessage] = useState('');
  const [bcType, setBcType] = useState<BroadcastType>('info');
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);
  const [bcToDelete, setBcToDelete] = useState<BroadcastMessage | null>(null);
  const [busyBcId, setBusyBcId] = useState<string | null>(null);

  // User deletion state
  const [userToDelete, setUserToDelete] = useState<{
    record: AdminUserRecord;
    handle?: string;
  } | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [lastDeletedAccount, setLastDeletedAccount] = useState<{
    label: string;
    email?: string;
  } | null>(null);

  // Action toast
  const [actionToast, setActionToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setActionToast({ type, text });
    window.setTimeout(() => {
      setActionToast(prev => (prev?.text === text ? null : prev));
    }, 3600);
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

  const handleSendVerification = async () => {
    setIsSendingVerification(true);
    setVerificationFeedback(null);
    try {
      await sendAdminEmailVerification();
      setVerificationFeedback({
        type: 'success',
        text: `Link de confirmação enviado para ${adminEmail}. Abra seu e-mail (veja também no Spam), clique no link e toque em "Já verifiquei — atualizar".`,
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

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcTitle.trim() || !bcMessage.trim()) {
      showToast('error', 'Preencha título e mensagem antes de enviar.');
      return;
    }
    setIsSendingBroadcast(true);
    try {
      const created = await sendGlobalBroadcast({
        title: bcTitle,
        message: bcMessage,
        type: bcType,
      });
      setData(prev =>
        prev ? { ...prev, broadcasts: [created, ...prev.broadcasts] } : prev
      );
      setBcTitle('');
      setBcMessage('');
      setBcType('info');
      showToast('success', 'Aviso enviado em tempo real para todos os usuários!');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Erro ao enviar aviso.'
      );
    } finally {
      setIsSendingBroadcast(false);
    }
  };

  const handleToggleBroadcastActive = async (msg: BroadcastMessage) => {
    setBusyBcId(msg.id);
    try {
      const nextActive = !msg.active;
      await setBroadcastActive(msg.id, nextActive);
      setData(prev =>
        prev
          ? {
              ...prev,
              broadcasts: prev.broadcasts.map(b =>
                b.id === msg.id ? { ...b, active: nextActive } : b
              ),
            }
          : prev
      );
      showToast(
        'success',
        nextActive ? 'Aviso reativado para todos.' : 'Aviso encerrado.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Não foi possível atualizar o aviso.'
      );
    } finally {
      setBusyBcId(null);
    }
  };

  const handleConfirmDeleteBroadcast = async () => {
    if (!bcToDelete) return;
    setBusyBcId(bcToDelete.id);
    try {
      await deleteBroadcast(bcToDelete.id);
      setData(prev =>
        prev
          ? { ...prev, broadcasts: prev.broadcasts.filter(b => b.id !== bcToDelete.id) }
          : prev
      );
      showToast('success', 'Aviso excluído.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Não foi possível excluir o aviso.'
      );
    } finally {
      setBusyBcId(null);
      setBcToDelete(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    const { record, handle } = userToDelete;
    setBusyUserId(record.id);
    try {
      await adminDeleteUserAccount(record, handle);
      setData(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          users: prev.users.filter(u => u.id !== record.id),
          usernames: prev.usernames.filter(
            c => c.uid !== record.id && (!handle || c.username !== handle)
          ),
        };
      });
      const label = handle ? `@${handle}` : record.name || 'Conta';
      setLastDeletedAccount({
        label,
        email: record.email || undefined,
      });
      showToast('success', `${label} excluída e bloqueada imediatamente no app.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Não foi possível excluir esta conta.'
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const usernameByUid = useMemo(() => {
    const map = new Map<string, string>();
    (data?.usernames || []).forEach(c => {
      if (c.uid && c.username) map.set(c.uid, c.username);
    });
    return map;
  }, [data?.usernames]);

  const stats = useMemo(() => {
    const users = data?.users || [];
    const realEmailUsers = users.filter(u => isValidRealEmail(u.email || '')).length;
    const legacyUsers = users.length - realEmailUsers;
    const usersWithLists = users.filter(
      u =>
        u.hasLists === true ||
        (u.privateListsCount || 0) + (u.sharedListsCount || 0) > 0
    ).length;
    const usersWhoUsedApp = users.filter(
      u =>
        u.appUsed === true ||
        u.hasLists === true ||
        (u.privateListsCount || 0) + (u.sharedListsCount || 0) > 0 ||
        (u.loginCount || 0) > 1
    ).length;
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const activeLast7Days = users.filter(
      u => (u.lastSeenAt || u.lastLoginAt || u.updatedAt || 0) >= sevenDaysAgo
    ).length;
    const activeBroadcasts = (data?.broadcasts || []).filter(b => b.active).length;

    const deviceCounts = new Map<string, number>();
    users.forEach(u => {
      const label = u.lastDevice || 'Não identificado';
      deviceCounts.set(label, (deviceCounts.get(label) || 0) + 1);
    });

    return {
      totalUsers: users.length,
      realEmailUsers,
      legacyUsers,
      usersWithLists,
      usersWithoutLists: users.length - usersWithLists,
      usersWhoUsedApp,
      activeLast7Days,
      activeBroadcasts,
      deviceBreakdown: Array.from(deviceCounts.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [data]);

  const filteredUsers = useMemo(() => {
    const list = data?.users || [];
    const q = userSearch.trim().toLowerCase();
    return list.filter(u => {
      const hasLists =
        u.hasLists === true ||
        (u.privateListsCount || 0) + (u.sharedListsCount || 0) > 0;
      const usedApp = u.appUsed === true || hasLists || (u.loginCount || 0) > 1;
      const isReal = isValidRealEmail(u.email || '');

      if (userFilter === 'has_lists' && !hasLists) return false;
      if (userFilter === 'no_lists' && hasLists) return false;
      if (userFilter === 'used_app' && !usedApp) return false;
      if (userFilter === 'real_email' && !isReal) return false;
      if (userFilter === 'legacy' && isReal) return false;

      if (!q) return true;
      const handle = (u.username || usernameByUid.get(u.id) || '').toLowerCase();
      return (
        (u.name || '').toLowerCase().includes(q) ||
        handle.includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.lastDevice || '').toLowerCase().includes(q)
      );
    });
  }, [data?.users, userSearch, userFilter, usernameByUid]);

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-16 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#16A36A] to-emerald-400 text-white flex items-center justify-center shadow-lg shadow-[#16A36A]/25">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
            Carregando Painel Administrativo BJC
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Buscando cadastros, horários de acesso e avisos globais...
          </p>
        </div>
      </div>
    );
  }

  // Error states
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
      <div className="max-w-xl mx-auto py-10">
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
                Por segurança no Firebase, o painel só abre quando{' '}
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

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleSendVerification}
              disabled={isSendingVerification}
              className="flex-1 py-3 px-4 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-60 cursor-pointer"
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
      <div className="max-w-2xl mx-auto py-8">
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
                Publique o arquivo firestore.rules atualizado
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                As novas regras garantem privacidade total (bloqueiam leitura de itens, valores e histórico pelo admin) e liberam os avisos em tempo real.
              </p>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700 rounded-2xl p-4 space-y-2.5 text-xs sm:text-sm text-gray-700 dark:text-gray-200">
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>Abra o arquivo <strong>firestore.rules</strong> na raiz do projeto e copie todo o conteúdo.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>Acesse <strong>mercado-pro2027 → Firestore Database → Regras</strong> no Firebase Console.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>Cole, clique em <strong>Publicar</strong> e depois toque em <strong>Tentar novamente</strong>.</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={isRefreshing}
              className="py-3 px-5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition active:scale-95 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Tentar novamente</span>
            </button>
            <a
              href="https://console.firebase.google.com/project/mercado-pro2027/firestore/rules"
              target="_blank"
              rel="noreferrer"
              className="py-3 px-5 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100 font-bold text-xs sm:text-sm flex items-center gap-2 transition"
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
        <div className="bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-3xl p-7 text-center space-y-4">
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
            className="mx-auto py-2.5 px-5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Tentar novamente</span>
          </button>
        </div>
      </div>
    );
  }

  const subTabs: { id: AdminSubTab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'users', label: 'Usuários & Acessos', icon: Users, count: stats.totalUsers },
    { id: 'broadcasts', label: 'Avisos ao Vivo', icon: Megaphone, count: stats.activeBroadcasts },
    { id: 'summary', label: 'Resumo de Uso', icon: BarChart3 },
  ];

  const userFilters: { id: UserFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'has_lists', label: 'Com listas' },
    { id: 'no_lists', label: 'Sem listas' },
    { id: 'used_app', label: 'Usaram o app' },
    { id: 'real_email', label: 'E-mail real' },
    { id: 'legacy', label: 'Antigas' },
  ];

  const realPct = stats.totalUsers > 0 ? Math.round((stats.realEmailUsers / stats.totalUsers) * 100) : 0;
  const withListsPct = stats.totalUsers > 0 ? Math.round((stats.usersWithLists / stats.totalUsers) * 100) : 0;
  const usedAppPct = stats.totalUsers > 0 ? Math.round((stats.usersWhoUsedApp / stats.totalUsers) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-24 md:pb-10">
      {/* Floating Toast */}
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

      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F241B] via-[#133528] to-[#16A36A] text-white p-5 sm:p-6 shadow-lg shadow-[#16A36A]/15 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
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
                Atualizado em {formatDateTime(data?.fetchedAt)}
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
            <span>{isRefreshing ? 'Atualizando...' : 'Atualizar'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-[11px] sm:text-xs font-semibold text-emerald-50">
          <Shield className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>
            Privacidade protegida: itens de listas, valores gastos e histórico de compras ficam ocultos até mesmo para o admin.
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Cadastrados
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white">
            {stats.totalUsers}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            {stats.realEmailUsers} e-mail real · {stats.legacyUsers} antigas
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Testaram / Usaram
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white">
            {stats.usersWhoUsedApp}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            {stats.activeLast7Days} ativos nos últimos 7 dias
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Têm Listas
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <ListChecks className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white">
            {stats.usersWithLists}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            {stats.usersWithoutLists} ainda sem listas
          </p>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
              Avisos Ativos
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-gray-900 dark:text-white">
            {stats.activeBroadcasts}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Notificações em tempo real
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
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

      {/* TAB: USUÁRIOS & ACESSOS */}
      {subTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                placeholder="Buscar por nome, @usuário, e-mail ou aparelho..."
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {userFilters.map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setUserFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    userFilter === f.id
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                      : 'bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-[#16A36A]/40'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {lastDeletedAccount && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-700/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs text-amber-900 dark:text-amber-100">
                <p className="font-extrabold">
                  {lastDeletedAccount.label} foi removida e bloqueada no app.
                </p>
                <p className="text-amber-800/90 dark:text-amber-200/80 leading-relaxed">
                  Perfil, @usuário e preferências foram apagados e o acesso foi bloqueado. Se desejar remover também o login de e-mail/senha{lastDeletedAccount.email ? ` (${lastDeletedAccount.email})` : ''}, exclua no Firebase Authentication.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="https://console.firebase.google.com/project/mercado-pro2027/authentication/users"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir Authentication</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLastDeletedAccount(null)}
                  className="px-2.5 py-2 rounded-xl bg-amber-200/60 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-100 text-xs font-bold transition cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          )}

          {filteredUsers.length === 0 ? (
            <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              Nenhum usuário encontrado com este filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredUsers.map(u => {
                const handle = u.username || usernameByUid.get(u.id);
                const hasRealEmail = isValidRealEmail(u.email || '');
                const privCount = u.privateListsCount || 0;
                const sharedCount = u.sharedListsCount || 0;
                const totalLists = privCount + sharedCount;
                const hasLists = u.hasLists === true || totalLists > 0;
                const usedApp = u.appUsed === true || hasLists || (u.loginCount || 0) > 1;
                const lastLogin = u.lastLoginAt || u.updatedAt || u.createdAt;
                const lastSeen = u.lastSeenAt || u.updatedAt || u.lastLoginAt;

                return (
                  <div
                    key={u.id}
                    className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-4 shadow-xs space-y-3"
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
                            {u.email || 'Sem e-mail real cadastrado'}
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
                        {hasRealEmail ? 'E-mail real' : 'Antiga'}
                      </span>
                    </div>

                    {/* Status badges (privacy-safe: only presence & usage) */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          hasLists
                            ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        <ListChecks className="w-3 h-3" />
                        {hasLists
                          ? totalLists > 0
                            ? `Tem listas (${totalLists})`
                            : 'Tem listas'
                          : 'Sem listas ainda'}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full ${
                          usedApp
                            ? 'bg-emerald-500/15 text-[#16A36A]'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        <Activity className="w-3 h-3" />
                        {usedApp ? 'Usou o app' : 'Apenas cadastrou'}
                      </span>

                      {u.lastDevice && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
                          <Smartphone className="w-3 h-3" />
                          {u.lastDevice}
                        </span>
                      )}
                    </div>

                    {/* Login & activity timestamps */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px]">
                      <div className="rounded-xl bg-gray-50 dark:bg-gray-800/40 p-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase block">
                          Último login
                        </span>
                        <span className="font-bold text-gray-800 dark:text-gray-200 block mt-0.5 leading-snug">
                          {formatDateTime(lastLogin)}
                        </span>
                        {typeof u.loginCount === 'number' && u.loginCount > 0 && (
                          <span className="text-[10px] text-[#16A36A] font-semibold">
                            {u.loginCount} acesso(s)
                          </span>
                        )}
                      </div>

                      <div className="rounded-xl bg-gray-50 dark:bg-gray-800/40 p-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase block">
                          Última atividade
                        </span>
                        <span className="font-bold text-gray-800 dark:text-gray-200 block mt-0.5 leading-snug">
                          {formatRelative(lastSeen)}
                        </span>
                        <span className="text-[10px] text-gray-400 block truncate">
                          {u.createdAt ? `Criado: ${new Date(u.createdAt).toLocaleDateString('pt-BR')}` : 'Conteúdo oculto'}
                        </span>
                      </div>
                    </div>

                    {totalLists > 0 && (
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span>
                          Resumo: {privCount} privada(s) · {sharedCount} compartilhada(s) · itens e valores protegidos
                        </span>
                      </p>
                    )}

                    {!isAdminEmail(u.email) && u.id !== auth.currentUser?.uid && (
                      <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex justify-end">
                        <button
                          type="button"
                          disabled={busyUserId === u.id}
                          onClick={() => setUserToDelete({ record: u, handle })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/30 hover:bg-[#E05252] text-[#E05252] hover:text-white text-[11px] font-bold transition active:scale-95 disabled:opacity-50 cursor-pointer"
                        >
                          {busyUserId === u.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>{busyUserId === u.id ? 'Excluindo...' : 'Excluir conta'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: AVISOS AO VIVO (BROADCAST) */}
      {subTab === 'broadcasts' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSendBroadcast}
            className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">
                  Enviar aviso em tempo real para todos
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Aparece instantaneamente na tela de todos os usuários logados com som discreto.
                </p>
              </div>
            </div>

            {/* Type Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
                Tipo do aviso
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BROADCAST_TYPES.map(t => {
                  const Icon = t.icon;
                  const active = bcType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBcType(t.id)}
                      className={`py-2 px-3 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'border-[#16A36A] bg-[#16A36A]/10 text-[#16A36A]'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
                Título
              </label>
              <input
                type="text"
                value={bcTitle}
                onChange={e => setBcTitle(e.target.value)}
                maxLength={100}
                placeholder="Ex: Nova atualização disponível!"
                className="w-full px-3.5 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
                Mensagem
              </label>
              <textarea
                value={bcMessage}
                onChange={e => setBcMessage(e.target.value)}
                maxLength={600}
                rows={3}
                placeholder="Escreva o comunicado que todos os usuários receberão..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] resize-none"
              />
              <p className="text-[10px] text-gray-400 text-right">
                {bcMessage.length}/600
              </p>
            </div>

            <button
              type="submit"
              disabled={isSendingBroadcast || !bcTitle.trim() || !bcMessage.trim()}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#16A36A] hover:bg-[#128958] disabled:opacity-45 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-[#16A36A]/20 transition active:scale-95 cursor-pointer"
            >
              {isSendingBroadcast ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Enviar para todos em tempo real</span>
            </button>
          </form>

          {/* Sent History */}
          <div className="space-y-3">
            <h4 className="font-extrabold text-sm text-gray-900 dark:text-white">
              Avisos enviados ({data?.broadcasts.length || 0})
            </h4>

            {(data?.broadcasts || []).length === 0 ? (
              <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-8 text-center text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                Nenhum aviso global enviado ainda.
              </div>
            ) : (
              <div className="space-y-2.5">
                {(data?.broadcasts || []).map(msg => {
                  const meta =
                    BROADCAST_TYPES.find(t => t.id === msg.type) || BROADCAST_TYPES[0];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={msg.id}
                      className={`bg-white dark:bg-[#1D2521] border rounded-3xl p-4 shadow-xs space-y-2.5 ${
                        msg.active
                          ? 'border-[#16A36A]/35'
                          : 'border-gray-200 dark:border-gray-800 opacity-70'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}`}
                            >
                              <Icon className="w-3 h-3" />
                              {meta.label}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                msg.active
                                  ? 'bg-emerald-500/15 text-[#16A36A]'
                                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                              }`}
                            >
                              {msg.active ? 'Ativo ao vivo' : 'Encerrado'}
                            </span>
                            <span className="text-[10px] text-gray-400">
                              {formatDateTime(msg.createdAt)}
                            </span>
                          </div>
                          <h5 className="font-extrabold text-sm text-gray-900 dark:text-white">
                            {msg.title}
                          </h5>
                          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                            {msg.message}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyBcId === msg.id}
                            onClick={() => handleToggleBroadcastActive(msg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                            title={msg.active ? 'Encerrar aviso' : 'Reativar aviso'}
                          >
                            {msg.active ? (
                              <>
                                <PowerOff className="w-3.5 h-3.5" />
                                <span>Encerrar</span>
                              </>
                            ) : (
                              <>
                                <Power className="w-3.5 h-3.5" />
                                <span>Reativar</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busyBcId === msg.id}
                            onClick={() => setBcToDelete(msg)}
                            className="p-2 rounded-xl bg-red-50 dark:bg-red-950/30 hover:bg-[#E05252] text-[#E05252] hover:text-white transition cursor-pointer disabled:opacity-50"
                            title="Excluir aviso"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: RESUMO DE USO */}
      {subTab === 'summary' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#16A36A]" />
              <span>Engajamento e tipo de conta</span>
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-gray-700 dark:text-gray-200">Usaram / testaram o app</span>
                  <span className="text-[#16A36A]">
                    {stats.usersWhoUsedApp} ({usedAppPct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#16A36A] transition-all duration-500"
                    style={{ width: `${usedAppPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-gray-700 dark:text-gray-200">Criaram pelo menos 1 lista</span>
                  <span className="text-purple-600 dark:text-purple-400">
                    {stats.usersWithLists} ({withListsPct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-purple-500 transition-all duration-500"
                    style={{ width: `${withListsPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
                    <UserX className="w-3.5 h-3.5 text-amber-500" />
                    E-mail real vs Contas antigas
                  </span>
                  <span className="text-blue-600 dark:text-blue-400">
                    {stats.realEmailUsers} reais ({realPct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-500"
                    style={{ width: `${realPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-500" />
              <span>Aparelhos de acesso</span>
            </h3>
            {stats.deviceBreakdown.length === 0 ? (
              <p className="text-xs text-gray-400">Sem registros de aparelho ainda.</p>
            ) : (
              <div className="space-y-2.5">
                {stats.deviceBreakdown.map(([label, count]) => {
                  const pct =
                    stats.totalUsers > 0 ? Math.round((count / stats.totalUsers) * 100) : 0;
                  return (
                    <div key={label}>
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span className="text-gray-700 dark:text-gray-200">{label}</span>
                        <span className="text-gray-500 dark:text-gray-400">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONFIRM DELETE BROADCAST */}
      <ConfirmModal
        isOpen={Boolean(bcToDelete)}
        title="Excluir este aviso?"
        description={
          bcToDelete
            ? `O comunicado "${bcToDelete.title}" será removido definitivamente.`
            : ''
        }
        confirmText="Sim, excluir"
        cancelText="Cancelar"
        onConfirm={handleConfirmDeleteBroadcast}
        onClose={() => setBcToDelete(null)}
      />

      {/* CONFIRM DELETE USER ACCOUNT */}
      <ConfirmModal
        isOpen={Boolean(userToDelete)}
        title="Excluir esta conta do app?"
        description={
          userToDelete
            ? `A conta ${
                userToDelete.handle
                  ? `@${userToDelete.handle}`
                  : userToDelete.record.name || 'selecionada'
              }${
                userToDelete.record.email ? ` (${userToDelete.record.email})` : ''
              } terá perfil, @usuário e preferências apagados e o acesso será bloqueado e desconectado imediatamente. Para apagar também o e-mail/senha de login, você receberá o link direto do Firebase Authentication.`
            : ''
        }
        confirmText="Excluir e bloquear conta"
        cancelText="Cancelar"
        isDestructive={true}
        onConfirm={handleConfirmDeleteUser}
        onClose={() => setUserToDelete(null)}
      />
    </div>
  );
};
