import React, { useState } from 'react';
import { ShoppingList } from '../types';
import { storageService } from '../services/storage';
import { soundService } from '../services/audio';
import { 
  Users, 
  Copy, 
  Check, 
  Share2, 
  Send, 
  X, 
  ShieldCheck, 
  Sparkles,
  Smartphone,
  Bell
} from 'lucide-react';

interface ShareListModalProps {
  isOpen: boolean;
  onClose: () => void;
  list: ShoppingList;
  onSimulatePartnerAction: (actionType: 'add_item' | 'buy_item' | 'change_qty') => void;
}

export const ShareListModal: React.FC<ShareListModalProps> = ({
  isOpen,
  onClose,
  list,
  onSimulatePartnerAction,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  if (!isOpen) return null;

  const appBaseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://mercadopro.app';
  const inviteUrl = `${appBaseUrl}/#invite=${list.inviteCode}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(list.inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = storageService.exportListToWhatsApp(list.id);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-gray-100 dark:border-gray-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base">
                Modo Casal & Família
              </h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                Compartilhe a lista em tempo real com seu parceiro(a)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Invite Code Highlight Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#16A36A]/10 via-[#21B77A]/10 to-transparent border border-[#16A36A]/20 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#16A36A] tracking-wider uppercase block">
                Código de Acesso Rápido
              </span>
              <span className="text-2xl font-mono font-black text-gray-900 dark:text-white tracking-widest">
                {list.inviteCode}
              </span>
            </div>
            <button
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 shadow-xs border border-gray-200 dark:border-gray-700 transition"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-[#16A36A]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copiado!' : 'Copiar'}</span>
            </button>
          </div>

          {/* Share Link & WhatsApp */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Link direto de sincronização:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="flex-1 px-3 py-2 text-xs font-mono bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-600 dark:text-gray-300 truncate"
              />
              <button
                onClick={handleCopyLink}
                className="px-3.5 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-semibold hover:bg-[#128958] flex items-center gap-1.5 transition shrink-0"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>

            <button
              onClick={handleShareWhatsApp}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#25D366] text-white font-semibold text-xs sm:text-sm hover:brightness-105 active:scale-95 shadow-xs transition"
            >
              <Send className="w-4 h-4" />
              <span>Enviar Lista Formatada no WhatsApp</span>
            </button>
          </div>

          {/* Participants in List */}
          <div>
            <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider block mb-2">
              Participantes Ativos ({list.members.length})
            </span>
            <div className="space-y-2">
              {list.members.map(member => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="w-8 h-8 rounded-full object-cover border border-[#16A36A]/30"
                    />
                    <div>
                      <span className="font-semibold text-xs sm:text-sm text-gray-800 dark:text-gray-200 block">
                        {member.name}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {member.role === 'owner' ? 'Criador da lista' : 'Pode editar e comprar'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                    Sincronizado
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Simulation Playground: Test Family Live Collaboration */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs mb-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Simulação de Teste em Família</span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-300 mb-3">
              Teste agora mesmo como o MercadoPro reage quando seu parceiro(a) faz alterações no outro celular:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSimulatePartnerAction('add_item')}
                className="p-2 text-left bg-white dark:bg-gray-800 rounded-xl border border-amber-200 dark:border-amber-800 text-xs font-semibold text-gray-800 dark:text-gray-200 hover:bg-amber-50/50 transition"
              >
                + Simular Bruno adicionando item
              </button>
              <button
                type="button"
                onClick={() => onSimulatePartnerAction('buy_item')}
                className="p-2 text-left bg-white dark:bg-gray-800 rounded-xl border border-amber-200 dark:border-amber-800 text-xs font-semibold text-gray-800 dark:text-gray-200 hover:bg-amber-50/50 transition"
              >
                ✓ Simular Bruno marcando item
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
