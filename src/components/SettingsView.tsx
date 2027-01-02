import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  UserCog,
  Settings,
  Sun,
  Moon,
  Monitor,
  Type,
  Volume2,
  Music,
  Play,
  Bell,
  BellRing,
  HelpCircle,
  Sparkles,
  Download,
  Upload,
  Trash2,
  Check,
  AlertCircle,
  Save,
} from 'lucide-react';
import { FontSizeScale, SoundThemeId, UserProfile } from '../types';
import { storageService } from '../services/storage';
import { soundService, SOUND_THEMES } from '../services/audio';
import {
  applyFontSize,
  applyTheme,
  saveThemePreference,
  FONT_SIZE_OPTIONS,
} from '../services/theme';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showSystemNotification,
  NotificationPermissionState,
} from '../services/notifications';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  user: UserProfile;
  onUpdateUser: (updated: UserProfile) => void;
  onChangeFontSize?: (scale: FontSizeScale) => void;
  onResetAllData: () => void;
  onOpenProfile?: () => void;
  onOpenFaq?: () => void;
  onOpenIntro?: () => void;
  onOpenTour?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  onUpdateUser,
  onChangeFontSize,
  onResetAllData,
  onOpenProfile,
  onOpenFaq,
  onOpenIntro,
  onOpenTour,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(user.theme);
  const [fontSize, setFontSize] = useState<FontSizeScale>(user.fontSize || 'normal');
  const [soundEnabled, setSoundEnabled] = useState(user.soundEnabled);
  const [soundTheme, setSoundTheme] = useState<SoundThemeId>(user.soundTheme || 'classic');
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notificationsEnabled);
  const [budgetAlert90, setBudgetAlert90] = useState(user.budgetAlert90);
  const [budgetAlert100, setBudgetAlert100] = useState(user.budgetAlert100);
  const [notifPermission, setNotifPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const [isTestingNotif, setIsTestingNotif] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isJustSaved, setIsJustSaved] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setTheme(user.theme);
    setFontSize(user.fontSize || 'normal');
    setSoundEnabled(user.soundEnabled);
    setSoundTheme(user.soundTheme || 'classic');
    setNotificationsEnabled(user.notificationsEnabled);
    setBudgetAlert90(user.budgetAlert90);
    setBudgetAlert100(user.budgetAlert100);
  }, [
    user.theme,
    user.fontSize,
    user.soundEnabled,
    user.soundTheme,
    user.notificationsEnabled,
    user.budgetAlert90,
    user.budgetAlert100,
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2800);
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 3200);
  };

  const applyThemeClass = (selectedTheme: 'light' | 'dark' | 'system') => {
    saveThemePreference(selectedTheme);
    applyTheme(selectedTheme);
  };

  const commitPreferences = (patch: Partial<UserProfile>, feedback?: string) => {
    const updated: UserProfile = {
      ...user,
      theme,
      fontSize,
      soundEnabled,
      soundTheme,
      notificationsEnabled,
      budgetAlert90,
      budgetAlert100,
      ...patch,
    };
    onUpdateUser(updated);
    if (feedback) showToast(feedback);
  };

  const handleSaveAll = () => {
    soundService.setEnabled(soundEnabled);
    soundService.setTheme(soundTheme);
    applyFontSize(fontSize);
    applyThemeClass(theme);
    commitPreferences({}, 'Configurações salvas com sucesso!');
    if (soundEnabled) soundService.playSuccessSound();
    setIsJustSaved(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setIsJustSaved(false), 2400);
  };

  const handleDownloadBackup = () => {
    const jsonStr = storageService.exportBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `MercadoPro_Backup_${new Date().toISOString().split('T')[0]}.json`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Backup baixado com sucesso!');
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
          showToast('Backup restaurado! Recarregando dados...');
          setTimeout(() => window.location.reload(), 1400);
        } else {
          showError('Erro ao importar arquivo de backup.');
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto pb-24 md:pb-8">
      {/* Environment Header: Perfil e Configurações */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
          <UserCog className="w-5.5 h-5.5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight">
            Perfil e Configurações
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">
            Aparência, tamanho das letras, sons, notificações, ajuda e backup
          </p>
        </div>
      </div>

      {/* Segmented Switcher: Meu Perfil | Configurações */}
      {onOpenProfile && (
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-gray-100 dark:bg-gray-800/80 border border-gray-200/70 dark:border-gray-700/60">
          <button
            type="button"
            onClick={onOpenProfile}
            className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-300 hover:text-[#16A36A] dark:hover:text-[#21B77A] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span>Meu Perfil</span>
          </button>
          <button
            type="button"
            className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold bg-white dark:bg-[#1D2521] text-[#16A36A] shadow-xs flex items-center justify-center gap-2 transition"
          >
            <Settings className="w-4 h-4" />
            <span>Configurações</span>
          </button>
        </div>
      )}

      {/* Floating Toasts */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                key="settings-toast-ok"
                initial={{ opacity: 0, y: -32, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.92 }}
                className="fixed top-5 left-1/2 -translate-x-1/2 z-[140] w-[calc(100%-2rem)] max-w-sm px-4 py-3 rounded-2xl bg-[#16A36A] text-white text-xs sm:text-sm font-bold flex items-center gap-3 shadow-2xl pointer-events-none"
              >
                <div className="w-6 h-6 rounded-full bg-white text-[#16A36A] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 stroke-[3.5]" />
                </div>
                <span className="leading-snug">{toastMessage}</span>
              </motion.div>
            )}
            {errorMessage && (
              <motion.div
                key="settings-toast-err"
                initial={{ opacity: 0, y: -32, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.92 }}
                className="fixed top-5 left-1/2 -translate-x-1/2 z-[140] w-[calc(100%-2rem)] max-w-sm px-4 py-3 rounded-2xl bg-[#E05252] text-white text-xs sm:text-sm font-bold flex items-center gap-3 shadow-2xl pointer-events-none"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="leading-snug">{errorMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* 1. Aparência & Leitura */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
          <Sun className="w-4 h-4 text-[#16A36A]" />
          <span>Aparência & Leitura</span>
        </h3>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
              Modo de Cores
            </label>
            <span className="text-[11px] text-gray-400 dark:text-gray-500">
              Padrão: claro
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'light' as const, label: 'Claro', icon: Sun },
              { id: 'dark' as const, label: 'Escuro', icon: Moon },
              { id: 'system' as const, label: 'Automático', icon: Monitor },
            ].map(t => {
              const Icon = t.icon;
              const isSelected = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    applyThemeClass(t.id);
                    commitPreferences({ theme: t.id });
                  }}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition active:scale-95 cursor-pointer ${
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
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Sua escolha fica salva até você alterar novamente.
          </p>
        </div>

        <div data-tour="font-size-selector" className="space-y-2.5 pt-2 border-t border-gray-100 dark:border-gray-800">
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
                  <span className="text-[10px] opacity-75 leading-snug text-center mt-0.5">
                    {opt.shortDesc}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5">
              Prévia de leitura
            </span>
            <p className="text-sm font-bold text-gray-900 dark:text-white leading-snug">
              Arroz branco (5kg) — R$ 28,90
            </p>
          </div>
        </div>
      </div>

      {/* 2. Sons & Temas Sonoros */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <label className="flex items-center justify-between cursor-pointer">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-[#16A36A]" />
            <div>
              <span className="text-sm font-extrabold text-gray-900 dark:text-white block">
                Sons & Vibração
              </span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                Feedback sonoro ao marcar itens e receber novidades na lista
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={e => {
              const checked = e.target.checked;
              setSoundEnabled(checked);
              soundService.setEnabled(checked);
              commitPreferences({ soundEnabled: checked });
              if (checked) soundService.playPreview(soundTheme);
            }}
            className="w-4 h-4 text-[#16A36A] rounded-md focus:ring-[#16A36A]"
          />
        </label>

        <div
          className={`pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2.5 ${
            !soundEnabled ? 'opacity-55' : ''
          }`}
        >
          <span className="text-xs font-bold text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-[#16A36A]" />
            <span>Escolha o som do app (toque para ouvir)</span>
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SOUND_THEMES.map(themeOpt => {
              const isSelected = soundTheme === themeOpt.id;
              return (
                <button
                  key={themeOpt.id}
                  type="button"
                  onClick={() => {
                    setSoundTheme(themeOpt.id);
                    soundService.setTheme(themeOpt.id);
                    soundService.playPreview(themeOpt.id);
                    commitPreferences({ soundTheme: themeOpt.id });
                  }}
                  className={`p-2.5 rounded-xl border-2 text-left transition active:scale-[0.98] flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'border-[#16A36A] bg-[#16A36A]/10 shadow-xs'
                      : 'border-gray-200/80 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/40 hover:border-[#16A36A]/45'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: themeOpt.accentColor }}
                      />
                      <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                        {themeOpt.name}
                      </span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-gray-200/70 dark:bg-gray-700 text-gray-600 dark:text-gray-300 shrink-0">
                        {themeOpt.tag}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 block mt-0.5 truncate">
                      {themeOpt.description}
                    </span>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#16A36A] text-white'
                        : 'bg-gray-200/80 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Notificações & Alertas */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3.5">
        <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
          <BellRing className="w-4 h-4 text-[#16A36A]" />
          <span>Notificações & Alertas</span>
        </h3>

        <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-[#16A36A]/30 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <div className="min-w-0">
              <span className="text-xs font-bold text-gray-900 dark:text-white block">
                Notificar com tela apagada / bloqueada
              </span>
              <span className="text-[10px] text-gray-500 dark:text-gray-400 block leading-snug">
                Alerta com som e vibração para novidades na lista compartilhada e avisos do app
              </span>
            </div>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={async e => {
                const checked = e.target.checked;
                setNotificationsEnabled(checked);
                commitPreferences({ notificationsEnabled: checked });
                if (checked && notifPermission === 'default') {
                  const nextPerm = await requestNotificationPermission();
                  setNotifPermission(nextPerm);
                }
              }}
              className="w-4 h-4 text-[#16A36A] rounded-md focus:ring-[#16A36A] shrink-0"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                notifPermission === 'granted'
                  ? 'bg-[#16A36A]/15 text-[#16A36A]'
                  : notifPermission === 'denied'
                  ? 'bg-red-500/15 text-[#E05252]'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {notifPermission === 'granted'
                ? 'Permissão ativa no aparelho'
                : notifPermission === 'denied'
                ? 'Bloqueado no navegador'
                : notifPermission === 'unsupported'
                ? 'Navegador sem suporte a alertas'
                : 'Aguardando permissão'}
            </span>

            {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={async () => {
                  const perm = await requestNotificationPermission();
                  setNotifPermission(perm);
                  if (perm === 'granted') {
                    setNotificationsEnabled(true);
                    commitPreferences({ notificationsEnabled: true });
                    soundService.playPreview(soundTheme);
                    await showSystemNotification({
                      title: 'MercadoPro — Alertas ativos!',
                      body: 'Agora você recebe avisos com som quando alguém mexer na sua lista.',
                      tag: 'mp-notif-enabled',
                    });
                  } else if (perm === 'denied') {
                    showError('Ative as notificações nas configurações do navegador/site.');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-[11px] font-bold transition active:scale-95 cursor-pointer"
              >
                Ativar Notificações com Som
              </button>
            )}

            {notifPermission === 'granted' && (
              <button
                type="button"
                disabled={isTestingNotif}
                onClick={async () => {
                  setIsTestingNotif(true);
                  soundService.playPreview(soundTheme);
                  const ok = await showSystemNotification({
                    title: 'MercadoPro — Teste de Alerta',
                    body: 'Alguém adicionou "Café torrado" na sua lista compartilhada!',
                    tag: `mp-test-${Date.now()}`,
                  });
                  setIsTestingNotif(false);
                  if (!ok) {
                    showError('Não foi possível exibir o alerta do sistema neste modo.');
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1D2521] border border-[#16A36A]/40 text-[#16A36A] hover:bg-[#16A36A]/10 text-[11px] font-bold transition cursor-pointer disabled:opacity-60"
              >
                Testar Alerta
              </button>
            )}
          </div>
        </div>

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
            onChange={e => {
              const checked = e.target.checked;
              setBudgetAlert90(checked);
              setBudgetAlert100(checked);
              commitPreferences({ budgetAlert90: checked, budgetAlert100: checked });
            }}
            className="w-4 h-4 text-[#16A36A] rounded-md focus:ring-[#16A36A]"
          />
        </label>

        <button
          type="button"
          onClick={handleSaveAll}
          className={`w-full py-2.5 px-4 rounded-2xl text-white font-extrabold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer ${
            isJustSaved ? 'bg-emerald-600' : 'bg-[#16A36A] hover:bg-[#128958]'
          }`}
        >
          {isJustSaved ? <Check className="w-4 h-4 stroke-[3]" /> : <Save className="w-4 h-4" />}
          <span>{isJustSaved ? 'Configurações Salvas!' : 'Salvar Configurações'}</span>
        </button>
      </div>

      {/* 4. Ajuda & Tutoriais */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-gray-900 dark:text-white font-extrabold text-sm">
          <HelpCircle className="w-4 h-4 text-[#16A36A]" />
          <span>Central de Ajuda & Tutoriais</span>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Acesse o passo a passo completo e as respostas para as dúvidas mais frequentes.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          {onOpenFaq && (
            <button
              type="button"
              onClick={onOpenFaq}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-[#16A36A]/30 text-[#16A36A] dark:text-[#21B77A] text-xs font-bold hover:bg-[#16A36A]/20 transition cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Guia Passo a Passo & FAQ</span>
            </button>
          )}
          {onOpenTour && (
            <button
              type="button"
              onClick={onOpenTour}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Tour Guiado na Tela</span>
            </button>
          )}
          {onOpenIntro && (
            <button
              type="button"
              onClick={onOpenIntro}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-semibold hover:bg-gray-200 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Rever Apresentação</span>
            </button>
          )}
        </div>
      </div>

      {/* 5. Backup & Dados */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">
          Backup, Exportação e Dados
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#16A36A]" />
            <span>Baixar Backup (JSON)</span>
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
            className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-red-50 dark:bg-red-950/30 hover:bg-[#E05252] border border-red-200 dark:border-red-900/50 text-[#E05252] hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Limpar Minhas Listas e Histórico</span>
          </button>
          <p className="text-[11px] text-gray-400">
            Apaga todas as suas listas, histórico e produtos favoritos salvos na sua conta.
          </p>
        </div>
      </div>

      <ConfirmModal
        isOpen={isResetModalOpen}
        title="Apagar Todos os Dados?"
        description="Tem certeza que deseja limpar permanentemente todas as suas listas de compras, histórico e produtos favoritos?"
        confirmText="Sim, Apagar Tudo"
        cancelText="Cancelar"
        onConfirm={() => {
          onResetAllData();
          showToast('Todos os dados foram apagados.');
        }}
        onClose={() => setIsResetModalOpen(false)}
      />
    </div>
  );
};
