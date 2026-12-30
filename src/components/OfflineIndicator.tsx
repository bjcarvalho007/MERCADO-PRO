import React from 'react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-500/95 dark:bg-amber-600/95 backdrop-blur-xs text-white px-4 py-1.5 text-xs font-semibold shadow-lg shadow-amber-500/20 border border-amber-300/30 animate-in fade-in slide-in-from-top-2 duration-300">
      <WifiOff className="w-3.5 h-3.5 animate-pulse" />
      <span>Modo Offline — Tudo salvo aqui, sobe sozinho ao reconectar</span>
    </div>
  );
};
