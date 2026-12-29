import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Share, PlusSquare, X } from 'lucide-react';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      {isInstallable && (
        <button
          onClick={install}
          className={`flex items-center gap-2 font-medium text-white transition rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-95 shadow-sm shadow-[#16A36A]/30 ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
          }`}
          title="Instalar MercadoPro no seu celular ou computador"
        >
          <Download className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span>Instalar App</span>
        </button>
      )}

      {isIOS && (
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-2 font-medium transition rounded-xl border border-[#16A36A]/40 text-[#16A36A] dark:text-[#21B77A] hover:bg-[#16A36A]/10 active:scale-95 ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
          }`}
        >
          <Download className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          <span>Instalar no iPhone</span>
        </button>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm p-6 bg-white dark:bg-[#1D2521] rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#16A36A]/10 flex items-center justify-center text-[#16A36A]">
                  <Download className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white">Instalar no iOS</h3>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-sm text-gray-600 dark:text-gray-300">
              <div className="flex items-start gap-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#16A36A] text-white text-xs font-bold shrink-0">
                  1
                </span>
                <p>
                  No Safari, toque no botão <strong>Compartilhar</strong> <Share className="inline w-4 h-4 mx-1 text-[#16A36A]" /> na barra inferior.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#16A36A] text-white text-xs font-bold shrink-0">
                  2
                </span>
                <p>
                  Role para baixo e selecione <strong>Adicionar à Tela de Início</strong> <PlusSquare className="inline w-4 h-4 mx-1 text-[#16A36A]" />.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#16A36A] text-white text-xs font-bold shrink-0">
                  3
                </span>
                <p>
                  Toque em <strong>Adicionar</strong> no canto superior direito para abrir em tela cheia sem barras!
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 text-sm font-semibold text-white rounded-xl bg-[#16A36A] hover:bg-[#128958] transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
