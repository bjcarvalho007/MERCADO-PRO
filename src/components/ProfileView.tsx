import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, FontSizeScale } from '../types';
import { storageService } from '../services/storage';
import { soundService } from '../services/audio';
import { applyFontSize, FONT_SIZE_OPTIONS } from '../services/theme';
import { PWAInstallButton } from './PWAInstallButton';
import { UserAvatar } from './UserAvatar';
import { ConfirmModal } from './ConfirmModal';
import { PRESET_AVATARS } from '../data/avatars';
import { 
  User, 
  Sun, 
  Moon, 
  Monitor, 
  Bell, 
  Volume2, 
  Download, 
  Upload, 
  ShieldCheck, 
  Trash2, 
  Check, 
  Smartphone,
  Save,
  Info,
  Camera,
  Sparkles,
  HelpCircle,
  Play,
  AlertCircle,
  Type,
  Cloud,
  LogOut,
  LogIn,
  RefreshCw
} from 'lucide-react';
import { SyncState } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  onUpdateUser: (updated: UserProfile) => void;
  onChangeFontSize?: (scale: FontSizeScale) => void;
  onResetAllData: () => void;
  onOpenFaq?: () => void;
  onOpenIntro?: () => void;
  onOpenTour?: () => void;
  isCloudAuthenticated?: boolean;
  syncState?: SyncState;
  onOpenAuth?: () => void;
  onLogout?: () => void;
  onForceSync?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onUpdateUser,
  onChangeFontSize,
  onResetAllData,
  onOpenFaq,
  onOpenIntro,
  onOpenTour,
  isCloudAuthenticated = false,
  syncState = 'synced',
  onOpenAuth,
  onLogout,
  onForceSync,
}) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [avatar, setAvatar] = useState(user.avatar || 'avatar_cart');
  const [theme, setTheme] = useState(user.theme);
  const [fontSize, setFontSize] = useState<FontSizeScale>(user.fontSize || 'normal');
  const [soundEnabled, setSoundEnabled] = useState(user.soundEnabled);
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notificationsEnabled);
  const [budgetAlert90, setBudgetAlert90] = useState(user.budgetAlert90);
  const [budgetAlert100, setBudgetAlert100] = useState(user.budgetAlert100);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isJustSaved, setIsJustSaved] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setAvatar(user.avatar || 'avatar_cart');
    setTheme(user.theme);
    setSoundEnabled(user.soundEnabled);
    setNotificationsEnabled(user.notificationsEnabled);
    setBudgetAlert90(user.budgetAlert90);
    setBudgetAlert100(user.budgetAlert100);
  }, [user.name, user.email, user.avatar, user.theme, user.soundEnabled, user.notificationsEnabled, user.budgetAlert90, user.budgetAlert100]);

  useEffect(() => {
    setFontSize(user.fontSize || 'normal');
  }, [user.fontSize]);

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 3000);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showError('A foto deve ter menos de 3MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = event => {
      const result = event.target?.result as string;
      if (result) {
        setAvatar(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated: UserProfile = {
      ...user,
      name: name.trim(),
      email: email.trim(),
      avatar: avatar || 'avatar_cart',
      theme,
      fontSize,
      soundEnabled,
      notificationsEnabled,
      budgetAlert90,
      budgetAlert100,
    };
    soundService.setEnabled(soundEnabled);
    applyFontSize(fontSize);
    onUpdateUser(updated);

    // Apply theme
    applyThemeClass(theme);

    if (soundEnabled) {
      soundService.playSuccessSound();
    }

    setIsJustSaved(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setIsJustSaved(false), 2600);

    setToastMessage('Perfil e preferências salvos com sucesso!');
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3000);
  };

  const applyThemeClass = (selectedTheme: 'light' | 'dark' | 'system') => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (selectedTheme === 'dark') {
      root.classList.add('dark');
    } else if (selectedTheme === 'light') {
      root.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  };

  const handleDownloadBackup = () => {
    const jsonStr = storageService.exportBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `MercadoPro_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      if (content) {
        const ok = storageService.importBackupJSON(content);
        if (ok) {
          setToastMessage('Backup restaurado! Recarregando dados...');
          setTimeout(() => window.location.reload(), 1500);
        } else {
          showError('Erro ao importar arquivo de backup.');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmResetAll = () => {
    onResetAllData();
    setToastMessage('Todos os dados (perfil, listas, histórico e favoritos) foram apagados!');
    setTimeout(() => setToastMessage(null), 3500);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-24 md:pb-8">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
          Perfil & Configurações
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Personalize seu nome, avatar animado ou foto, tema e preferências
        </p>
      </div>

      {/* Floating Animated Save/Error Notification (always visible regardless of scroll) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                key="profile-toast-success"
                initial={{ opacity: 0, y: -32, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="fixed top-5 left-1/2 -translate-x-1/2 z-[140] w-[calc(100%-2rem)] max-w-sm px-4 py-3 rounded-2xl bg-[#16A36A] text-white text-xs sm:text-sm font-bold flex items-center gap-3 shadow-2xl shadow-[#16A36A]/40 ring-2 ring-white/30 pointer-events-none"
              >
                <motion.div
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 20, delay: 0.08 }}
                  className="w-7 h-7 rounded-full bg-white text-[#16A36A] flex items-center justify-center shrink-0 shadow-xs"
                >
                  <Check className="w-4 h-4 stroke-[3.5]" />
                </motion.div>
                <span className="leading-snug">{toastMessage}</span>
              </motion.div>
            )}

            {errorMessage && (
              <motion.div
                key="profile-toast-error"
                initial={{ opacity: 0, y: -32, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="fixed top-5 left-1/2 -translate-x-1/2 z-[140] w-[calc(100%-2rem)] max-w-sm px-4 py-3 rounded-2xl bg-[#E05252] text-white text-xs sm:text-sm font-bold flex items-center gap-3 shadow-2xl shadow-[#E05252]/40 ring-2 ring-white/30 pointer-events-none"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="leading-snug">{errorMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Cloud Account Card (Firebase) */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isCloudAuthenticated
                ? 'bg-[#16A36A]/15 text-[#16A36A]'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
            }`}
          >
            <Cloud className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            {isCloudAuthenticated ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-sm text-gray-900 dark:text-white truncate">
                    @{user.username || 'usuario'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      syncState === 'synced'
                        ? 'bg-[#16A36A]/15 text-[#16A36A]'
                        : syncState === 'syncing'
                        ? 'bg-amber-500/15 text-amber-600'
                        : 'bg-red-500/15 text-[#E05252]'
                    }`}
                  >
                    {syncState === 'synced'
                      ? 'Salvo na nuvem'
                      : syncState === 'syncing'
                      ? 'Sincronizando...'
                      : syncState === 'offline'
                      ? 'Offline (cache local)'
                      : 'Erro de conexão'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5 leading-snug">
                  Suas listas, favoritos e histórico ficam protegidos e acessíveis em qualquer aparelho.
                </p>
              </>
            ) : (
              <>
                <span className="font-extrabold text-sm text-gray-900 dark:text-white block">
                  Modo Local (sem conta na nuvem)
                </span>
                <p className="text-xs text-gray-400 mt-0.5 leading-snug">
                  Crie seu nome de usuário único para salvar tudo no Firebase automaticamente.
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isCloudAuthenticated ? (
            <>
              {onForceSync && (
                <button
                  type="button"
                  onClick={onForceSync}
                  disabled={syncState === 'syncing'}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>Sincronizar</span>
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-[#E05252] hover:bg-[#E05252] hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair</span>
                </button>
              )}
            </>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold shadow-sm transition active:scale-95 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar / Criar Usuário</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Profile Card */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-gray-100 dark:border-gray-800">
          <div className="relative group self-center sm:self-auto">
            <UserAvatar avatar={avatar} name={name} size="xl" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-[#16A36A] text-white shadow-md hover:bg-[#128958] transition"
              title="Trocar foto ou avatar"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-center sm:text-left flex-1 min-w-0">
            <h3 className="font-extrabold text-lg text-gray-900 dark:text-white">
              {name || 'Meu Perfil'}
            </h3>
            <p className="text-xs text-gray-400">
              {email || 'Sem e-mail cadastrado (opcional)'}
            </p>
            <span className="inline-block mt-1 text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
              Modo Local-First & Offline Ativo
            </span>
          </div>
        </div>

        {/* User Info Fields */}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Seu Nome ou Apelido
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ex: Carlos, Maria, Família Lima..."
                className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                E-mail (Opcional para convites)
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com"
                className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
              />
            </div>
          </div>

          {/* Photo & Animated Avatars Selector */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#16A36A]" />
                <span>Escolha seu Avatar ou Foto</span>
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-semibold text-[#16A36A] hover:underline flex items-center gap-1"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Carregar Foto do Aparelho</span>
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {PRESET_AVATARS.map(preset => {
                const isSelected = avatar === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAvatar(preset.id)}
                    className={`p-2 rounded-2xl flex flex-col items-center justify-center transition border ${
                      isSelected
                        ? 'border-[#16A36A] bg-[#16A36A]/10 scale-105 shadow-xs'
                        : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <UserAvatar avatar={preset.id} size="sm" />
                    <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-400 mt-1 truncate max-w-full">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Selector: Claro / Escuro / Automático */}
          <div className="pt-2">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2">
              Modo de Aparência
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'light', label: 'Claro', icon: Sun },
                { id: 'dark', label: 'Escuro', icon: Moon },
                { id: 'system', label: 'Automático', icon: Monitor },
              ].map(t => {
                const Icon = t.icon;
                const isSelected = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id as any);
                      applyThemeClass(t.id as any);
                    }}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition active:scale-95 ${
                      isSelected
                        ? 'border-[#16A36A] bg-[#16A36A]/10 text-[#16A36A] font-bold shadow-xs'
                        : 'border-gray-200 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-1" />
                    <span className="text-xs">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size Selector: Pequeno / Padrão / Grande / Extra */}
          <div data-tour="font-size-selector" className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Type className="w-4 h-4 text-[#16A36A]" />
                <span>Tamanho das Letras</span>
              </label>
              <span className="text-[11px] font-semibold text-[#16A36A]">
                {FONT_SIZE_OPTIONS.find(o => o.id === fontSize)?.label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FONT_SIZE_OPTIONS.map(opt => {
                const isSelected = fontSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setFontSize(opt.id);
                      applyFontSize(opt.id);
                      if (onChangeFontSize) onChangeFontSize(opt.id);
                    }}
                    className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl border transition active:scale-95 cursor-pointer ${
                      isSelected
                        ? 'border-[#16A36A] bg-[#16A36A]/10 text-[#16A36A] font-bold shadow-xs'
                        : 'border-gray-200 dark:border-gray-700/80 bg-gray-50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400 hover:border-[#16A36A]/40'
                    }`}
                  >
                    <span className={`font-black leading-snug mb-1 ${opt.previewClass}`}>Aa</span>
                    <span className="text-xs font-bold leading-snug text-center">{opt.label}</span>
                    <span className="text-[10px] opacity-75 leading-snug text-center mt-0.5">{opt.shortDesc}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5">
                Prévia de leitura no app
              </span>
              <p className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
                Arroz branco (5kg) — R$ 28,90
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                A alteração é aplicada na hora em todas as telas e salva automaticamente.
              </p>
            </div>
          </div>

          {/* Preferences Toggles */}
          <div className="pt-2 space-y-3">
            <label className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-[#16A36A]" />
                <div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block">
                    Sons da Interface & Haptics
                  </span>
                  <span className="text-[10px] text-gray-400">
                    Feedback sonoro ao marcar itens no supermercado
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={e => setSoundEnabled(e.target.checked)}
                className="w-4 h-4 text-[#16A36A] rounded-md focus:ring-[#16A36A]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-[#16A36A]" />
                <div>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block">
                    Alertas de Orçamento (90% e 100%)
                  </span>
                  <span className="text-[10px] text-gray-400">
                    Avisar quando a compra atingir o limite estipulado
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={budgetAlert90}
                onChange={e => setBudgetAlert90(e.target.checked)}
                className="w-4 h-4 text-[#16A36A] rounded-md focus:ring-[#16A36A]"
              />
            </label>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            animate={isJustSaved ? { scale: [1, 1.03, 1] } : { scale: 1 }}
            transition={{ duration: 0.28 }}
            className={`w-full py-3 px-4 rounded-2xl text-white font-extrabold text-xs sm:text-sm shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              isJustSaved
                ? 'bg-emerald-600 shadow-emerald-600/35 ring-4 ring-[#16A36A]/25'
                : 'bg-[#16A36A] hover:bg-[#128958] shadow-[#16A36A]/25'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isJustSaved ? (
                <motion.span
                  key="saved"
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.9 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex items-center gap-2"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Preferências Salvas!</span>
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Salvar Preferências</span>
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </form>
      </div>

      {/* PWA & Mobile Installation Section */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-gray-900 dark:text-white font-bold text-sm">
          <Smartphone className="w-4 h-4 text-[#16A36A]" />
          <span>Aplicativo no Celular (PWA)</span>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          O MercadoPro é um PWA (Progressive Web App). Você pode adicioná-lo à tela inicial do seu celular Android ou iPhone para usá-lo em tela cheia sem internet.
        </p>
        <div className="pt-1">
          <PWAInstallButton />
        </div>
      </div>

      {/* Help & Tutorial Section */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-gray-900 dark:text-white font-bold text-sm">
          <HelpCircle className="w-4 h-4 text-[#16A36A]" />
          <span>Central de Ajuda & Tutoriais</span>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Acesse a qualquer momento o passo a passo completo e as respostas para as dúvidas mais frequentes.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          {onOpenFaq && (
            <button
              type="button"
              onClick={onOpenFaq}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-[#16A36A]/30 text-[#16A36A] dark:text-[#21B77A] text-xs font-bold hover:bg-[#16A36A]/20 transition active:scale-95"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Abrir Guia Passo a Passo & FAQ</span>
            </button>
          )}

          {onOpenTour && (
            <button
              type="button"
              onClick={onOpenTour}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold shadow-xs transition active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Fazer Tour Guiado na Tela</span>
            </button>
          )}

          {onOpenIntro && (
            <button
              type="button"
              onClick={onOpenIntro}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-semibold hover:bg-gray-200 transition active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Rever Apresentação Animada</span>
            </button>
          )}
        </div>
      </div>

      {/* Backup & Data Section */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-6 shadow-xs space-y-4">
        <h4 className="font-bold text-sm text-gray-900 dark:text-white">
          Backup, Exportação e Privacidade
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            onClick={handleDownloadBackup}
            className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 transition"
          >
            <Download className="w-4 h-4 text-[#16A36A]" />
            <span>Baixar Backup Completo (JSON)</span>
          </button>

          <label className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 cursor-pointer transition">
            <Upload className="w-4 h-4 text-blue-500" />
            <span>Restaurar Backup (JSON)</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>
        </div>

        <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
          <button
            type="button"
            onClick={() => setIsResetModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-red-50 dark:bg-red-950/30 hover:bg-[#E05252] border border-red-200 dark:border-red-900/50 text-[#E05252] hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95"
          >
            <Trash2 className="w-4 h-4" />
            <span>Redefinir Aplicativo e Apagar Tudo</span>
          </button>
          <p className="text-[11px] text-gray-400">
            Apaga nome, e-mail, foto/avatar do perfil, todas as listas, histórico e produtos favoritos.
          </p>
        </div>
      </div>

      {/* Confirm Reset All Data Modal */}
      <ConfirmModal
        isOpen={isResetModalOpen}
        title="Apagar Todos os Dados?"
        description="Tem certeza que deseja realmente apagar tudo? Isso vai limpar permanentemente seu perfil (nome, e-mail, foto/avatar), todas as listas de compras, histórico de compras, favoritos e produtos personalizados."
        confirmText="Sim, Apagar Tudo"
        cancelText="Cancelar"
        onConfirm={handleConfirmResetAll}
        onClose={() => setIsResetModalOpen(false)}
      />
    </div>
  );
};
