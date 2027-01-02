import React from 'react';
import { motion } from 'motion/react';
import { 
  Home, 
  ListChecks, 
  BookOpen, 
  History, 
  User, 
  Plus, 
  Wifi, 
  WifiOff, 
  RefreshCw,
  ShoppingBag,
  HelpCircle,
  ShieldCheck,
  Settings,
  Users,
  UserCog
} from 'lucide-react';
import { SyncState } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

export type NavTab = 'dashboard' | 'lists' | 'catalog' | 'contacts' | 'history' | 'profile' | 'settings' | 'admin';

interface NavigationProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onQuickAdd: () => void;
  syncState: SyncState;
  activeListCount: number;
  contactsCount?: number;
  currentTheme?: 'light' | 'dark' | 'system';
  onToggleTheme?: () => void;
  onOpenFaq?: () => void;
  isAdmin?: boolean;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  onQuickAdd,
  syncState,
  activeListCount,
  contactsCount = 0,
  currentTheme = 'light',
  onToggleTheme,
  onOpenFaq,
  isAdmin = false,
}) => {
  const navItems: {
    id: NavTab;
    label: string;
    mobileLabel: string;
    icon: React.ElementType;
    mobileIcon?: React.ElementType;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Início', mobileLabel: 'Início', icon: Home },
    { id: 'lists', label: 'Minhas Listas', mobileLabel: 'Listas', icon: ListChecks, badge: activeListCount },
    { id: 'catalog', label: 'Produtos', mobileLabel: 'Produtos', icon: BookOpen },
    { id: 'contacts', label: 'Amigos & Família', mobileLabel: 'Amigos', icon: Users, badge: contactsCount },
    { id: 'history', label: 'Histórico', mobileLabel: 'Histórico', icon: History },
    { id: 'profile', label: 'Perfil', mobileLabel: 'Perfil', icon: User, mobileIcon: UserCog },
  ];

  const desktopNavItems = [
    ...navItems,
    { id: 'settings' as NavTab, label: 'Configurações', mobileLabel: 'Config.', icon: Settings, badge: undefined },
  ];

  return (
    <>
      {/* Mobile Top Header (native app feel with Brand + Theme toggle) */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#1D2521]/95 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 px-4 py-2.5 flex items-center justify-between shadow-xs">
        <button
          type="button"
          data-tour="brand-logo"
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-2.5 text-left rounded-xl hover:opacity-85 active:scale-98 transition cursor-pointer"
          title="Voltar para o início"
          aria-label="MercadoPro — Voltar para o início"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] flex items-center justify-center text-white shadow-xs shrink-0">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-black text-base text-gray-900 dark:text-white tracking-tight leading-tight">
              MERCADO<span className="text-[#16A36A]">PRO</span>
            </h1>
            <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium leading-tight">
              Lista Inteligente
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          {syncState === 'syncing' && (
            <div className="flex items-center gap-1 text-[10px] text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full font-semibold">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Sincronizando</span>
            </div>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => onTabChange('admin')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border active:scale-95 transition cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-[#0F241B] text-emerald-300 border-emerald-400/60 shadow-xs'
                  : 'bg-[#0F241B]/90 dark:bg-emerald-950/70 text-emerald-200 border-emerald-500/40 hover:bg-[#0F241B]'
              }`}
              title="Painel Administrativo BJC"
              aria-label="Abrir Painel Administrativo BJC"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}

          {onOpenFaq && (
            <button
              data-tour="faq-btn"
              onClick={onOpenFaq}
              className="relative p-2 rounded-xl text-[#16A36A] dark:text-[#21B77A] bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-500/30 active:scale-95 transition group"
              title="Guia Passo a Passo & FAQ"
              aria-label="Abrir Guia Passo a Passo e FAQ"
            >
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A36A] animate-ping" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A36A]" />
              <HelpCircle className="w-4 h-4 stroke-[2.5] group-hover:rotate-12 transition-transform" />
            </button>
          )}

          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-xl text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-95 transition"
              title="Alternar entre modo claro e escuro"
              aria-label="Alternar tema"
            >
              {currentTheme === 'dark' ? (
                <span className="text-base leading-none">☀️</span>
              ) : (
                <span className="text-base leading-none">🌙</span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Desktop Sidebar (hidden on mobile) */}
      <aside className="hidden md:flex flex-col w-64 fixed inset-y-0 left-0 bg-white dark:bg-[#1D2521] border-r border-gray-100 dark:border-gray-800 z-40 p-5">
        {/* Brand Header */}
        <div className="mb-6 space-y-3">
          <button
            type="button"
            data-tour="brand-logo"
            onClick={() => onTabChange('dashboard')}
            className="w-full flex items-center gap-3 min-w-0 text-left rounded-2xl p-1 -m-1 hover:bg-gray-50 dark:hover:bg-gray-800/50 active:scale-[0.98] transition cursor-pointer"
            title="Voltar para o início"
            aria-label="MercadoPro — Voltar para o início"
          >
            <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] flex items-center justify-center text-white shadow-md shadow-[#16A36A]/20">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-lg text-gray-900 dark:text-white tracking-tight leading-none truncate">
                MERCADO<span className="text-[#16A36A]">PRO</span>
              </h1>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium mt-0.5">
                Lista Inteligente
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {onOpenFaq && (
              <button
                data-tour="faq-btn"
                onClick={onOpenFaq}
                className="relative flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[#16A36A] dark:text-[#21B77A] bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-500/30 active:scale-95 transition group text-xs font-bold"
                title="Guia Passo a Passo & FAQ"
                aria-label="Abrir Guia Passo a Passo e FAQ"
              >
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A36A] animate-ping" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A36A]" />
                <HelpCircle className="w-4 h-4 stroke-[2.5] shrink-0 group-hover:rotate-12 transition-transform" />
                <span>Guia & FAQ</span>
              </button>
            )}

            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className="p-2 px-2.5 rounded-xl text-gray-500 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100 bg-gray-50 dark:bg-gray-800/60 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-200/70 dark:border-gray-700/70 active:scale-95 transition shrink-0"
                title="Alternar entre modo claro e escuro"
                aria-label="Alternar tema"
              >
                {currentTheme === 'dark' ? (
                  <span className="text-sm leading-none block">☀️</span>
                ) : (
                  <span className="text-sm leading-none block">🌙</span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Quick Add Floating Button on Desktop */}
        <button
          data-tour="quick-add-btn"
          onClick={onQuickAdd}
          className="w-full mb-6 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white font-bold text-sm shadow-md shadow-[#16A36A]/20 hover:brightness-105 active:scale-98 transition flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Adicionar Produto</span>
        </button>

        {/* Nav Links */}
        <nav className="space-y-1.5 flex-1 overflow-y-auto pr-0.5">
          {desktopNavItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                data-tour={`nav-${item.id}`}
                onClick={() => onTabChange(item.id)}
                whileTap={{ scale: 0.97 }}
                className={`relative w-full flex items-center justify-between px-3.5 py-3 rounded-2xl font-semibold text-sm transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#16A36A] dark:text-[#21B77A]'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="desktopActiveNavPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-2xl bg-[#16A36A]/10 dark:bg-[#16A36A]/15"
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="relative z-10 px-2 py-0.5 text-xs font-bold rounded-full bg-[#16A36A] text-white">
                    {item.badge}
                  </span>
                )}
              </motion.button>
            );
          })}

          {isAdmin && (
            <div className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-800">
              <motion.button
                type="button"
                onClick={() => onTabChange('admin')}
                whileTap={{ scale: 0.97 }}
                className={`relative w-full flex items-center justify-between px-3.5 py-3 rounded-2xl font-bold text-sm transition-colors cursor-pointer border ${
                  activeTab === 'admin'
                    ? 'bg-[#0F241B] text-emerald-200 border-emerald-500/50 shadow-md shadow-[#16A36A]/15'
                    : 'bg-[#0F241B]/5 dark:bg-emerald-950/30 text-[#0F241B] dark:text-emerald-200 border-emerald-500/25 hover:border-emerald-500/50 hover:bg-[#0F241B]/10 dark:hover:bg-emerald-950/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
                  <span>Painel Admin</span>
                </div>
                <span className="px-1.5 py-0.5 text-[9px] font-black uppercase rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                  BJC
                </span>
              </motion.button>
            </div>
          )}
        </nav>

        {/* Sync Status & PWA Install in Desktop Footer */}
        <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
          <PWAInstallButton />
          
          <div className="flex items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-1.5">
              {syncState === 'synced' && <Wifi className="w-3.5 h-3.5 text-[#16A36A]" />}
              {syncState === 'syncing' && <RefreshCw className="w-3.5 h-3.5 text-amber-500 animate-spin" />}
              {syncState === 'offline' && <WifiOff className="w-3.5 h-3.5 text-gray-400" />}
              <span>
                {syncState === 'synced'
                  ? 'Tempo real ativo'
                  : syncState === 'syncing'
                  ? 'Sincronizando...'
                  : syncState === 'offline'
                  ? 'Offline (local)'
                  : 'Erro de conexão'}
              </span>
            </div>
            <span className="text-[10px]">v1.0</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (Optimized 6-Tab native app layout with safe-area) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#1D2521]/95 backdrop-blur-md border-t border-gray-200/80 dark:border-gray-800/80 px-1 pt-1 pb-safe shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-6 items-center relative max-w-md mx-auto">
          {navItems.map(item => {
            const Icon = item.mobileIcon || item.icon;
            const isActive =
              activeTab === item.id || (item.id === 'profile' && activeTab === 'settings');
            return (
              <motion.button
                key={item.id}
                data-tour={`nav-${item.id}`}
                onClick={() => onTabChange(item.id)}
                whileTap={{ scale: 0.9 }}
                className={`relative flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-colors ${
                  isActive
                    ? 'text-[#16A36A] dark:text-[#21B77A]'
                    : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobileActiveNavBar"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute -top-1 left-1/2 -translate-x-1/2 w-7 h-[3px] rounded-full bg-[#16A36A]"
                  />
                )}
                <motion.div
                  className="relative"
                  animate={isActive ? { y: -1, scale: 1.08 } : { y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-2 min-w-[15px] h-3.5 px-1 text-[8.5px] font-black rounded-full bg-[#16A36A] text-white flex items-center justify-center shadow-xs">
                      {item.badge}
                    </span>
                  )}
                </motion.div>
                <span className={`text-[9.5px] sm:text-[10px] tracking-tight mt-1 font-semibold leading-tight text-center whitespace-nowrap truncate max-w-full ${isActive ? 'font-bold' : ''}`}>
                  {item.mobileLabel}
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* Floating Action Button (FAB) for Mobile Quick Add */}
      <div className="md:hidden fixed bottom-20 right-4 z-40">
        <button
          data-tour="quick-add-btn"
          onClick={onQuickAdd}
          aria-label="Adicionar Produto Rapidamente"
          className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#16A36A] to-[#21B77A] text-white flex items-center justify-center shadow-xl shadow-[#16A36A]/40 active:scale-90 transition border-2 border-white dark:border-[#1D2521]"
        >
          <Plus className="w-7 h-7 stroke-[3]" />
        </button>
      </div>
    </>
  );
};
