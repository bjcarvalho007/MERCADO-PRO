import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { ActivityLogItem } from '../types';
import { UserAvatar } from './UserAvatar';
import {
  X,
  PlusCircle,
  ShoppingCart,
  UserPlus,
  Edit3,
  Trash2,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export interface SharedCelebrationEvent {
  id: string;
  userName: string;
  avatar: string;
  message: string;
  listId?: string;
  listName?: string;
  action?: ActivityLogItem['action'];
  timestamp: number;
}

interface SharedActivityCelebrationProps {
  event: SharedCelebrationEvent | null;
  onClose: () => void;
  onOpenList?: (listId: string) => void;
}

function getEventTheme(action?: ActivityLogItem['action']) {
  switch (action) {
    case 'add_item':
      return {
        label: 'Novo item na lista!',
        icon: PlusCircle,
        gradient: 'from-[#16A36A] via-[#21B77A] to-teal-500',
        ring: 'border-[#16A36A]',
        glow: 'shadow-[#16A36A]/40',
        badgeBg: 'bg-[#16A36A]',
        confettiColors: ['#16A36A', '#34D399', '#FBBF24', '#FFFFFF'],
        celebrate: true,
      };
    case 'join_list':
      return {
        label: 'Entrou na lista ao vivo!',
        icon: UserPlus,
        gradient: 'from-emerald-500 via-[#16A36A] to-cyan-500',
        ring: 'border-emerald-400',
        glow: 'shadow-emerald-500/40',
        badgeBg: 'bg-emerald-600',
        confettiColors: ['#10B981', '#06B6D4', '#FBBF24', '#FFFFFF'],
        celebrate: true,
      };
    case 'buy_item':
      return {
        label: 'Colocou no carrinho!',
        icon: ShoppingCart,
        gradient: 'from-blue-500 via-sky-500 to-emerald-500',
        ring: 'border-blue-400',
        glow: 'shadow-blue-500/35',
        badgeBg: 'bg-blue-600',
        confettiColors: ['#3B82F6', '#34D399', '#FFFFFF'],
        celebrate: true,
      };
    case 'remove_item':
      return {
        label: 'Item removido',
        icon: Trash2,
        gradient: 'from-rose-500 to-orange-500',
        ring: 'border-rose-400',
        glow: 'shadow-rose-500/30',
        badgeBg: 'bg-rose-500',
        confettiColors: [],
        celebrate: false,
      };
    default:
      return {
        label: 'Atualização ao vivo!',
        icon: Edit3,
        gradient: 'from-amber-500 via-emerald-500 to-[#16A36A]',
        ring: 'border-amber-400',
        glow: 'shadow-amber-500/30',
        badgeBg: 'bg-amber-500',
        confettiColors: [],
        celebrate: false,
      };
  }
}

const SPARKS = [
  { x: -110, y: -26, delay: 0.05, size: 8, color: '#FBBF24' },
  { x: -82, y: 34, delay: 0.12, size: 6, color: '#34D399' },
  { x: -55, y: -42, delay: 0.08, size: 7, color: '#10B981' },
  { x: 64, y: -38, delay: 0.06, size: 8, color: '#FBBF24' },
  { x: 108, y: -20, delay: 0.11, size: 7, color: '#34D399' },
  { x: 92, y: 32, delay: 0.14, size: 6, color: '#60A5FA' },
];

export const SharedActivityCelebration: React.FC<SharedActivityCelebrationProps> = ({
  event,
  onClose,
  onOpenList,
}) => {
  useEffect(() => {
    if (!event) return;
    const theme = getEventTheme(event.action);
    if (!theme.celebrate) return;

    try {
      confetti({
        particleCount: 45,
        spread: 70,
        startVelocity: 28,
        gravity: 0.9,
        ticks: 110,
        origin: { x: 0.5, y: 0.12 },
        colors: theme.confettiColors,
        disableForReducedMotion: true,
        zIndex: 180,
      });
    } catch {
      // Confetti canvas optional
    }
  }, [event?.id]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {event && (() => {
        const theme = getEventTheme(event.action);
        const Icon = theme.icon;

        return (
          <div
            key={event.id}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[170] w-[calc(100%-1.5rem)] max-w-md pointer-events-none"
          >
            {/* Bursting Sparks */}
            {theme.celebrate &&
              SPARKS.map((spark, idx) => (
                <motion.span
                  key={idx}
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0, x: 0, y: 20 }}
                  animate={{
                    opacity: [0, 1, 0],
                    scale: [0.3, 1.35, 0.2],
                    x: spark.x,
                    y: spark.y + 20,
                  }}
                  transition={{
                    duration: 0.85,
                    delay: spark.delay,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    width: spark.size,
                    height: spark.size,
                    backgroundColor: spark.color,
                  }}
                  className="absolute left-1/2 top-6 rounded-full shadow-sm pointer-events-none"
                />
              ))}

            {/* Main Animated Notification Banner */}
            <motion.div
              initial={{ opacity: 0, y: -56, scale: 0.72, rotate: -1.5 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                rotate: 0,
              }}
              exit={{ opacity: 0, y: -36, scale: 0.88 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className={`pointer-events-auto relative overflow-hidden rounded-3xl bg-white dark:bg-[#19231E] border-2 ${theme.ring} shadow-2xl ${theme.glow}`}
            >
              {/* Top Glowing Accent Strip */}
              <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient}`} />

              {/* Soft Shimmer Sweep */}
              <motion.div
                aria-hidden="true"
                initial={{ x: '-120%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 1.15, ease: 'easeInOut', delay: 0.1 }}
                className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 dark:via-emerald-300/15 to-transparent skew-x-[-20deg]"
              />

              <div className="relative p-4 flex items-start gap-3.5">
                {/* Partner Avatar with Expanding Pulse Rings */}
                <div className="relative shrink-0 mt-0.5">
                  <motion.span
                    aria-hidden="true"
                    initial={{ scale: 0.85, opacity: 0.85 }}
                    animate={{ scale: 1.85, opacity: 0 }}
                    transition={{ duration: 1.1, repeat: 2, ease: 'easeOut' }}
                    className={`absolute inset-0 rounded-full border-2 ${theme.ring}`}
                  />
                  <motion.div
                    animate={{ rotate: [0, -8, 8, -4, 0], scale: [1, 1.08, 1] }}
                    transition={{ duration: 0.65, ease: 'easeInOut' }}
                  >
                    <UserAvatar
                      avatar={event.avatar}
                      name={event.userName}
                      size="md"
                      animated={false}
                    />
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 18, delay: 0.12 }}
                    className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full ${theme.badgeBg} text-white flex items-center justify-center ring-2 ring-white dark:ring-[#19231E] shadow-md`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </motion.div>
                </div>

                {/* Message Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide text-white ${theme.badgeBg}`}>
                      <Sparkles className="w-2.5 h-2.5" />
                      {theme.label}
                    </span>
                    {event.listName && (
                      <span className="text-[10px] font-bold text-gray-400 dark:text-gray-400 truncate max-w-[140px]">
                        {event.listName}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-extrabold text-gray-900 dark:text-white leading-snug mt-1 break-words">
                    {event.userName}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-200 leading-snug break-words">
                    {event.message}
                  </p>

                  {event.listId && onOpenList && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenList(event.listId!);
                        onClose();
                      }}
                      className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#16A36A]/12 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-[11px] font-extrabold transition active:scale-95 cursor-pointer"
                    >
                      <span>Ver lista agora</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition shrink-0 cursor-pointer"
                  aria-label="Fechar alerta"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Auto-Dismiss Countdown Progress Bar */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 5.5, ease: 'linear' }}
                className={`h-1 origin-left bg-gradient-to-r ${theme.gradient}`}
              />
            </motion.div>
          </div>
        );
      })()}
    </AnimatePresence>,
    document.body
  );
};
