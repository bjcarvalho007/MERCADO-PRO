import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { soundService } from '../services/audio';
import { getTodayBR } from '../utils/dateFormat';

interface AppStartupIntroProps {
  userName?: string;
  activeListsCount?: number;
  favoritesCount?: number;
  onFinish: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function getFirstName(name?: string): string {
  const cleaned = (name || '').trim();
  if (!cleaned) return '';
  return cleaned.split(/\s+/)[0];
}

export const AppStartupIntro: React.FC<AppStartupIntroProps> = ({
  userName,
  activeListsCount = 0,
  favoritesCount = 0,
  onFinish,
}) => {
  const [phase, setPhase] = useState<'ready' | 'launching'>('ready');
  const phaseRef = useRef<'ready' | 'launching'>('ready');
  const finishTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const greeting = useMemo(() => getGreeting(), []);
  const firstName = useMemo(() => getFirstName(userName), [userName]);
  const todayBR = useMemo(() => getTodayBR(), []);

  const summaryLine = useMemo(() => {
    const parts: string[] = [];
    if (activeListsCount > 0) {
      parts.push(
        activeListsCount === 1 ? '1 lista aberta' : `${activeListsCount} listas abertas`
      );
    }
    if (favoritesCount > 0) {
      parts.push(
        favoritesCount === 1 ? '1 favorito' : `${favoritesCount} favoritos`
      );
    }
    return parts.join(' • ');
  }, [activeListsCount, favoritesCount]);

  const complete = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    onFinishRef.current();
  };

  const handleEnter = () => {
    if (phaseRef.current === 'launching') return;
    phaseRef.current = 'launching';
    setPhase('launching');
    try {
      soundService.playStartupIntroSound();
    } catch {
      // Ignore blocked audio context
    }
    finishTimerRef.current = window.setTimeout(() => {
      complete();
    }, 580);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, []);

  const isLaunching = phase === 'launching';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Abertura do MercadoPro"
      initial={{ opacity: 1 }}
      animate={isLaunching ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.28, delay: isLaunching ? 0.34 : 0, ease: [0.4, 0, 0.2, 1] }}
      className={`fixed inset-0 z-[220] bg-[#16A36A] text-white flex flex-col justify-between overflow-hidden select-none ${
        isLaunching ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Subtle crisp architectural diagonal tint (GPU-only, zero blur filters) */}
      <motion.div
        aria-hidden="true"
        initial={{ y: '100%' }}
        animate={isLaunching ? { y: '-12%' } : { y: '100%' }}
        transition={{ duration: 0.56, ease: [0.76, 0, 0.24, 1] }}
        className="absolute inset-0 bg-[#F7F9F8] dark:bg-[#121715] pointer-events-none will-change-transform"
      />

      {/* Expanding clean ring feedback on tap */}
      {isLaunching && (
        <motion.div
          aria-hidden="true"
          initial={{ scale: 0.4, opacity: 0.45 }}
          animate={{ scale: 3.4, opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border-4 border-white pointer-events-none will-change-transform"
        />
      )}

      {/* Top clean bar: Date in DD/MM/YYYY */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={isLaunching ? { opacity: 0, y: -20 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md mx-auto px-6 pt-8 sm:pt-10 flex items-center justify-between text-xs font-semibold text-white/85"
      >
        <span className="tracking-wide uppercase">MercadoPro</span>
        <span className="tabular-nums">{todayBR}</span>
      </motion.header>

      {/* Center Brand Mark + Wordmark */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.86, y: 12 }}
          animate={
            isLaunching
              ? { opacity: 0, scale: 1.18, y: -36 }
              : { opacity: 1, scale: 1, y: 0 }
          }
          transition={{
            duration: isLaunching ? 0.36 : 0.48,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-[1.75rem] bg-white text-[#16A36A] shadow-xl flex items-center justify-center mb-6 will-change-transform"
        >
          {/* Minimal crisp geometric shopping bag + check mark */}
          <svg
            viewBox="0 0 64 64"
            className="w-11 h-11 sm:w-13 sm:h-13"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M22 24V19a10 10 0 0 1 20 0v5"
              stroke="currentColor"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <rect
              x="12"
              y="22"
              width="40"
              height="31"
              rx="8"
              fill="currentColor"
            />
            <motion.path
              d="M23.5 37.5L29.5 43.5L41 31.5"
              stroke="#FFFFFF"
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={
                isLaunching
                  ? { pathLength: 1, opacity: 1, scale: 1.06 }
                  : { pathLength: 1, opacity: 1, scale: 1 }
              }
              transition={{ duration: 0.45, delay: isLaunching ? 0 : 0.14, ease: 'easeOut' }}
            />
          </svg>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={
            isLaunching
              ? { opacity: 0, y: -24 }
              : { opacity: 1, y: 0 }
          }
          transition={{
            duration: isLaunching ? 0.3 : 0.44,
            delay: isLaunching ? 0.02 : 0.08,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="space-y-2 will-change-transform"
        >
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-none">
            MERCADOPRO
          </h1>
          <p className="text-base sm:text-lg font-semibold text-white/95">
            {firstName ? `${greeting}, ${firstName}` : greeting}
          </p>
          {summaryLine && (
            <p className="text-xs sm:text-sm font-medium text-white/80 pt-0.5 tabular-nums">
              {summaryLine}
            </p>
          )}
        </motion.div>
      </main>

      {/* Bottom Action Area */}
      <motion.footer
        initial={{ opacity: 0, y: 16 }}
        animate={isLaunching ? { opacity: 0, y: 18 } : { opacity: 1, y: 0 }}
        transition={{
          duration: isLaunching ? 0.24 : 0.42,
          delay: isLaunching ? 0 : 0.14,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative z-10 w-full max-w-sm mx-auto px-6 pb-10 sm:pb-12 will-change-transform"
      >
        <button
          type="button"
          onClick={handleEnter}
          className="w-full h-14 rounded-2xl bg-white text-[#128958] hover:bg-emerald-50 active:scale-[0.97] font-extrabold text-base shadow-lg flex items-center justify-center gap-2.5 transition-transform duration-150 cursor-pointer focus:outline-hidden focus-visible:ring-4 focus-visible:ring-white/40"
        >
          {isLaunching ? (
            <>
              <Check className="w-5 h-5 stroke-[3]" />
              <span>Abrindo...</span>
            </>
          ) : (
            <>
              <span>Entrar</span>
              <ArrowRight className="w-5 h-5 stroke-[2.6]" />
            </>
          )}
        </button>

        <p className="text-[11px] font-medium text-white/75 text-center mt-3.5">
          Suas listas prontas mesmo sem internet
        </p>
      </motion.footer>
    </motion.div>
  );
};
