import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { UserProfile } from '../types';
import { PRESET_AVATARS } from '../data/avatars';
import { UserAvatar } from './UserAvatar';
import { soundService } from '../services/audio';
import { compressProfileImage, formatBytes } from '../utils/imageCompress';
import {
  X,
  Check,
  Sparkles,
  Camera,
  User,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onSave: (updatedUser: UserProfile) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onSave,
}) => {
  const [name, setName] = useState(user.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState(user.avatar || 'avatar_cart');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(
    user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:image'))
      ? user.avatar
      : null
  );
  const [isCompressing, setIsCompressing] = useState(false);
  const [photoBadge, setPhotoBadge] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(user.name || '');
    setSelectedAvatar(user.avatar || 'avatar_cart');
    setCustomPhotoUrl(
      user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:image'))
        ? user.avatar
        : null
    );
    setPhotoBadge(null);
    setErrorMsg(null);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, user.name, user.avatar, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Escolha uma imagem de até 15MB.');
      return;
    }

    setErrorMsg(null);
    setIsCompressing(true);
    try {
      const result = await compressProfileImage(file, {
        maxDimension: 320,
        maxBytes: 85 * 1024,
        initialQuality: 0.86,
      });
      setCustomPhotoUrl(result.dataUrl);
      setSelectedAvatar(result.dataUrl);
      setPhotoBadge(
        `Otimizada: ${formatBytes(result.compressedBytes)} (antes ${formatBytes(result.originalBytes)})`
      );
      soundService.playAddSound();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Não foi possível processar esta foto.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSelectPreset = (avatarId: string) => {
    setSelectedAvatar(avatarId);
    setCustomPhotoUrl(null);
    setPhotoBadge(null);
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundService.playSuccessSound();
    onSave({
      ...user,
      name: name.trim(),
      avatar: selectedAvatar,
    });
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">
                Personalizar Meu Perfil
              </h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                Escolha seu nome e seu avatar ou foto
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Live Avatar Preview */}
          <div className="flex flex-col items-center justify-center py-1">
            <div className="relative group">
              <UserAvatar avatar={selectedAvatar} name={name} size="xl" />
              {customPhotoUrl && (
                <button
                  type="button"
                  onClick={() => handleSelectPreset('avatar_cart')}
                  className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-md hover:bg-red-600 transition cursor-pointer"
                  title="Remover foto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="mt-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
              {photoBadge ? (
                <span className="text-[#16A36A] font-bold">{photoBadge}</span>
              ) : (
                'Pré-visualização do seu avatar'
              )}
            </span>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-[#E05252] text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Name Field */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Como deseja ser chamado?
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ex: João, Maria, Família Silva..."
              className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-2xl text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
            />
          </div>

          {/* Upload Custom Photo Button */}
          <div>
            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Foto personalizada (compactada automaticamente):
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={isCompressing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 hover:border-[#16A36A] hover:bg-[#16A36A]/5 text-xs font-semibold text-gray-600 dark:text-gray-300 transition cursor-pointer disabled:opacity-60"
            >
              {isCompressing ? (
                <Loader2 className="w-4 h-4 text-[#16A36A] animate-spin" />
              ) : (
                <Camera className="w-4 h-4 text-[#16A36A]" />
              )}
              <span>
                {isCompressing
                  ? 'Otimizando foto...'
                  : customPhotoUrl
                  ? 'Trocar foto do aparelho'
                  : 'Carregar foto do celular/computador'}
              </span>
            </button>
          </div>

          {/* Preset Animated Icons Grid */}
          <div>
            <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#16A36A]" />
              Ou escolha um ícone animado:
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {PRESET_AVATARS.map(preset => {
                const isSelected = selectedAvatar === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`relative p-2 rounded-2xl flex flex-col items-center justify-center transition border cursor-pointer ${
                      isSelected
                        ? 'border-[#16A36A] bg-[#16A36A]/10 scale-105 shadow-sm'
                        : 'border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                    title={preset.name}
                  >
                    <UserAvatar avatar={preset.id} size="sm" />
                    <span className="text-[9px] font-semibold text-gray-600 dark:text-gray-400 mt-1 truncate max-w-full">
                      {preset.name}
                    </span>
                    {isSelected && (
                      <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#16A36A] text-white flex items-center justify-center text-[8px]">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isCompressing}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#16A36A]/20 hover:brightness-105 active:scale-95 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Salvar Perfil</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
