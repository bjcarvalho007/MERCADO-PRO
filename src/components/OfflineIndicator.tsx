import React, { useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { Wifi, WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const prevOnlineRef = useRef<boolean>(isOnline);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    if (!prevOnlineRef.current && isOnline) {
      setShowReconnected(true);
      timer = window.setTimeout(() => setShowReconnected(false), 3200);
    } else if (!isOnline) {
      setShowReconnected(false);
    }
    prevOnlineRef.current = isOnline;
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [isOnline]);

  if (!isOnline) {
    return (
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[210] max-w-[calc(100%-1.5rem)] flex items-center gap-2 rounded-full bg-amber-500/95 dark:bg-amber-600/95 backdrop-blur-xs text-white px-4 py-1.5 text-[11px] sm:text-xs font-bold shadow-lg shadow-amber-500/25 border border-amber-300/40">
        <WifiOff className="w-3.5 h-3.5 shrink-0 animate-pulse" />
        <span className="truncate">Sem internet — Tudo salvo no aparelho, sincroniza ao voltar</span>
      </div>
    );
  }

  if (showReconnected) {
    return (
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[210] max-w-[calc(100%-1.5rem)] flex items-center gap-2 rounded-full bg-[#16A36A] backdrop-blur-xs text-white px-4 py-1.5 text-[11px] sm:text-xs font-bold shadow-lg shadow-emerald-600/25 border border-emerald-300/40">
        <Wifi className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">Internet voltou — Sincronizando suas listas</span>
      </div>
    );
  }

  return null;
};
