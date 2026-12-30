import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import jsQR from 'jsqr';
import { soundService } from '../services/audio';
import { normalizeInviteCode } from '../services/cloudSync';
import {
  X,
  Camera,
  ImagePlus,
  Loader2,
  AlertCircle,
  QrCode,
  UserPlus,
} from 'lucide-react';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCodeDetected: (code: string) => Promise<void>;
}

function extractInviteCodeFromQr(rawText: string): string | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Match #invite=MP-1234 or ?invite=MP-1234
  const hashMatch = trimmed.match(/invite=([A-Za-z0-9-]+)/i);
  if (hashMatch && hashMatch[1]) {
    return normalizeInviteCode(hashMatch[1]);
  }

  // Match plain invite code like MP-1234
  const directMatch = trimmed.match(/^MP-[A-Z0-9-]+$/i);
  if (directMatch) {
    return normalizeInviteCode(trimmed);
  }

  const normalized = normalizeInviteCode(trimmed);
  return normalized.length >= 4 && normalized.length <= 16 ? normalized : null;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onCodeDetected,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<number>(0);
  const handlingRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraStatus, setCameraStatus] = useState<'starting' | 'active' | 'denied' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDetectedRaw = useCallback(
    async (raw: string) => {
      if (handlingRef.current) return;
      const code = extractInviteCodeFromQr(raw);
      if (!code) {
        setErrorMsg('QR Code inválido. Use o QR Code gerado dentro de uma lista compartilhada do MercadoPro.');
        return;
      }

      handlingRef.current = true;
      stopCamera();
      setErrorMsg(null);
      setIsJoining(true);
      soundService.playSuccessSound();
      try {
        await onCodeDetected(code);
        onClose();
      } catch (err: any) {
        setErrorMsg(err?.message || 'Não foi possível conectar a esta lista.');
        handlingRef.current = false;
      } finally {
        setIsJoining(false);
      }
    },
    [onCodeDetected, onClose, stopCamera]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      handlingRef.current = false;
      setErrorMsg(null);
      setManualCode('');
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    let cancelled = false;

    const startCamera = async () => {
      setCameraStatus('starting');
      setErrorMsg(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraStatus('error');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        await video.play();
        setCameraStatus('active');

        const scanLoop = (ts: number) => {
          if (cancelled || handlingRef.current) return;
          if (ts - lastScanRef.current >= 140) {
            lastScanRef.current = ts;
            const canvas = canvasRef.current;
            if (video.readyState === video.HAVE_ENOUGH_DATA && canvas) {
              const width = video.videoWidth;
              const height = video.videoHeight;
              if (width > 0 && height > 0) {
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(video, 0, 0, width, height);
                  const imageData = ctx.getImageData(0, 0, width, height);
                  const qr = jsQR(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: 'dontInvert',
                  });
                  if (qr && qr.data) {
                    void handleDetectedRaw(qr.data);
                    return;
                  }
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanLoop);
        };

        rafRef.current = requestAnimationFrame(scanLoop);
      } catch (err: any) {
        if (cancelled) return;
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraStatus('denied');
        } else {
          setCameraStatus('error');
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose, stopCamera, handleDetectedRaw]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = ev => {
      const src = ev.target?.result as string;
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current || document.createElement('canvas');
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (qr && qr.data) {
          void handleDetectedRaw(qr.data);
        } else {
          setErrorMsg('Não encontramos um QR Code nítido nessa imagem. Tente outra foto ou digite o código.');
        }
      };
      img.onerror = () => setErrorMsg('Não foi possível ler essa imagem.');
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeInviteCode(manualCode);
    if (cleaned.length < 4) {
      setErrorMsg('Digite o código completo (ex: MP-7892).');
      return;
    }
    await handleDetectedRaw(cleaned);
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                Conectar com uma Lista
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Aponte a câmera para o QR Code do seu parceiro(a)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
            aria-label="Fechar leitor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Camera Viewfinder */}
          <div className="relative aspect-square max-h-64 w-full mx-auto rounded-3xl overflow-hidden bg-gray-900 border-2 border-[#16A36A]/40 flex items-center justify-center">
            <video
              ref={videoRef}
              muted
              playsInline
              className={`w-full h-full object-cover ${cameraStatus === 'active' ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {cameraStatus === 'active' && !isJoining && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative w-44 h-44">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#16A36A] rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#16A36A] rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#16A36A] rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#16A36A] rounded-br-xl" />
                </div>
              </div>
            )}

            {(cameraStatus === 'starting' || isJoining) && (
              <div className="flex flex-col items-center gap-2 text-white px-4 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#16A36A]" />
                <span className="text-xs font-semibold">
                  {isJoining ? 'Conectando à lista...' : 'Abrindo câmera...'}
                </span>
              </div>
            )}

            {(cameraStatus === 'denied' || cameraStatus === 'error') && !isJoining && (
              <div className="flex flex-col items-center gap-2 text-gray-200 px-5 text-center">
                <Camera className="w-9 h-9 text-amber-400" />
                <p className="text-xs font-bold leading-snug">
                  {cameraStatus === 'denied'
                    ? 'Permissão da câmera não concedida.'
                    : 'Câmera indisponível neste aparelho ou navegador.'}
                </p>
                <p className="text-[11px] text-gray-400 leading-snug">
                  Use o botão abaixo para escolher a foto do QR Code ou digite o código manualmente.
                </p>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-[#E05252] text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Upload QR Image Button */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={isJoining}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-2xl border border-dashed border-[#16A36A]/50 bg-[#16A36A]/5 hover:bg-[#16A36A]/10 text-[#16A36A] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-98 cursor-pointer disabled:opacity-60"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Ler QR Code de uma Foto / Galeria</span>
            </button>
          </div>

          {/* Manual code fallback */}
          <form onSubmit={handleManualSubmit} className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300">
              Ou digite o código da lista:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={e => {
                  setManualCode(e.target.value.toUpperCase());
                  setErrorMsg(null);
                }}
                placeholder="Ex: MP-7892"
                maxLength={16}
                className="flex-1 min-w-0 px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-mono font-bold uppercase tracking-wider text-gray-900 dark:text-white placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
              />
              <button
                type="submit"
                disabled={isJoining}
                className="px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer disabled:opacity-60 shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Entrar</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
};
