import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Megaphone, Sparkles, AlertTriangle, Info, Check, X, BellRing } from 'lucide-react';
import { BroadcastMessage, BroadcastType } from '../types';
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '../services/notifications';

interface BroadcastNoticeBannerProps {
  message: BroadcastMessage | null;
  onDismiss: (id: string) => void;
}

const STYLE_BY_TYPE: Record<
  BroadcastType,
  {
    label: string;
    gradient: string;
    icon: React.ElementType;
  }
> = {
  info: {
    label: 'Aviso do MercadoPro',
    gradient: 'from-blue-600 to-sky-500',
    icon: Info,
  },
  feature: {
    label: 'Novidade no App',
    gradient: 'from-[#16A36A] to-emerald-500',
    icon: Sparkles,
  },
  warning: {
    label: 'Aviso Importante',
    gradient: 'from-amber-500 to-orange-500',
    icon: AlertTriangle,
  },
  urgent: {
    label: 'Comunicado Urgente',
    gradient: 'from-[#E05252] to-rose-600',
    icon: Megaphone,
  },
};

export const BroadcastNoticeBanner: React.FC<BroadcastNoticeBannerProps> = ({
  message,
  onDismiss,
}) => {
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {message && (() => {
        const style = STYLE_BY_TYPE[message.type] || STYLE_BY_TYPE.info;
        const Icon = style.icon;
        return (
          <motion.div
            key={message.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, pointerEvents: 'auto' }}
            exit={{ opacity: 0, pointerEvents: 'none', transition: { duration: 0.14 } }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
            onClick={() => onDismiss(message.id)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden"
            >
              <div className={`relative bg-gradient-to-r ${style.gradient} px-5 py-4 text-white`}>
                <button
                  type="button"
                  onClick={() => onDismiss(message.id)}
                  aria-label="Fechar aviso"
                  className="absolute top-3.5 right-3.5 p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-3 pr-8">
                  <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
                      {style.label}
                    </span>
                    <h3 className="font-black text-base sm:text-lg leading-tight mt-1">
                      {message.title}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed whitespace-pre-wrap">
                  {message.message}
                </p>

                {notifPerm === 'default' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const next = await requestNotificationPermission();
                      setNotifPerm(next);
                    }}
                    className="w-full py-2.5 px-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-[#16A36A]/35 text-[#16A36A] dark:text-[#21B77A] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#16A36A]/15 transition cursor-pointer"
                  >
                    <BellRing className="w-4 h-4" />
                    <span>Ativar alertas com som na tela bloqueada</span>
                  </button>
                )}

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <span className="text-[11px] font-semibold text-gray-400">
                    {new Date(message.createdAt).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDismiss(message.id)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-extrabold shadow-sm transition active:scale-95 cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Entendi</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        );
      })()}
    </AnimatePresence>,
    document.body
  );
};
