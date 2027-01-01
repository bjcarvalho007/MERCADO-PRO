import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingCart,
  User,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Loader2,
  Sparkles,
  Cloud,
  ArrowRight,
  X,
  AlertTriangle,
  Mail,
  ArrowLeft,
  KeyRound,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import {
  checkUsernameAvailability,
  isValidRealEmail,
  loginWithUsername,
  normalizeUsername,
  registerWithUsername,
  sendRealPasswordResetEmail,
  validateUsername,
} from '../services/auth';
import { UserProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

interface AuthGateModalProps {
  isOpen: boolean;
  initialMode?: 'register' | 'login';
  localPreferences?: Partial<UserProfile>;
  canDismiss?: boolean;
  onDismiss?: () => void;
  onAuthenticated: (firebaseUser: FirebaseUser, profile: UserProfile, isNewAccount: boolean) => void;
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({
  isOpen,
  initialMode = 'login',
  localPreferences,
  canDismiss = true,
  onDismiss,
  onAuthenticated,
}) => {
  const isOnline = useOnlineStatus();
  const [mode, setMode] = useState<'register' | 'login' | 'forgot'>(initialMode);
  const [usernameInput, setUsernameInput] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const [availability, setAvailability] = useState<{
    status: 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error';
    message?: string;
    normalized?: string;
  }>({ status: 'idle' });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetAllFields = () => {
    setUsernameInput('');
    setSignupEmail('');
    setDisplayName('');
    setPassword('');
    setShowPassword(false);
    setRecoveryEmail('');
    setResetSent(false);
    setAvailability({ status: 'idle' });
    setErrorMessage(null);
  };

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      resetAllFields();
    } else {
      resetAllFields();
    }
  }, [isOpen, initialMode]);

  // Lock background scroll while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Debounced live unique username check (only on Criar Conta tab)
  useEffect(() => {
    if (!isOpen || mode !== 'register') {
      setAvailability({ status: 'idle' });
      return;
    }

    const trimmed = usernameInput.trim();
    if (!trimmed) {
      setAvailability({ status: 'idle' });
      return;
    }

    const validation = validateUsername(trimmed);
    if (!validation.valid) {
      setAvailability({
        status: 'invalid',
        normalized: validation.normalized,
        message: validation.message,
      });
      return;
    }

    let cancelled = false;
    setAvailability({ status: 'checking', normalized: validation.normalized });

    const timer = window.setTimeout(async () => {
      const result = await checkUsernameAvailability(trimmed);
      if (cancelled) return;
      setAvailability({
        status: result.status,
        normalized: result.normalized,
        message: result.message,
      });
    }, 420);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [usernameInput, mode, isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const normalizedPreview = normalizeUsername(usernameInput);
  const isLoginIdentifierValid =
    mode === 'login' &&
    usernameInput.trim().length >= 3 &&
    (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(usernameInput.trim()) ||
      validateUsername(usernameInput.trim().replace(/^@/, '')).valid);
  const canSubmit =
    !isSubmitting &&
    password.length >= 6 &&
    (mode === 'login'
      ? isLoginIdentifierValid
      : validateUsername(usernameInput).valid &&
        isValidRealEmail(signupEmail) &&
        availability.status !== 'taken');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (mode === 'register') {
      const validation = validateUsername(usernameInput);
      if (!validation.valid) {
        setErrorMessage(validation.message || 'Escolha um nome de usuário válido.');
        return;
      }
      if (!isValidRealEmail(signupEmail)) {
        setErrorMessage('Digite um e-mail real válido (ex: voce@gmail.com) para proteger e recuperar sua conta.');
        return;
      }
    } else if (!usernameInput.trim()) {
      setErrorMessage('Digite seu e-mail ou @usuário.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        const { firebaseUser, profile } = await registerWithUsername(
          usernameInput,
          displayName,
          password,
          localPreferences,
          signupEmail
        );
        setPassword('');
        onAuthenticated(firebaseUser, profile, true);
      } else {
        const { firebaseUser, profile } = await loginWithUsername(usernameInput, password);
        setPassword('');
        onAuthenticated(firebaseUser, profile, false);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível entrar agora. Tente novamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setResetSent(false);
    setIsSubmitting(true);
    try {
      await sendRealPasswordResetEmail(recoveryEmail);
      setResetSent(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Não foi possível enviar o link agora.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[150] w-screen h-dvh flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden my-auto"
      >
        {/* Top Brand Header */}
        <div className="relative bg-gradient-to-br from-[#16A36A] via-[#12935E] to-[#0E774D] px-6 pt-6 pb-5 text-white">
          {canDismiss && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar"
              className="absolute top-4 right-4 p-2 rounded-xl bg-white/15 hover:bg-white/25 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shadow-sm shrink-0">
              <ShoppingCart className="w-6 h-6 text-white stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-xl tracking-tight">MERCADOPRO</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">
                  <Cloud className="w-3 h-3" />
                  Nuvem
                </span>
              </div>
              <p className="text-xs text-emerald-50 mt-0.5 leading-snug">
                As 10 primeiras contas são totalmente grátis! Entre ou crie a sua agora.
              </p>
            </div>
          </div>
        </div>

        {/* Offline notice when signing in or creating an account without internet */}
        {!isOnline && (
          <div className="mx-6 mt-4 flex items-start gap-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-3.5 py-2.5 text-amber-800 dark:text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <p className="text-[11px] sm:text-xs font-semibold leading-snug">
              Sem internet agora. Conecte-se apenas para entrar ou criar sua conta pela primeira vez — depois o app funciona totalmente offline!
            </p>
          </div>
        )}

        {/* Tabs (hidden during Forgot Password view) */}
        {mode !== 'forgot' && (
          <div className="px-6 pt-5">
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-gray-100 dark:bg-gray-800/80 gap-1">
              {[
                { id: 'login' as const, label: 'Entrar' },
                { id: 'register' as const, label: 'Criar Conta' },
              ].map(tab => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      resetAllFields();
                    }}
                    className={`relative py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#1D2521] text-[#16A36A] shadow-xs'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Forgot Password Recovery View */}
        {mode === 'forgot' ? (
          <form onSubmit={handlePasswordReset} className="p-6 space-y-4">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                setResetSent(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-[#16A36A] transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao login</span>
            </button>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-gray-900 dark:text-white leading-tight">
                  Recuperar senha
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                  Se sua conta usa um e-mail real de login, enviaremos o link oficial para criar uma nova senha.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200">
                Seu e-mail de login
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  autoComplete="email"
                  value={recoveryEmail}
                  onChange={e => {
                    setRecoveryEmail(e.target.value);
                    setErrorMessage(null);
                    setResetSent(false);
                  }}
                  placeholder="seuemail@exemplo.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20"
                />
              </div>
            </div>

            {resetSent && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-[#16A36A]/35 text-[#16A36A] dark:text-[#21B77A] text-xs font-semibold flex items-start gap-2 leading-snug">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Se existir uma conta vinculada a esse e-mail, enviamos o link de redefinição. Confira sua caixa de entrada e spam!
                </span>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[#E05252] dark:text-red-400 text-xs font-semibold flex items-start gap-2 leading-snug">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !recoveryEmail.trim()}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-98 disabled:opacity-45 disabled:pointer-events-none text-white text-sm font-extrabold shadow-lg shadow-[#16A36A]/25 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enviando link...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>Enviar link de redefinição</span>
                </>
              )}
            </button>

            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 space-y-2">
              <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 leading-snug">
                Usa apenas <strong>@usuário sem e-mail de login</strong>? Por segurança, não é possível redefinir sem confirmar a identidade. Você pode criar uma nova conta — suas listas já abertas continuam salvas neste aparelho.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                  setResetSent(false);
                }}
                className="text-[11px] font-extrabold text-[#16A36A] hover:underline cursor-pointer"
              >
                Criar novo @usuário agora →
              </button>
            </div>
          </form>
        ) : (
        /* Form */
        <form onSubmit={handleSubmit} autoComplete="off" className="p-6 pt-4 space-y-4">
          {/* Unique Username (Register) OR Email/Username (Login) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-200">
              {mode === 'login' ? 'Seu e-mail ou @usuário' : 'Nome de usuário único'}{' '}
              <span className="text-[#16A36A]">*</span>
            </label>
            <div className="relative">
              {mode === 'register' ? (
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-[#16A36A] select-none">
                  @
                </span>
              ) : (
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              )}
              <input
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={usernameInput}
                onChange={e => {
                  setUsernameInput(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder={mode === 'login' ? 'voce@gmail.com ou @usuario' : 'ex: carlos_silva'}
                maxLength={mode === 'login' ? 120 : 24}
                className={`w-full ${mode === 'register' ? 'pl-8' : 'pl-10'} pr-10 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20`}
              />
              {mode === 'register' && availability.status === 'checking' && (
                <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />
              )}
              {mode === 'register' && availability.status === 'available' && (
                <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#16A36A]" />
              )}
              {mode === 'register' &&
                (availability.status === 'taken' || availability.status === 'invalid') && (
                  <XCircle className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#E05252]" />
                )}
            </div>

            {mode === 'register' && (
              <div className="min-h-[1.25rem]">
                {availability.status === 'checking' && (
                  <p className="text-[11px] text-gray-400 font-medium">
                    Verificando se @{availability.normalized} está livre...
                  </p>
                )}
                {availability.status === 'available' && (
                  <p className="text-[11px] text-[#16A36A] font-bold flex items-center gap-1">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>{availability.message}</span>
                  </p>
                )}
                {(availability.status === 'taken' || availability.status === 'invalid') && (
                  <p className="text-[11px] text-[#E05252] font-bold leading-snug">
                    {availability.message}
                  </p>
                )}
                {availability.status === 'error' && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold leading-snug">
                    {availability.message}
                  </p>
                )}
                {availability.status === 'idle' && normalizedPreview && (
                  <p className="text-[11px] text-gray-400">
                    Seu identificador será <strong>@{normalizedPreview}</strong>
                  </p>
                )}
                {availability.status === 'idle' && !normalizedPreview && (
                  <p className="text-[11px] text-gray-400">
                    Não aceitamos nomes repetidos — escolha um nome exclusivo para você.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Real E-mail (Register only — used for login & password reset) */}
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden"
              >
                <div className="space-y-1.5 pt-0.5">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-200">
                    Seu e-mail real <span className="text-[#16A36A]">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={signupEmail}
                      onChange={e => {
                        setSignupEmail(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="voce@gmail.com"
                      maxLength={120}
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20"
                    />
                  </div>
                  <p className="text-[11px] text-gray-400 leading-snug">
                    É para este e-mail que vai o link caso você esqueça a senha.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Display Name (register only) */}
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden"
              >
                <div className="space-y-1.5 pt-0.5">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-200">
                    Como quer ser chamado? <span className="text-gray-400 font-normal">(opcional)</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      autoComplete="off"
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      placeholder="Ex: Carlos Silva"
                      maxLength={40}
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Simple Password / PIN */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-200">
              Senha rápida (mín. 6 caracteres) <span className="text-[#16A36A]">*</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={e => {
                  setPassword(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="Digite sua senha ou PIN (6+ dígitos)"
                className="w-full pl-10 pr-11 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A] focus:ring-2 focus:ring-[#16A36A]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-gray-400 leading-snug">
                Protege suas listas em outros aparelhos.
              </p>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setErrorMessage(null);
                    setResetSent(false);
                  }}
                  className="text-[11px] font-bold text-[#16A36A] hover:underline shrink-0 cursor-pointer"
                >
                  Esqueci minha senha?
                </button>
              )}
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-[#E05252] dark:text-red-400 text-xs font-semibold flex items-start gap-2 leading-snug">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-98 disabled:opacity-45 disabled:pointer-events-none text-white text-sm font-extrabold shadow-lg shadow-[#16A36A]/25 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === 'register' ? 'Criando sua conta...' : 'Entrando...'}</span>
              </>
            ) : (
              <>
                <span>{mode === 'register' ? 'Criar Conta e Salvar na Nuvem' : 'Entrar no MercadoPro'}</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </>
            )}
          </button>

          {canDismiss && onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="w-full py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition cursor-pointer"
            >
              Continuar no modo local por enquanto
            </button>
          )}
        </form>
        )}
      </motion.div>
    </div>,
    document.body
  );
};
