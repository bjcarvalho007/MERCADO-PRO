import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ChevronDown,
  KeyRound,
  Mail,
  Trash2,
  AlertTriangle,
  RefreshCw,
  MailCheck,
} from 'lucide-react';
import {
  changeUserPassword,
  deleteUserAccount,
  getAuthEmail,
  isSyntheticAuthEmail,
  isValidRealEmail,
  refreshCurrentAuthEmail,
  requestEmailChange,
  sendRealPasswordResetEmail,
} from '../services/auth';
import { soundService } from '../services/audio';

interface ChangePasswordCardProps {
  username?: string;
  userEmail?: string;
  soundEnabled?: boolean;
  onEmailVerified?: (newEmail: string) => void;
  onReloginRequired?: (newEmail: string) => void;
  onAccountDeleted?: () => void;
}

export const ChangePasswordCard: React.FC<ChangePasswordCardProps> = ({
  username,
  userEmail,
  soundEnabled = true,
  onEmailVerified,
  onReloginRequired,
  onAccountDeleted,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const [authEmail, setAuthEmail] = useState<string>(() => getAuthEmail());
  const [syntheticAccount, setSyntheticAccount] = useState<boolean>(() => isSyntheticAuthEmail());
  const [recoveryEmail, setRecoveryEmail] = useState(() => getAuthEmail() || userEmail || '');
  const [isSendingReset, setIsSendingReset] = useState(false);

  // Add / update verified login email state
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState(() =>
    userEmail && isValidRealEmail(userEmail) && userEmail.toLowerCase() !== getAuthEmail().toLowerCase()
      ? userEmail
      : ''
  );
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [showEmailPassword, setShowEmailPassword] = useState(false);
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);

  // Permanent account deletion state
  const [showDeleteSection, setShowDeleteSection] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteConfirmChecked, setDeleteConfirmChecked] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const strengthLevel = (() => {
    if (!newPassword) return 0;
    let score = 0;
    if (newPassword.length >= 6) score++;
    if (newPassword.length >= 9) score++;
    if (/[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword)) score++;
    if (/[^a-zA-Z0-9]/.test(newPassword)) score++;
    return Math.min(3, Math.max(1, score));
  })();

  const strengthMeta = [
    { label: '', color: 'bg-gray-200 dark:bg-gray-700' },
    { label: 'Básica', color: 'bg-amber-500' },
    { label: 'Boa', color: 'bg-blue-500' },
    { label: 'Forte', color: 'bg-[#16A36A]' },
  ][strengthLevel];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Digite sua senha atual para confirmar.');
      return;
    }
    if (newPassword.length < 6) {
      setError('A nova senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('A confirmação não confere com a nova senha.');
      return;
    }

    setIsSubmitting(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Senha alterada com sucesso! Use a nova senha no próximo login.');
      if (soundEnabled) soundService.playSuccessSound();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível alterar a senha agora.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSendingReset(true);
    try {
      await sendRealPasswordResetEmail(recoveryEmail);
      setSuccess(
        'Se existir uma conta com esse e-mail, enviamos o link de redefinição. Confira sua caixa de entrada e spam.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o link agora.');
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailSuccess(null);

    if (!isValidRealEmail(newEmailInput)) {
      setEmailError('Digite um e-mail pessoal válido (ex: voce@gmail.com).');
      return;
    }
    if (!emailCurrentPassword) {
      setEmailError('Digite sua senha atual para confirmar a alteração.');
      return;
    }

    setIsUpdatingEmail(true);
    try {
      const normalized = await requestEmailChange(emailCurrentPassword, newEmailInput);
      setEmailCurrentPassword('');
      setPendingEmail(normalized);
      setShowEmailForm(false);
      setEmailSuccess(
        `Enviamos um link de confirmação para ${normalized}. Abra o e-mail (confira também o spam) e clique no link para concluir.`
      );
      if (soundEnabled) soundService.playSuccessSound();
    } catch (err) {
      setEmailError(
        err instanceof Error ? err.message : 'Não foi possível enviar o link de confirmação agora.'
      );
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    setEmailError(null);
    setIsCheckingEmail(true);
    try {
      const result = await refreshCurrentAuthEmail();
      if (result.requiresRelogin) {
        const target = pendingEmail || newEmailInput.trim().toLowerCase();
        setPendingEmail(null);
        setEmailSuccess(
          target
            ? `E-mail ${target} confirmado! Por segurança, entre novamente usando seu novo e-mail e sua senha.`
            : 'E-mail atualizado! Por segurança, entre novamente usando seu novo e-mail e sua senha.'
        );
        if (onReloginRequired) {
          onReloginRequired(target);
        }
        return;
      }

      if (!result.isSynthetic && result.email && result.email !== authEmail) {
        setAuthEmail(result.email);
        setSyntheticAccount(false);
        setRecoveryEmail(result.email);
        setPendingEmail(null);
        setNewEmailInput('');
        setEmailSuccess(`E-mail confirmado e ativado com sucesso: ${result.email}`);
        if (soundEnabled) soundService.playSuccessSound();
        onEmailVerified?.(result.email);
      } else {
        setEmailError(
          'Ainda não detectamos a confirmação. Abra o link enviado ao seu e-mail e tente novamente.'
        );
      }
    } catch (err) {
      setEmailError(
        err instanceof Error ? err.message : 'Não foi possível verificar agora. Tente novamente.'
      );
    } finally {
      setIsCheckingEmail(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);

    if (!deletePassword) {
      setDeleteError('Digite sua senha atual para confirmar a exclusão.');
      return;
    }
    if (!deleteConfirmChecked) {
      setDeleteError('Marque a confirmação abaixo antes de excluir sua conta.');
      return;
    }

    setIsDeletingAccount(true);
    try {
      await deleteUserAccount(deletePassword, username);
      setDeletePassword('');
      setDeleteConfirmChecked(false);
      onAccountDeleted?.();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Não foi possível excluir sua conta agora.'
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
      <button
        type="button"
        onClick={() => {
          setIsExpanded(prev => !prev);
          setError(null);
          setDeleteError(null);
        }}
        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#16A36A]/15 text-[#16A36A] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-sm text-gray-900 dark:text-white leading-tight">
              Segurança, Senha & Conta
            </h4>
            <p className="text-[11px] text-gray-400 truncate mt-0.5">
              {authEmail
                ? `${authEmail} • Trocar senha ou excluir conta`
                : username
                ? `Conta @${username} • Trocar senha ou excluir conta`
                : 'Troque sua senha ou exclua sua conta quando quiser'}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`w-5 h-5 text-gray-400 group-hover:text-[#16A36A] transition-transform shrink-0 ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-5">
              {/* Account E-mail Status Banner + Bind / Change Real Email */}
              <div
                className={`p-3.5 rounded-2xl border text-xs leading-snug space-y-3 ${
                  syntheticAccount
                    ? 'bg-amber-50 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200'
                    : 'bg-emerald-50/70 dark:bg-emerald-950/25 border-[#16A36A]/25 text-gray-700 dark:text-gray-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {syntheticAccount ? (
                      <Mail className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    ) : (
                      <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#16A36A]" />
                    )}
                    <div className="min-w-0">
                      {syntheticAccount ? (
                        <>
                          <span className="font-bold block">Conta antiga sem e-mail real de login</span>
                          <span className="text-[11px] opacity-90 block mt-0.5">
                            Adicione seu e-mail pessoal agora para receber links de recuperação de senha e proteger sua conta.
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="font-bold block truncate">
                            E-mail de acesso e recuperação: {authEmail}
                          </span>
                          <span className="text-[11px] opacity-80 block mt-0.5">
                            Links de recuperação de senha são enviados diretamente para este e-mail.
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {!showEmailForm && !pendingEmail && !syntheticAccount && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowEmailForm(true);
                        setEmailError(null);
                        setEmailSuccess(null);
                      }}
                      className="text-[11px] font-bold text-[#16A36A] hover:underline shrink-0 cursor-pointer"
                    >
                      Alterar
                    </button>
                  )}
                </div>

                {!showEmailForm && !pendingEmail && syntheticAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowEmailForm(true);
                      setEmailError(null);
                      setEmailSuccess(null);
                    }}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Adicionar meu e-mail real</span>
                  </button>
                )}

                {pendingEmail && !showEmailForm && (
                  <div className="p-3 rounded-xl bg-white/80 dark:bg-[#1D2521] border border-[#16A36A]/30 space-y-2.5 text-gray-800 dark:text-gray-200">
                    <p className="text-[11px] leading-snug">
                      Enviamos um link de confirmação para <strong className="text-gray-900 dark:text-white">{pendingEmail}</strong>. Abra sua caixa de entrada (ou spam) e toque no link para concluir a atualização.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCheckEmailVerified}
                        disabled={isCheckingEmail}
                        className="px-3.5 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isCheckingEmail ? 'animate-spin' : ''}`} />
                        <span>{isCheckingEmail ? 'Verificando...' : 'Já confirmei no e-mail'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowEmailForm(true);
                          setNewEmailInput(pendingEmail);
                          setEmailError(null);
                        }}
                        className="px-3 py-2 rounded-xl text-[11px] font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                      >
                        Reenviar / trocar
                      </button>
                    </div>
                  </div>
                )}

                {showEmailForm && (
                  <form
                    onSubmit={handleRequestEmailChange}
                    className="p-3 rounded-xl bg-white/90 dark:bg-[#1D2521] border border-gray-200/80 dark:border-gray-700 space-y-2.5 text-gray-800 dark:text-gray-200"
                  >
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                      {syntheticAccount
                        ? 'Informe seu e-mail pessoal e sua senha atual. Enviaremos um link para confirmar e ativar o e-mail na sua conta.'
                        : 'Informe o novo e-mail e sua senha atual. A troca só será concluída após confirmar o link enviado.'}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          {syntheticAccount ? 'Seu e-mail real' : 'Novo e-mail'}
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                          <input
                            type="email"
                            autoComplete="email"
                            value={newEmailInput}
                            onChange={e => {
                              setNewEmailInput(e.target.value);
                              setEmailError(null);
                            }}
                            placeholder="voce@gmail.com"
                            className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                          Senha atual
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                          <input
                            type={showEmailPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={emailCurrentPassword}
                            onChange={e => {
                              setEmailCurrentPassword(e.target.value);
                              setEmailError(null);
                            }}
                            placeholder="Confirme sua senha"
                            className="w-full pl-9 pr-9 py-2 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowEmailPassword(p => !p)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                            aria-label={showEmailPassword ? 'Ocultar senha' : 'Mostrar senha'}
                          >
                            {showEmailPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="submit"
                        disabled={isUpdatingEmail || !newEmailInput.trim() || !emailCurrentPassword}
                        className="px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                      >
                        {isUpdatingEmail ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Enviando link...</span>
                          </>
                        ) : (
                          <>
                            <Mail className="w-3.5 h-3.5" />
                            <span>Enviar link de confirmação</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowEmailForm(false);
                          setEmailCurrentPassword('');
                          setEmailError(null);
                        }}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}

                {emailError && (
                  <p className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/50 text-[#E05252] text-[11px] font-semibold flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{emailError}</span>
                  </p>
                )}

                {emailSuccess && (
                  <p className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-[#16A36A]/35 text-[#16A36A] text-[11px] font-bold flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 stroke-[3] shrink-0 mt-0.5" />
                    <span>{emailSuccess}</span>
                  </p>
                )}
              </div>

              {/* Change Password Form */}
              {!showForgotHelp ? (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                        Senha atual
                      </label>
                      {!syntheticAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotHelp(true);
                            setError(null);
                            setSuccess(null);
                          }}
                          className="text-[11px] font-bold text-[#16A36A] hover:underline cursor-pointer"
                        >
                          Esqueci a senha atual
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type={showCurrent ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={e => {
                          setCurrentPassword(e.target.value);
                          setError(null);
                        }}
                        placeholder="Digite sua senha atual"
                        className="w-full pl-10 pr-10 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrent(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                        aria-label={showCurrent ? 'Ocultar senha atual' : 'Mostrar senha atual'}
                      >
                        {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Nova senha (mín. 6)
                      </label>
                      <div className="relative">
                        <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type={showNew ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={e => {
                            setNewPassword(e.target.value);
                            setError(null);
                          }}
                          placeholder="Nova senha"
                          className="w-full pl-10 pr-10 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNew(p => !p)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                          aria-label={showNew ? 'Ocultar nova senha' : 'Mostrar nova senha'}
                        >
                          {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Confirmar nova senha
                      </label>
                      <input
                        type={showNew ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={e => {
                          setConfirmPassword(e.target.value);
                          setError(null);
                        }}
                        placeholder="Repita a nova senha"
                        className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                      />
                    </div>
                  </div>

                  {newPassword.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex gap-1 h-1.5">
                        {[1, 2, 3].map(level => (
                          <div
                            key={level}
                            className={`flex-1 rounded-full transition-colors ${
                              strengthLevel >= level
                                ? strengthMeta.color
                                : 'bg-gray-200 dark:bg-gray-700'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 block">
                        Força da senha: {strengthMeta.label}
                      </span>
                    </div>
                  )}

                  {error && (
                    <p className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/50 text-[#E05252] text-xs font-semibold flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </p>
                  )}

                  {success && (
                    <p className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-[#16A36A]/35 text-[#16A36A] text-xs font-bold flex items-start gap-2">
                      <Check className="w-4 h-4 stroke-[3] shrink-0 mt-0.5" />
                      <span>{success}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || !currentPassword || newPassword.length < 6 || !confirmPassword}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] disabled:opacity-45 disabled:pointer-events-none text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Atualizando senha...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Alterar Senha</span>
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotHelp(false);
                      setError(null);
                      setSuccess(null);
                    }}
                    className="text-xs font-bold text-[#16A36A] hover:underline cursor-pointer"
                  >
                    ← Voltar para alterar com a senha atual
                  </button>

                  <form onSubmit={handleSendReset} className="space-y-2.5">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Enviaremos o link oficial de redefinição para o seu e-mail cadastrado.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="email"
                          value={recoveryEmail}
                          onChange={e => setRecoveryEmail(e.target.value)}
                          placeholder="seuemail@exemplo.com"
                          className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#16A36A]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSendingReset || !recoveryEmail.trim()}
                        className="px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {isSendingReset ? 'Enviando...' : 'Enviar link'}
                      </button>
                    </div>
                  </form>

                  {error && <p className="text-xs font-semibold text-[#E05252]">{error}</p>}
                  {success && <p className="text-xs font-bold text-[#16A36A]">{success}</p>}
                </div>
              )}

              {/* Permanent Delete Account Zone */}
              <div className="pt-4 border-t border-red-200/70 dark:border-red-900/40 space-y-3">
                {!showDeleteSection ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteSection(true);
                      setDeleteError(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E05252] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir minha conta permanentemente</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleDeleteAccount}
                    className="p-4 rounded-2xl bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 space-y-3"
                  >
                    <div className="flex items-start gap-2 text-[#E05252] dark:text-red-400">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="text-xs leading-snug">
                        <span className="font-extrabold block">
                          Atenção: ação permanente e irreversível
                        </span>
                        <span className="opacity-90">
                          Isso apaga seu login na nuvem, libera seu @usuário e exclui suas listas privadas, listas compartilhadas criadas por você e histórico.
                        </span>
                      </div>
                    </div>

                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-red-400" />
                      <input
                        type={showDeletePassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={deletePassword}
                        onChange={e => {
                          setDeletePassword(e.target.value);
                          setDeleteError(null);
                        }}
                        placeholder="Digite sua senha atual para confirmar"
                        className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-[#1D2521] border border-red-200 dark:border-red-800/70 rounded-xl text-xs sm:text-sm font-semibold text-gray-900 dark:text-white focus:outline-hidden focus:border-[#E05252]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDeletePassword(p => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                        aria-label={showDeletePassword ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <label className="flex items-start gap-2 text-[11px] font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deleteConfirmChecked}
                        onChange={e => {
                          setDeleteConfirmChecked(e.target.checked);
                          setDeleteError(null);
                        }}
                        className="w-4 h-4 mt-0.5 text-[#E05252] rounded-sm focus:ring-[#E05252] shrink-0"
                      />
                      <span>
                        Entendo que minha conta e meus dados na nuvem serão excluídos permanentemente.
                      </span>
                    </label>

                    {deleteError && (
                      <p className="text-xs font-semibold text-[#E05252] flex items-start gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{deleteError}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={isDeletingAccount || !deletePassword || !deleteConfirmChecked}
                        className="px-4 py-2 rounded-xl bg-[#E05252] hover:bg-red-700 disabled:opacity-45 disabled:pointer-events-none text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                      >
                        {isDeletingAccount ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Excluindo conta...</span>
                          </>
                        ) : (
                          <>
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Confirmar Exclusão da Conta</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteSection(false);
                          setDeletePassword('');
                          setDeleteConfirmChecked(false);
                          setDeleteError(null);
                        }}
                        className="px-3 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-gray-800 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
