import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ShoppingList, ActivityLogItem, UserProfile } from '../types';
import { storageService } from '../services/storage';
import { soundService } from '../services/audio';
import { sendDirectListInviteByUsername, normalizeInviteUsername } from '../services/cloudSync';
import { UserAvatar } from './UserAvatar';
import {
  Users,
  Copy,
  Check,
  Send,
  X,
  QrCode,
  Download,
  Activity,
  Clock,
  Share2,
  UserPlus,
  ShoppingCart,
  PlusCircle,
  Trash2,
  Edit3,
  ScanLine,
  AtSign,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface ShareListModalProps {
  isOpen: boolean;
  onClose: () => void;
  list: ShoppingList;
  currentUserId?: string;
  currentUser?: UserProfile;
  onOpenScanner?: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return 'agora';
  if (diffSec < 60) return `há ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `há ${diffHour}h`;
  const diffDay = Math.floor(diffHour / 24);
  return diffDay === 1 ? 'ontem' : `há ${diffDay}d`;
}

function getActivityBadge(action: ActivityLogItem['action']) {
  switch (action) {
    case 'join_list':
      return { icon: UserPlus, color: 'text-emerald-600 bg-emerald-500/10' };
    case 'add_item':
      return { icon: PlusCircle, color: 'text-[#16A36A] bg-[#16A36A]/10' };
    case 'buy_item':
    case 'unbuy_item':
      return { icon: ShoppingCart, color: 'text-blue-600 bg-blue-500/10' };
    case 'remove_item':
      return { icon: Trash2, color: 'text-[#E05252] bg-red-500/10' };
    default:
      return { icon: Edit3, color: 'text-amber-600 bg-amber-500/10' };
  }
}

export const ShareListModal: React.FC<ShareListModalProps> = ({
  isOpen,
  onClose,
  list,
  currentUserId,
  currentUser,
  onOpenScanner,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [downloadedQr, setDownloadedQr] = useState(false);
  const [activeSection, setActiveSection] = useState<'share' | 'activity'>('share');
  const [targetUsername, setTargetUsername] = useState('');
  const [isSendingInvite, setIsSendingInvite] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sentToUsernames, setSentToUsernames] = useState<string[]>([]);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setTargetUsername('');
      setInviteFeedback(null);
      setIsSendingInvite(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const appBaseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://mercadopro.app';
  const inviteUrl = `${appBaseUrl}/#invite=${list.inviteCode}`;
  const recentActivity = Array.isArray(list.recentActivity)
    ? [...list.recentActivity].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    : [];

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(inviteUrl);
    soundService.playAddSound();
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(list.inviteCode);
    soundService.playAddSound();
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDownloadQrPng = () => {
    const svgEl = qrContainerRef.current?.querySelector('svg');
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const size = 640;
      const padding = 48;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size + 96;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(img, padding, padding, size - padding * 2, size - padding * 2);

      ctx.fillStyle = '#111827';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(list.name.slice(0, 32), size / 2, size + 18);

      ctx.fillStyle = '#16A36A';
      ctx.font = 'bold 26px monospace';
      ctx.fillText(`Código: ${list.inviteCode}`, size / 2, size + 58);

      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `MercadoPro-QR-${list.inviteCode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      soundService.playSuccessSound();
      setDownloadedQr(true);
      setTimeout(() => setDownloadedQr(false), 2200);
    };
    img.src = url;
  };

  const handleShareWhatsApp = () => {
    const formattedList = storageService.exportListToWhatsApp(list.id);
    const text =
      `📲 *Entre na nossa lista em tempo real no MercadoPro!*\n` +
      `🔑 Código: *${list.inviteCode}*\n` +
      `🔗 Link direto: ${inviteUrl}\n\n` +
      formattedList;
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    const link = document.createElement('a');
    link.href = whatsappUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `MercadoPro — ${list.name}`,
          text: `Entre na lista "${list.name}" em tempo real! Código: ${list.inviteCode}`,
          url: inviteUrl,
        });
      } catch {
        // User canceled native share sheet
      }
    } else {
      handleCopyLink();
    }
  };

  const handleSendDirectInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId || !currentUser) {
      setInviteFeedback({
        type: 'err',
        text: 'Faça login na sua conta para enviar convites pelo @usuario.',
      });
      return;
    }
    const clean = normalizeInviteUsername(targetUsername);
    if (!clean) {
      setInviteFeedback({ type: 'err', text: 'Digite o @usuario da pessoa (ex: @maria).' });
      return;
    }

    setIsSendingInvite(true);
    setInviteFeedback(null);
    try {
      const { target } = await sendDirectListInviteByUsername(
        list,
        clean,
        currentUserId,
        currentUser
      );
      soundService.playSuccessSound();
      setTargetUsername('');
      setSentToUsernames(prev => (prev.includes(target.username) ? prev : [target.username, ...prev]));
      setInviteFeedback({
        type: 'ok',
        text: `Convite enviado para @${target.username} (${target.displayName})! Assim que abrir o app, aparece para aceitar na hora.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível enviar o convite.';
      const friendly = msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')
        ? 'Permissão pendente no Firebase. Publique as regras atualizadas (firestore.rules) no Console do Firebase.'
        : msg;
      setInviteFeedback({ type: 'err', text: friendly });
    } finally {
      setIsSendingInvite(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-gray-900 dark:text-white text-sm sm:text-base truncate">
                Compartilhar ao Vivo
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                {list.name} • {list.members.length} {list.members.length === 1 ? 'participante' : 'participantes'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 shrink-0 cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-5 pt-3 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 dark:bg-gray-800/80 rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveSection('share')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeSection === 'share'
                  ? 'bg-white dark:bg-[#1D2521] text-[#16A36A] shadow-xs'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Code & Convite</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('activity')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeSection === 'activity'
                  ? 'bg-white dark:bg-[#1D2521] text-[#16A36A] shadow-xs'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Atividade ao Vivo</span>
              {recentActivity.length > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-[#16A36A]/15 text-[#16A36A] font-black">
                  {recentActivity.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {activeSection === 'share' ? (
            <>
              {/* Direct Invite by @username */}
              <form
                onSubmit={handleSendDirectInvite}
                className="p-4 rounded-3xl bg-white dark:bg-[#17201B] border-2 border-[#16A36A]/35 shadow-xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="share-username-input"
                    className="text-xs font-extrabold text-gray-900 dark:text-white flex items-center gap-1.5"
                  >
                    <AtSign className="w-4 h-4 text-[#16A36A]" />
                    <span>Convidar direto pelo @usuario</span>
                  </label>
                  <span className="text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                    Mais prático
                  </span>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1 min-w-0">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-black text-[#16A36A] pointer-events-none">
                      @
                    </span>
                    <input
                      id="share-username-input"
                      type="text"
                      value={targetUsername}
                      onChange={e => {
                        setTargetUsername(e.target.value.replace(/^@+/, '').replace(/\s+/g, ''));
                        if (inviteFeedback) setInviteFeedback(null);
                      }}
                      placeholder="ex: maria.silva"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="w-full pl-7 pr-3 py-2.5 text-xs sm:text-sm font-semibold bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-[#16A36A]/40 focus:border-[#16A36A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSendingInvite || !targetUsername.trim()}
                    className="px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-extrabold shadow-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50 disabled:pointer-events-none shrink-0 cursor-pointer"
                  >
                    {isSendingInvite ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UserPlus className="w-4 h-4" />
                    )}
                    <span>Enviar</span>
                  </button>
                </div>

                {inviteFeedback && (
                  <div
                    className={`flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] font-semibold leading-snug ${
                      inviteFeedback.type === 'ok'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/60'
                        : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/50'
                    }`}
                  >
                    {inviteFeedback.type === 'ok' ? (
                      <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#16A36A]" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#E05252]" />
                    )}
                    <span>{inviteFeedback.text}</span>
                  </div>
                )}

                {sentToUsernames.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] font-semibold text-gray-400">Enviados agora:</span>
                    {sentToUsernames.map(u => (
                      <span
                        key={u}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full"
                      >
                        <Check className="w-2.5 h-2.5" />@{u}
                      </span>
                    ))}
                  </div>
                )}

                {!inviteFeedback && sentToUsernames.length === 0 && (
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                    A pessoa recebe o convite na hora dentro do app e entra com 1 toque — sem precisar ler QR Code!
                  </p>
                )}
              </form>

              {/* QR Code Card */}
              <div className="p-4 rounded-3xl bg-gradient-to-br from-[#16A36A]/10 via-[#21B77A]/5 to-transparent border border-[#16A36A]/25 flex flex-col sm:flex-row items-center gap-4">
                <div
                  ref={qrContainerRef}
                  className="p-3 bg-white rounded-2xl shadow-md border border-gray-100 shrink-0"
                >
                  <QRCodeSVG
                    value={inviteUrl}
                    size={136}
                    level="M"
                    fgColor="#111827"
                    bgColor="#FFFFFF"
                    includeMargin={false}
                  />
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0 w-full">
                  <div>
                    <span className="text-[10px] font-bold text-[#16A36A] uppercase tracking-wider block">
                      Aponte a câmera do celular
                    </span>
                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug mt-0.5">
                      Quem ler o QR Code entra automaticamente na lista e vê tudo em tempo real.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-gray-800 border border-[#16A36A]/30">
                      <span className="text-[9px] text-gray-400 uppercase font-bold block leading-none">
                        Código
                      </span>
                      <span className="text-base sm:text-lg font-mono font-black text-gray-900 dark:text-white tracking-wider">
                        {list.inviteCode}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-gray-800 hover:bg-gray-50 border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 transition active:scale-95 cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-[#16A36A]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode ? 'Copiado!' : 'Copiar'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadQrPng}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold transition active:scale-95 cursor-pointer"
                    >
                      {downloadedQr ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                      <span>{downloadedQr ? 'Salvo!' : 'Baixar QR'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Direct Link & Quick Share Buttons */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
                  Link direto para entrar:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-600 dark:text-gray-300 truncate"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-3.5 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-bold hover:opacity-90 flex items-center gap-1.5 transition shrink-0 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-[#16A36A]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#25D366] text-white font-bold text-xs hover:brightness-105 active:scale-95 shadow-xs transition cursor-pointer"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>Enviar no WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#16A36A]/10 text-[#16A36A] border border-[#16A36A]/30 font-bold text-xs hover:bg-[#16A36A]/20 active:scale-95 transition cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>Compartilhar Convite</span>
                  </button>
                </div>

                {onOpenScanner && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenScanner();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white dark:bg-[#17201B] text-gray-800 dark:text-gray-100 border border-dashed border-[#16A36A]/50 font-bold text-xs hover:bg-[#16A36A]/10 hover:text-[#16A36A] active:scale-95 transition cursor-pointer"
                  >
                    <ScanLine className="w-4 h-4 text-[#16A36A] shrink-0" />
                    <span>Ler QR de outra lista / Conectar</span>
                  </button>
                )}
              </div>

              {/* Active Participants */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                    Participantes Ativos ({list.members.length})
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A36A]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A36A] animate-pulse" />
                    Tempo real
                  </span>
                </div>
                <div className="space-y-2">
                  {list.members.map(member => {
                    const isMe = currentUserId && member.id === currentUserId;
                    return (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar
                            avatar={member.avatar}
                            name={member.name}
                            size="sm"
                            animated={false}
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-xs sm:text-sm text-gray-800 dark:text-gray-200 block truncate">
                              {member.name} {isMe ? '(Você)' : ''}
                            </span>
                            <span className="text-[10px] text-gray-400 block">
                              {member.role === 'owner' ? 'Criador da lista' : 'Editor em tempo real'}
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full shrink-0">
                          Ao vivo
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Live Activity Feed */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  Histórico ao Vivo da Lista
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A36A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16A36A] animate-pulse" />
                  Atualizando sozinho
                </span>
              </div>

              {recentActivity.length === 0 ? (
                <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800">
                  <Activity className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    Nenhuma atividade registrada ainda.
                  </p>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Quando alguém entrar pelo QR Code ou mexer nos itens, tudo aparece aqui na hora!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentActivity.map(entry => {
                    const badge = getActivityBadge(entry.action);
                    const Icon = badge.icon;
                    return (
                      <div
                        key={entry.id}
                        className="flex items-start gap-2.5 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800"
                      >
                        <UserAvatar
                          avatar={entry.userAvatar}
                          name={entry.userName}
                          size="sm"
                          animated={false}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs text-gray-900 dark:text-white truncate">
                              {entry.userName}
                            </span>
                            <span className="text-[10px] text-gray-400 flex items-center gap-1 shrink-0">
                              <Clock className="w-2.5 h-2.5" />
                              {formatRelativeTime(entry.timestamp)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 leading-snug break-words">
                            {entry.details}
                          </p>
                        </div>
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${badge.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
