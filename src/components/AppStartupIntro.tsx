import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingBag,
  Sparkles,
  ArrowRight,
  Sun,
  Moon,
  CloudSun,
} from 'lucide-react';
import { soundService } from '../services/audio';
import confetti from 'canvas-confetti';

interface AppStartupIntroProps {
  userName?: string;
  activeListsCount?: number;
  favoritesCount?: number;
  onFinish: () => void;
}

const FLOATING_ITEMS: Array<{
  emoji: string;
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  centerX?: boolean;
  duration: number;
  delay: number;
  rotate: number;
}> = [
  { emoji: '🥑', top: '3.5%', left: '6%', duration: 4.2, delay: 0, rotate: 10 },
  { emoji: '🥦', top: '2.5%', left: '50%', centerX: true, duration: 4.9, delay: 0.3, rotate: -10 },
  { emoji: '🥖', top: '3.5%', right: '6%', duration: 5.0, delay: 0.4, rotate: -12 },
  { emoji: '🧀', top: '30%', left: '2%', duration: 4.8, delay: 1.1, rotate: 14 },
  { emoji: '🛒', top: '36%', right: '2%', duration: 4.4, delay: 0.6, rotate: -8 },
  { emoji: '☕', bottom: '3.5%', left: '6%', duration: 4.6, delay: 0.8, rotate: 8 },
  { emoji: '🍓', bottom: '2.5%', left: '50%', centerX: true, duration: 5.2, delay: 0.9, rotate: 12 },
  { emoji: '🍎', bottom: '3.5%', right: '6%', duration: 5.4, delay: 0.2, rotate: -10 },
];

export const AppStartupIntro: React.FC<AppStartupIntroProps> = ({
  userName,
  activeListsCount: _activeListsCount = 0,
  favoritesCount: _favoritesCount = 0,
  onFinish,
}) => {
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Iniciando MercadoPro...');
  const [isExiting, setIsExiting] = useState(false);

  // Time-based greeting calculation
  const now = new Date();
  const hour = now.getHours();

  let greeting = 'Boa noite';
  let greetingEmoji = '🌙';
  let greetingSub = 'Planeje suas compras com tranquilidade!';
  let TimeIcon = Moon;
  let bgGradient = 'from-[#07110C] via-[#0E1E16] to-[#08120D]';
  let glowColor = 'bg-emerald-500/25';
  let accentGlow = 'bg-teal-400/20';

  if (hour >= 5 && hour < 12) {
    greeting = 'Bom dia';
    greetingEmoji = '☀️';
    greetingSub = 'Que seu dia seja produtivo e econômico!';
    TimeIcon = Sun;
    bgGradient = 'from-[#0A2015] via-[#133222] to-[#091810]';
    glowColor = 'bg-amber-400/25';
    accentGlow = 'bg-emerald-400/25';
  } else if (hour >= 12 && hour < 18) {
    greeting = 'Boa tarde';
    greetingEmoji = '🌤️';
    greetingSub = 'Hora perfeita para abastecer a despensa!';
    TimeIcon = CloudSun;
    bgGradient = 'from-[#0B2317] via-[#153927] to-[#0A1B12]';
    glowColor = 'bg-emerald-400/30';
    accentGlow = 'bg-amber-300/20';
  }

  // Format today's date in full Brazilian Portuguese
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  const capitalizedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

  // Play lush welcome chime once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        soundService.playStartupIntroSound();
      } catch {
        // Audio interaction policy fallback
      }
    }, 350);

    return () => clearTimeout(timer);
  }, []);

  // Smooth progress animation
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }

        const next = prev + 2.5;

        if (next >= 25 && next < 60) {
          setStatusMessage('Carregando listas inteligentes e favoritos...');
        } else if (next >= 60 && next < 90) {
          setStatusMessage('Verificando orçamentos e limites de gastos...');
        } else if (next >= 90) {
          setStatusMessage('Tudo pronto para você economizar!');
        }

        return next;
      });
    }, 60);

    return () => clearInterval(interval);
  }, []);

  const handleEnterApp = () => {
    if (isExiting) return;
    setIsExiting(true);
    soundService.playSuccessSound();
    confetti({
      particleCount: 65,
      spread: 70,
      origin: { y: 0.78 },
      colors: ['#16A36A', '#21B77A', '#F59E0B', '#34D399'],
    });

    setTimeout(() => {
      onFinish();
    }, 420);
  };

  const displayName = userName && userName.trim() ? userName.split(' ')[0] : '';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={isExiting ? { opacity: 0, scale: 1.04 } : { opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-gradient-to-b ${bgGradient} text-white overflow-hidden select-none ${
        isExiting ? 'pointer-events-none' : ''
      }`}
    >
      {/* Animated Layered Aurora Orbs */}
      <motion.div
        animate={{
          x: [0, 45, -25, 0],
          y: [0, -35, 25, 0],
          scale: [1, 1.2, 0.92, 1],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute top-1/5 -left-24 w-96 h-96 ${glowColor} rounded-full blur-3xl pointer-events-none`}
      />
      <motion.div
        animate={{
          x: [0, -40, 30, 0],
          y: [0, 30, -25, 0],
          scale: [1, 1.18, 0.95, 1],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-1/5 -right-24 w-96 h-96 bg-[#16A36A]/25 rounded-full blur-3xl pointer-events-none"
      />
      <motion.div
        animate={{
          scale: [0.9, 1.25, 0.9],
          opacity: [0.15, 0.35, 0.15],
        }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] h-[28rem] ${accentGlow} rounded-full blur-3xl pointer-events-none`}
      />

      {/* Twinkling Sparkle Particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[
          { top: '18%', left: '24%', delay: 0 },
          { top: '32%', right: '22%', delay: 0.7 },
          { bottom: '28%', left: '26%', delay: 1.4 },
          { bottom: '18%', right: '25%', delay: 0.4 },
          { top: '65%', left: '16%', delay: 1.1 },
        ].map((dot, idx) => (
          <motion.div
            key={idx}
            style={{
              top: dot.top,
              left: dot.left,
              right: dot.right,
              bottom: dot.bottom,
            }}
            animate={{
              opacity: [0.1, 0.75, 0.1],
              scale: [0.6, 1.25, 0.6],
              rotate: [0, 90, 180],
            }}
            transition={{
              duration: 3.4,
              delay: dot.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute text-emerald-300/60"
          >
            <Sparkles className="w-4 h-4" />
          </motion.div>
        ))}
      </div>

      {/* Floating Animated Grocery Particles (Front Layer z-20 so all items stay visible) */}
      <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
        {FLOATING_ITEMS.map((item, index) => (
          <motion.span
            key={index}
            style={{
              top: item.top,
              left: item.left,
              right: item.right,
              bottom: item.bottom,
            }}
            initial={{ opacity: 0, scale: 0.5, x: item.centerX ? '-50%' : 0 }}
            animate={{
              opacity: [0.9, 1, 0.9],
              scale: [0.96, 1.1, 0.96],
              x: item.centerX ? '-50%' : 0,
              y: [0, -12, 0],
              rotate: [-item.rotate, item.rotate, -item.rotate],
            }}
            transition={{
              duration: item.duration,
              delay: item.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute text-2xl sm:text-3xl drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
          >
            {item.emoji}
          </motion.span>
        ))}
      </div>

      {/* Main Glassmorphic Intro Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 28 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md bg-white/10 dark:bg-black/35 backdrop-blur-2xl border border-white/20 rounded-3xl sm:rounded-4xl p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center overflow-hidden"
      >
        {/* Subtle Animated Glass Shimmer Sweep */}
        <motion.div
          animate={{ x: ['-120%', '220%'] }}
          transition={{ duration: 4.5, repeat: Infinity, repeatDelay: 2.5, ease: 'easeInOut' }}
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-[-20deg] pointer-events-none"
        />

        {/* Top Header Badge: Date and Time Icon */}
        <motion.div
          initial={{ opacity: 0, y: -16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.5, type: 'spring', stiffness: 220, damping: 18 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/20 text-xs font-semibold backdrop-blur-md mb-6 shadow-xs"
        >
          <motion.div
            animate={{ rotate: hour >= 5 && hour < 12 ? [0, 360] : [0, 10, -10, 0] }}
            transition={{
              duration: hour >= 5 && hour < 12 ? 14 : 4,
              repeat: Infinity,
              ease: 'linear',
            }}
          >
            <TimeIcon className="w-4 h-4 text-amber-300" />
          </motion.div>
          <span className="text-gray-100">{capitalizedDate}</span>
        </motion.div>

        {/* Brand Icon Emblem with Orbiting Pulse Rings & Floating Bag */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.22, type: 'spring', stiffness: 240, damping: 16 }}
          className="relative mb-6 flex items-center justify-center"
        >
          {/* Expanding Energy Rings */}
          <motion.div
            animate={{ scale: [1, 1.45, 1.7], opacity: [0.45, 0.15, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-3xl border-2 border-[#21B77A]/60 pointer-events-none"
          />
          <motion.div
            animate={{ scale: [1, 1.35, 1.6], opacity: [0.35, 0.1, 0] }}
            transition={{ duration: 2.6, delay: 1.3, repeat: Infinity, ease: 'easeOut' }}
            className="absolute inset-0 rounded-3xl border border-emerald-300/50 pointer-events-none"
          />

          {/* Breathing Aurora Glow */}
          <motion.div
            animate={{ scale: [0.95, 1.15, 0.95], opacity: [0.35, 0.65, 0.35] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] blur-xl pointer-events-none"
          />

          {/* Emblem Box */}
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-[#16A36A] via-[#21B77A] to-[#34D399] p-0.5 shadow-2xl flex items-center justify-center"
          >
            <div className="w-full h-full rounded-[22px] bg-gradient-to-tr from-[#101914] to-[#1D3024] flex items-center justify-center text-[#21B77A] relative overflow-hidden">
              <motion.div
                animate={{ rotate: [-4, 4, -4], scale: [1, 1.06, 1] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ShoppingBag className="w-12 h-12 stroke-[2.2]" />
              </motion.div>
            </div>
          </motion.div>

          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: [1, 1.08, 1] }}
            transition={{
              scale: { delay: 0.45, duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="absolute -bottom-1 -right-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#16A36A] to-[#21B77A] text-white text-[9px] font-black tracking-wider uppercase shadow-lg border border-white/25"
          >
            PRO
          </motion.span>
        </motion.div>

        {/* Personalized Time-of-Day Greeting */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.5, ease: 'easeOut' }}
          className="space-y-1.5 mb-5"
        >
          <div className="flex items-center justify-center gap-2">
            <motion.span
              animate={{
                rotate: [0, 14, -10, 14, 0],
                scale: [1, 1.15, 1],
              }}
              transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 1.5 }}
              className="text-2xl sm:text-3xl inline-block origin-bottom"
            >
              {greetingEmoji}
            </motion.span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {greeting}{displayName ? `, ${displayName}` : ''}!
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-gray-200/90 font-medium">
            {greetingSub}
          </p>
        </motion.div>

        {/* App Title & Tagline */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.44, duration: 0.5, ease: 'easeOut' }}
          className="mb-6"
        >
          <h1 className="text-xl sm:text-2xl font-black tracking-wider leading-none">
            MERCADO<span className="text-[#21B77A]">PRO</span>
          </h1>
          <p className="text-[11px] text-gray-300/80 font-medium mt-1.5 uppercase tracking-widest">
            Sua lista inteligente sob controle
          </p>
        </motion.div>

        {/* Loading Progress Bar & Animated Status */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.54, duration: 0.45 }}
          className="w-full space-y-2 mb-6"
        >
          <div className="flex items-center justify-between text-[11px] text-gray-200 font-medium px-1 h-4">
            <AnimatePresence mode="wait">
              <motion.span
                key={statusMessage}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className="truncate pr-2"
              >
                {statusMessage}
              </motion.span>
            </AnimatePresence>
            <span className="font-mono font-bold text-[#21B77A] shrink-0">
              {Math.round(progress)}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden p-0.5 border border-white/15 relative">
            <motion.div
              className="h-full bg-gradient-to-r from-[#16A36A] via-[#21B77A] to-[#34D399] rounded-full relative overflow-hidden shadow-sm"
              style={{ width: `${Math.min(progress, 100)}%` }}
              transition={{ ease: 'easeOut', duration: 0.12 }}
            >
              <motion.div
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent"
              />
            </motion.div>
          </div>
        </motion.div>

        {/* Main CTA Button: Enter App Now */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.64, duration: 0.45 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleEnterApp}
          className="relative overflow-hidden w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#16A36A] via-[#21B77A] to-[#16A36A] text-white font-black text-sm sm:text-base shadow-xl shadow-[#16A36A]/45 transition flex items-center justify-center gap-2 group cursor-pointer"
        >
          {/* Animated button sheen */}
          <motion.div
            animate={{ x: ['-120%', '220%'] }}
            transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 1.4, ease: 'easeInOut' }}
            className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg] pointer-events-none"
          />
          <span className="relative z-10">Entrar no MercadoPro</span>
          <motion.div
            animate={{ x: [0, 4, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10"
          >
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </motion.div>
        </motion.button>

        {/* Quick Skip Footer */}
        <motion.button
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.78, duration: 0.4 }}
          onClick={handleEnterApp}
          className="mt-3 text-xs text-gray-300/80 hover:text-white transition font-medium cursor-pointer"
        >
          Toque para pular intro
        </motion.button>
      </motion.div>
    </motion.div>
  );
};
