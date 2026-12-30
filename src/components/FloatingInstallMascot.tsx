import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { soundService } from '../services/audio';
import { X, Download, Share, PlusSquare, Smartphone } from 'lucide-react';

const DISMISS_SESSION_KEY = 'mercadopro_mascot_install_dismissed';

export const FloatingInstallMascot: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showGuide, setShowGuide] = useState(false);
  const [isBubbleVisible, setIsBubbleVisible] = useState(true);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [showGuide]);

  // Periodically pulse the small speech bubble gently so it's friendly, never annoying
  useEffect(() => {
    if (isInstalled || isDismissed) return;
    const timer = window.setTimeout(() => setIsBubbleVisible(true), 2200);
    return () => window.clearTimeout(timer);
  }, [isInstalled, isDismissed]);

  if (isInstalled || isDismissed) {
    return null;
  }

  const handleMascotClick = async () => {
    soundService.playAddSound();
    if (isInstallable) {
      setIsInstalling(true);
      try {
        const accepted = await install();
        if (accepted) {
          soundService.playSuccessSound();
        }
      } finally {
        setIsInstalling(false);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <>
      {/* Unobtrusive Floating Mascot in Corner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5, y: 40 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.5, y: 40 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24, delay: 0.6 }}
        className="fixed bottom-24 md:bottom-5 right-3 sm:right-5 z-[85] flex flex-col items-end pointer-events-none select-none"
      >
        {/* Tiny Speech Bubble */}
        <AnimatePresence>
          {isBubbleVisible && (
            <motion.button
              type="button"
              onClick={handleMascotClick}
              initial={{ opacity: 0, y: 8, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.85 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-auto relative mb-1.5 mr-1 px-2.5 py-1.5 rounded-2xl bg-white dark:bg-[#1D2521] border border-[#16A36A]/40 shadow-lg shadow-[#16A36A]/15 flex items-center gap-1.5 text-[11px] font-extrabold text-gray-800 dark:text-white hover:border-[#16A36A] active:scale-95 transition cursor-pointer"
            >
              <Download className="w-3 h-3 text-[#16A36A] shrink-0" />
              <span className="whitespace-nowrap">
                {isInstalling ? 'Instalando...' : 'Instalar app!'}
              </span>
              <span
                aria-hidden="true"
                className="absolute -bottom-1 right-4 w-2 h-2 bg-white dark:bg-[#1D2521] border-r border-b border-[#16A36A]/40 rotate-45"
              />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Floating Mascot Character Button + Tiny Close */}
        <div className="relative pointer-events-auto">
          <button
            type="button"
            onClick={handleDismiss}
            className="absolute -top-1.5 -left-1.5 z-10 w-5 h-5 rounded-full bg-gray-800/80 hover:bg-gray-900 text-white flex items-center justify-center shadow-sm transition cursor-pointer"
            title="Ocultar por agora"
            aria-label="Ocultar mascote de instalação"
          >
            <X className="w-3 h-3" />
          </button>

          <motion.button
            type="button"
            onClick={handleMascotClick}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            animate={{ y: [0, -5, 0] }}
            transition={{
              y: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#21B77A] to-[#16A36A] shadow-xl shadow-[#16A36A]/35 ring-2 ring-white dark:ring-[#121715] flex items-center justify-center cursor-pointer focus:outline-hidden"
            title="Toque para instalar o MercadoPro no seu aparelho"
            aria-label="Instalar MercadoPro"
          >
            {/* Friendly Mini Shopping-Buddy Mascot SVG */}
            <svg viewBox="0 0 64 64" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
              {/* Handle antenna / leaf */}
              <path
                d="M32 14 C32 8, 39 7, 41 11 C38 14, 34 14, 32 14 Z"
                fill="#FDE047"
              />
              <path
                d="M32 15 L32 10"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />

              {/* Cute waving arm */}
              <motion.path
                d="M50 36 Q57 31 55 24"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
                animate={{ rotate: [0, 14, -6, 12, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '50px 36px' }}
              />
              {/* Left resting arm */}
              <path
                d="M14 36 Q9 40 12 45"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
              />

              {/* Body (rounded shopping bag/cart buddy) */}
              <rect
                x="15"
                y="19"
                width="34"
                height="29"
                rx="11"
                fill="#FFFFFF"
              />

              {/* Rosy cheeks */}
              <circle cx="22.5" cy="36.5" r="2.7" fill="#FCA5A5" opacity="0.7" />
              <circle cx="41.5" cy="36.5" r="2.7" fill="#FCA5A5" opacity="0.7" />

              {/* Blinking happy eyes */}
              <motion.g
                animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
                transition={{ duration: 3.6, repeat: Infinity, times: [0, 0.45, 0.5, 0.55, 1] }}
                style={{ transformOrigin: '32px 32px' }}
              >
                <circle cx="25.5" cy="32" r="2.8" fill="#111827" />
                <circle cx="26.4" cy="31" r="0.9" fill="#FFFFFF" />
                <circle cx="38.5" cy="32" r="2.8" fill="#111827" />
                <circle cx="39.4" cy="31" r="0.9" fill="#FFFFFF" />
              </motion.g>

              {/* Big smile */}
              <path
                d="M27.5 38.5 Q32 43 36.5 38.5"
                stroke="#16A36A"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />

              {/* Cute cart wheels as feet */}
              <circle cx="24" cy="51.5" r="4" fill="#111827" />
              <circle cx="24" cy="51.5" r="1.5" fill="#FDE047" />
              <circle cx="40" cy="51.5" r="4" fill="#111827" />
              <circle cx="40" cy="51.5" r="1.5" fill="#FDE047" />
            </svg>
          </motion.button>
        </div>
      </motion.div>

      {/* Compact Installation Guide Modal (iOS Safari or browsers without native prompt) */}
      {typeof document !== 'undefined' &&
        showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm bg-white dark:bg-[#1D2521] rounded-3xl p-5 shadow-2xl border border-gray-100 dark:border-gray-800 space-y-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white leading-tight">
                      {isIOS ? 'Instalar no iPhone / iPad' : 'Instalar MercadoPro'}
                    </h3>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      Tela cheia, rápido e funciona offline
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isIOS ? (
                <div className="space-y-3 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <p>
                      Toque em <strong>Compartilhar</strong>{' '}
                      <Share className="inline w-4 h-4 mx-0.5 text-[#16A36A]" /> na barra do Safari.
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <p>
                      Escolha <strong>Adicionar à Tela de Início</strong>{' '}
                      <PlusSquare className="inline w-4 h-4 mx-0.5 text-[#16A36A]" />.
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <p>
                      Confirme em <strong>Adicionar</strong> e pronto!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <p>
                      Abra o menu do navegador (<strong>⋮</strong> no celular ou ícone{' '}
                      <Download className="inline w-3.5 h-3.5 text-[#16A36A]" /> na barra de endereço no computador).
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#16A36A] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <p>
                      Toque em <strong>Instalar aplicativo</strong> ou{' '}
                      <strong>Adicionar à tela inicial</strong>.
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-bold transition active:scale-95 cursor-pointer"
              >
                Entendi!
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
