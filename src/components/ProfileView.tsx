import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, SyncState } from '../types';
import { soundService } from '../services/audio';
import { UserAvatar } from './UserAvatar';
import { ChangePasswordCard } from './ChangePasswordCard';
import { PRESET_AVATARS } from '../data/avatars';
import { compressProfileImage, formatBytes } from '../utils/imageCompress';
import {
  User,
  Settings,
  ShieldCheck,
  Trash2,
  Check,
  Save,
  Camera,
  Sparkles,
  AlertCircle,
  Cloud,
  LogOut,
  LogIn,
  RefreshCw,
  Eye,
  X,
  Loader2,
  ChevronRight,
  Users,
  UserCog,
} from 'lucide-react';

interface ProfileViewProps {
  user: UserProfile;
  onUpdateUser: (updated: UserProfile) => void;
  onOpenSettings?: () => void;
  isCloudAuthenticated?: boolean;
  syncState?: SyncState;
  onOpenAuth?: () => void;
  onLogout?: () => void;
  onAccountDeleted?: () => void;
  onEmailReloginRequired?: (newEmail: string) => void;
  onForceSync?: () => void;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  contactsCount?: number;
  onOpenContacts?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onUpdateUser,
  onOpenSettings,
  isCloudAuthenticated = false,
  syncState = 'synced',
  onOpenAuth,
  onLogout,
  onAccountDeleted,
  onEmailReloginRequired,
  onForceSync,
  isAdmin = false,
  onOpenAdmin,
  contactsCount = 0,
  onOpenContacts,
}) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [avatar, setAvatar] = useState(user.avatar || 'avatar_cart');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isJustSaved, setIsJustSaved] = useState(false);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [photoSizeInfo, setPhotoSizeInfo] = useState<string | null>(null);
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);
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
  }, [user.name, user.email, user.avatar]);

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 3000);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3000);
  };

  const isCustomPhoto = Boolean(
    avatar && (avatar.startsWith('http') || avatar.startsWith('data:image'))
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      showError('Escolha uma imagem de até 15MB.');
      return;
    }
    setIsCompressingPhoto(true);
    try {
      const result = await compressProfileImage(file, {
        maxDimension: 320,
        maxBytes: 85 * 1024,
        initialQuality: 0.86,
      });
      setAvatar(result.dataUrl);
      setPhotoSizeInfo(
        `Otimizada: ${formatBytes(result.compressedBytes)} (antes ${formatBytes(result.originalBytes)})`
      );
      if (user.soundEnabled) soundService.playAddSound();
    } catch (err: any) {
      showError(err?.message || 'Não foi possível processar esta foto.');
    } finally {
      setIsCompressingPhoto(false);
    }
  };

  useEffect(() => {
    if (!isPhotoPreviewOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setIsPhotoPreviewOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isPhotoPreviewOpen]);

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated: UserProfile = {
      ...user,
      name: name.trim(),
      email: email.trim(),
      avatar: avatar || 'avatar_cart',
    };
    onUpdateUser(updated);
    if (user.soundEnabled) {
      soundService.playSuccessSound();
    }
    setIsJustSaved(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setIsJustSaved(false), 2600);
    showToast('Perfil salvo com sucesso!');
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
            Sua conta, foto, segurança, aparência, letras, sons e backup
          </p>
        </div>
      </div>

      {/* Segmented Switcher: Meu Perfil | Configurações */}
      {onOpenSettings && (
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-gray-100 dark:bg-gray-800/80 border border-gray-200/70 dark:border-gray-700/60">
          <button
            type="button"
            className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold bg-white dark:bg-[#1D2521] text-[#16A36A] shadow-xs flex items-center justify-center gap-2 transition"
          >
            <User className="w-4 h-4" />
            <span>Meu Perfil</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-300 hover:text-[#16A36A] dark:hover:text-[#21B77A] flex items-center justify-center gap-2 transition cursor-pointer"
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
                key="profile-toast-success"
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
                key="profile-toast-error"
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

      {/* Account Hero Card */}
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
                      ? 'Tempo real ativo'
                      : syncState === 'syncing'
                      ? 'Sincronizando...'
                      : syncState === 'offline'
                      ? 'Offline — sobe ao conectar'
                      : 'Erro de conexão'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5 leading-snug truncate">
                  {user.email || 'Sem e-mail real vinculado'}
                </p>
              </>
            ) : (
              <>
                <span className="font-extrabold text-sm text-gray-900 dark:text-white block">
                  Conecte sua conta
                </span>
                <p className="text-xs text-gray-400 mt-0.5 leading-snug">
                  Suas listas ficam protegidas e acessíveis em qualquer aparelho.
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
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Exclusive BJC Admin Panel Card */}
      {isAdmin && onOpenAdmin && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F241B] via-[#133528] to-[#16A36A] text-white p-5 shadow-md shadow-[#16A36A]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-sm text-white">
                  Painel Administrativo BJC
                </span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-300/30 text-emerald-100">
                  Exclusivo
                </span>
              </div>
              <p className="text-xs text-emerald-100/80 mt-0.5 leading-snug">
                Veja usuários cadastrados, horários de acesso, quem tem listas e envie avisos em tempo real.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0F241B] hover:bg-emerald-50 font-extrabold text-xs shadow-xs transition active:scale-95 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#16A36A]" />
            <span>Abrir Painel</span>
          </button>
        </div>
      )}

      {/* Personal Identity & Avatar Card */}
      <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-gray-100 dark:border-gray-800">
          <div className="relative group self-center sm:self-auto">
            <button
              type="button"
              onClick={() => isCustomPhoto && setIsPhotoPreviewOpen(true)}
              className={`block rounded-2xl focus:outline-hidden ${isCustomPhoto ? 'cursor-zoom-in' : 'cursor-default'}`}
              title={isCustomPhoto ? 'Toque para ampliar a foto' : 'Seu avatar'}
            >
              <UserAvatar avatar={avatar} name={name} size="xl" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isCompressingPhoto}
              className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-[#16A36A] text-white shadow-md hover:bg-[#128958] transition cursor-pointer disabled:opacity-60"
              title="Trocar foto"
            >
              {isCompressingPhoto ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <div className="text-center sm:text-left flex-1 min-w-0">
            <h3 className="font-extrabold text-lg text-gray-900 dark:text-white">
              {name || 'Meu Perfil'}
            </h3>
            <p className="text-xs text-gray-400">
              {email || 'Sem e-mail cadastrado'}
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1.5">
              {isCustomPhoto && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsPhotoPreviewOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#16A36A] bg-[#16A36A]/10 hover:bg-[#16A36A]/20 px-2.5 py-0.5 rounded-full transition cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Ver foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatar('avatar_cart');
                      setPhotoSizeInfo(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E05252] bg-red-500/10 hover:bg-red-500/20 px-2.5 py-0.5 rounded-full transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remover foto</span>
                  </button>
                </>
              )}
              {photoSizeInfo && (
                <span className="inline-block text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                  {photoSizeInfo}
                </span>
              )}
            </div>
          </div>
        </div>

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
                E-mail de contato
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

          <div className="pt-1">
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
                className="text-[11px] font-semibold text-[#16A36A] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Carregar Foto</span>
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {PRESET_AVATARS.map(preset => {
                const isSelected = avatar === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAvatar(preset.id);
                      setPhotoSizeInfo(null);
                    }}
                    className={`p-2 rounded-2xl flex flex-col items-center justify-center transition border cursor-pointer ${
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

          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            className={`w-full py-3 px-4 rounded-2xl text-white font-extrabold text-xs sm:text-sm shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              isJustSaved
                ? 'bg-emerald-600 shadow-emerald-600/35'
                : 'bg-[#16A36A] hover:bg-[#128958] shadow-[#16A36A]/25'
            }`}
          >
            {isJustSaved ? (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Perfil Salvo!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Salvar Perfil</span>
              </>
            )}
          </motion.button>
        </form>
      </div>

      {/* Quick Link to Amigos & Família main tab */}
      {onOpenContacts && (
        <button
          type="button"
          onClick={onOpenContacts}
          className="w-full bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/45 rounded-3xl p-4 shadow-xs flex items-center justify-between gap-3 transition active:scale-[0.99] cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-gray-900 dark:text-white">
                  Amigos & Família
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#16A36A]/12 text-[#16A36A]">
                  {contactsCount}
                </span>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400 block truncate">
                Acesse na barra principal para organizar parentescos e convidar com 1 toque
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
        </button>
      )}

      {/* Security: Password, Email Bind/Change & Account Deletion */}
      {isCloudAuthenticated && (
        <ChangePasswordCard
          username={user.username}
          userEmail={user.email}
          soundEnabled={user.soundEnabled}
          onEmailVerified={newEmail => {
            setEmail(newEmail);
            onUpdateUser({ ...user, email: newEmail });
            showToast(`E-mail de acesso atualizado para ${newEmail}!`);
          }}
          onReloginRequired={onEmailReloginRequired}
          onAccountDeleted={onAccountDeleted}
        />
      )}

      {/* Quick Link to Settings */}
      {onOpenSettings && (
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 hover:border-[#16A36A]/40 rounded-3xl p-4 shadow-xs flex items-center justify-between gap-3 transition active:scale-[0.99] cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-sm text-gray-900 dark:text-white block">
                Configurações do Aplicativo
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 block truncate">
                Tema, tamanho das letras, sons, notificações, ajuda e backup
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
        </button>
      )}

      {/* Full-View Profile Photo Preview Lightbox */}
      {typeof document !== 'undefined' &&
        isPhotoPreviewOpen &&
        isCustomPhoto &&
        createPortal(
          <div
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
            onClick={() => setIsPhotoPreviewOpen(false)}
          >
            <div
              className="relative max-w-sm w-full flex flex-col items-center gap-3"
              onClick={e => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setIsPhotoPreviewOpen(false)}
                className="self-end p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={avatar}
                alt={name || 'Foto de perfil'}
                className="w-full max-h-[70vh] object-contain rounded-3xl shadow-2xl bg-black/40"
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
