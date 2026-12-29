import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingCart,
  Star,
  ListChecks,
  Calculator,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  X,
  Plus,
  Filter,
  Trash2,
  Type,
  AlertTriangle,
  Sparkles,
  Home,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundService } from '../services/audio';

interface IntroWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFaq?: () => void;
  onStartCreateList?: () => void;
}

export const IntroWelcomeModal: React.FC<IntroWelcomeModalProps> = ({
  isOpen,
  onClose,
  onOpenFaq,
  onStartCreateList,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [dontShowAgain, setDontShowAgain] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
      setDirection(1);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const steps = [
    {
      stepNumber: 1,
      badge: 'Etapa 1 • Em Casa',
      badgeColor: 'bg-emerald-500/15 text-[#16A36A] dark:text-[#21B77A] border-emerald-500/30',
      title: 'Crie e Monte sua Lista Primeiro',
      description: 'Antes de sair para o mercado, crie sua lista com calma no Modo Lista e adicione tudo o que precisa.',
      icon: ListChecks,
      iconBg: 'from-[#16A36A] to-[#21B77A]',
      highlights: [
        { icon: Plus, text: 'Toque em "+ Nova Lista", dê um nome e defina meta ou limite opcional (em R$).' },
        { icon: Calculator, text: 'Os valores de orçamento usam o teclado numérico próprio do app, sem cobrir a tela.' },
        { icon: CheckCircle2, text: 'Ao criar, a lista abre na Etapa 1 (Modo Lista) para você revisar todos os itens antes de ir às compras.' },
      ],
    },
    {
      stepNumber: 2,
      badge: 'Favoritos & Praticidade',
      badgeColor: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
      title: 'Use os Cards de Categoria e Favoritos',
      description: 'Tudo organizado em cards compactos para adicionar produtos em segundos, sem permitir itens repetidos.',
      icon: Star,
      iconBg: 'from-amber-500 to-orange-500',
      highlights: [
        { icon: Star, text: 'Toque em uma categoria e clique na estrelinha (⭐) para salvar seus produtos favoritos.' },
        { icon: Sparkles, text: 'Suas categorias com favoritos aparecem logo de cara para você adicionar com apenas 1 toque.' },
        { icon: CheckCircle2, text: 'Se tentar adicionar algo que já está na lista, o app avisa e soma a quantidade automaticamente.' },
      ],
    },
    {
      stepNumber: 3,
      badge: 'Etapa 2 • No Mercado',
      badgeColor: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
      title: 'Entrou no Mercado? Ative o Modo Supermercado',
      description: 'Quando estiver com o carrinho na mão, entre no Modo Supermercado para focar só nas compras.',
      icon: ShoppingCart,
      iconBg: 'from-blue-600 to-cyan-600',
      highlights: [
        { icon: ShoppingCart, text: 'Toque em "Entrar no Modo Supermercado" (ou "2. Compras") para iniciar sua compra.' },
        { icon: Filter, text: 'Use os botões grandes de categoria acima dos itens para filtrar por corredor com contador.' },
        { icon: Trash2, text: 'Desistiu de um item na gôndola? Toque no ícone da lixeira para apagá-lo na hora.' },
      ],
    },
    {
      stepNumber: 4,
      badge: 'Preços & Orçamento',
      badgeColor: 'bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/30',
      title: 'Teclado Próprio & Alertas de Limite',
      description: 'Insira preços com rapidez e acompanhe em tempo real o total do carrinho para não estourar o orçamento.',
      icon: Calculator,
      iconBg: 'from-teal-500 to-emerald-600',
      highlights: [
        { icon: Calculator, text: 'Toque em "+ Inserir preço" para abrir o teclado numérico na tela, com ajuste de quantidade.' },
        { icon: AlertTriangle, text: 'Receba aviso visual e sonoro quando atingir 80% ou ultrapassar o limite definido.' },
        { icon: CheckCircle2, text: 'Ao terminar no caixa, toque em "Finalizar" para salvar tudo no Histórico e reutilizar depois.' },
      ],
    },
    {
      stepNumber: 5,
      badge: 'Dicas Finais',
      badgeColor: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
      title: 'Personalize do seu Jeito',
      description: 'O app foi feito para ser rápido, legível e fácil de navegar em qualquer celular ou computador.',
      icon: Type,
      iconBg: 'from-purple-500 to-indigo-600',
      highlights: [
        { icon: Type, text: 'Em Perfil → "Tamanho das Letras", escolha Pequeno, Padrão, Grande ou Extra sem quebrar o layout.' },
        { icon: Home, text: 'Clique no nome MERCADOPRO no topo (celular) ou barra lateral (PC) para voltar sempre ao Início.' },
        { icon: HelpCircle, text: 'Sempre que precisar, toque no botão "Guia & FAQ" para consultar o passo a passo completo.' },
      ],
    },
  ];

  const handleFinish = (createListAfter = false) => {
    if (dontShowAgain) {
      localStorage.setItem('mercadopro_intro_seen', 'true');
    }
    soundService.playSuccessSound();
    confetti({
      particleCount: 70,
      spread: 58,
      origin: { y: 0.7 },
      colors: ['#16A36A', '#21B77A', '#F59E0B'],
    });
    onClose();
    if (createListAfter && onStartCreateList) {
      onStartCreateList();
    }
  };

  const goToStep = (next: number) => {
    setDirection(next >= currentStep ? 1 : -1);
    setCurrentStep(next);
  };

  const current = steps[currentStep];
  const IconComponent = current.icon;
  const isLastStep = currentStep === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-xl bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden flex flex-col max-h-[92vh] relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Progress Header */}
        <div className="px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/40 shrink-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-extrabold text-[#16A36A] dark:text-[#21B77A] uppercase tracking-wider">
              Passo a Passo • {current.stepNumber} de {steps.length}
            </span>
            <button
              type="button"
              onClick={() => handleFinish(false)}
              className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-xl hover:bg-gray-200/60 dark:hover:bg-gray-800 transition shrink-0"
              aria-label="Fechar passo a passo"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Clickable Stepper Pills */}
          <div className="grid grid-cols-5 gap-1.5">
            {steps.map((s, idx) => {
              const done = idx < currentStep;
              const active = idx === currentStep;
              return (
                <button
                  key={s.stepNumber}
                  type="button"
                  onClick={() => goToStep(idx)}
                  className="group flex flex-col items-center gap-1 focus:outline-hidden"
                  aria-label={`Ir para o passo ${s.stepNumber}`}
                >
                  <span
                    className={`w-full h-1.5 rounded-full transition-all duration-300 ${
                      active
                        ? 'bg-[#16A36A]'
                        : done
                        ? 'bg-[#16A36A]/55'
                        : 'bg-gray-200 dark:bg-gray-700 group-hover:bg-gray-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Animated Slide Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 sm:p-6">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current.stepNumber}
              custom={direction}
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -18 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center text-center"
            >
              {/* Icon Badge */}
              <div className="relative mb-4">
                <div
                  className={`w-16 h-16 sm:w-18 sm:h-18 rounded-3xl bg-gradient-to-tr ${current.iconBg} text-white flex items-center justify-center shadow-lg shadow-[#16A36A]/20`}
                >
                  <IconComponent className="w-8 h-8 sm:w-9 sm:h-9 stroke-[2.2]" />
                </div>
              </div>

              {/* Badge */}
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border mb-2.5 ${current.badgeColor}`}
              >
                {current.badge}
              </span>

              {/* Title */}
              <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white tracking-tight leading-snug mb-2">
                {current.title}
              </h2>

              {/* Description */}
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed max-w-md mb-5">
                {current.description}
              </p>

              {/* Practical Step List */}
              <div className="w-full space-y-2 text-left">
                {current.highlights.map((item, idx) => {
                  const ItemIcon = item.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-2xl bg-gray-50/90 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800/80"
                    >
                      <div className="w-7 h-7 rounded-xl bg-[#16A36A]/15 text-[#16A36A] dark:text-[#21B77A] flex items-center justify-center shrink-0 mt-0.5">
                        <ItemIcon className="w-4 h-4 stroke-[2.4]" />
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-gray-800 dark:text-gray-200 leading-snug break-words flex-1 min-w-0">
                        {item.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Adaptive Footer */}
        <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/30 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {currentStep > 0 ? (
              <button
                type="button"
                onClick={() => goToStep(currentStep - 1)}
                className="px-4 py-2.5 rounded-2xl bg-gray-200/70 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleFinish(false)}
                className="px-4 py-2.5 rounded-2xl text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-xs sm:text-sm font-bold transition"
              >
                Pular Guia
              </button>
            )}

            {!isLastStep ? (
              <button
                type="button"
                onClick={() => goToStep(currentStep + 1)}
                className="flex-1 min-w-[9rem] py-2.5 px-5 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-95 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-[#16A36A]/25 transition flex items-center justify-center gap-2"
              >
                <span>Próximo Passo</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            ) : onStartCreateList ? (
              <button
                type="button"
                onClick={() => handleFinish(true)}
                className="flex-1 min-w-[10rem] py-2.5 px-5 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-95 text-white text-xs sm:text-sm font-black shadow-lg shadow-[#16A36A]/30 transition flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Criar Minha Primeira Lista</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleFinish(false)}
                className="flex-1 min-w-[9rem] py-2.5 px-5 rounded-2xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 active:scale-95 text-white text-xs sm:text-sm font-black shadow-lg shadow-[#16A36A]/30 transition flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Começar a Usar!</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <label className="flex items-center gap-2 text-gray-500 dark:text-gray-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={e => setDontShowAgain(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-gray-300 text-[#16A36A] focus:ring-[#16A36A]"
              />
              <span>Não mostrar automaticamente na próxima vez</span>
            </label>

            {onOpenFaq && (
              <button
                type="button"
                onClick={() => {
                  handleFinish(false);
                  onOpenFaq();
                }}
                className="font-bold text-[#16A36A] hover:underline flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Abrir FAQ Completo</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
