import React, { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowLeft,
  X,
  MousePointerClick,
  Home,
  Plus,
  BookOpen,
  Star,
  ListChecks,
  History,
  User,
  Type,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { NavTab } from './Navigation';
import { soundService } from '../services/audio';

export interface TourStep {
  id: string;
  selector: string;
  tab: NavTab;
  title: string;
  description: string;
  actionHint: string;
  icon: React.ComponentType<{ className?: string }>;
  padding?: number;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'brand-home',
    selector: '[data-tour="brand-logo"]',
    tab: 'dashboard',
    title: 'Voltar para o Início',
    description:
      'A qualquer momento e de qualquer tela, clique no nome MERCADOPRO para voltar imediatamente para o início do aplicativo.',
    actionHint: 'Clique aqui para ir ao Início',
    icon: Home,
    padding: 6,
  },
  {
    id: 'create-list',
    selector: '[data-tour="create-list-btn"]',
    tab: 'dashboard',
    title: 'Etapa 1: Crie sua Lista em Casa',
    description:
      'Tudo começa aqui! Toque em "Nova Lista", dê um nome e defina um limite de gastos opcional usando o teclado numérico do próprio app.',
    actionHint: 'Comece criando sua lista aqui',
    icon: Plus,
    padding: 8,
  },
  {
    id: 'nav-catalog',
    selector: '[data-tour="nav-catalog"]',
    tab: 'dashboard',
    title: 'Abra o Catálogo de Produtos',
    description:
      'Agora vamos até a aba "Produtos" para ver suas categorias organizadas em cards compactos e montar seus favoritos.',
    actionHint: 'Vamos para Produtos',
    icon: BookOpen,
    padding: 6,
  },
  {
    id: 'catalog-categories',
    selector: '[data-tour="catalog-categories"]',
    tab: 'catalog',
    title: 'Cards de Categoria & Favoritos',
    description:
      'Toque em qualquer card de categoria para abrir os itens, marque a estrelinha (⭐) para favoritar e adicione à lista com 1 toque (sem itens repetidos!).',
    actionHint: 'Toque numa categoria para favoritar',
    icon: Star,
    padding: 8,
  },
  {
    id: 'nav-lists',
    selector: '[data-tour="nav-lists"]',
    tab: 'lists',
    title: 'Suas Listas & Modo Supermercado',
    description:
      'Em "Minhas Listas", primeiro monte tudo em "1. Editar Lista". Quando chegar ao supermercado, toque em "2. Compras" para iniciar no Modo Supermercado com filtros grandes e lixeira em cada item!',
    actionHint: 'Gerencie as 2 etapas aqui',
    icon: ListChecks,
    padding: 6,
  },
  {
    id: 'nav-history',
    selector: '[data-tour="nav-history"]',
    tab: 'history',
    title: 'Histórico de Compras',
    description:
      'Toda compra finalizada no caixa fica guardada aqui com data, itens e valores. Você pode consultar gastos ou reutilizar uma lista antiga em 1 segundo.',
    actionHint: 'Consulte e reutilize compras',
    icon: History,
    padding: 6,
  },
  {
    id: 'nav-profile',
    selector: '[data-tour="nav-profile"]',
    tab: 'profile',
    title: 'Seu Perfil e Configurações',
    description:
      'Aqui você personaliza nome, foto ou avatar animado, tema claro/escuro, backups e também encontra o botão seguro para redefinir o app.',
    actionHint: 'Personalize sua conta',
    icon: User,
    padding: 6,
  },
  {
    id: 'font-size',
    selector: '[data-tour="font-size-selector"]',
    tab: 'profile',
    title: 'Ajuste o Tamanho das Letras',
    description:
      'Escolha Pequeno, Padrão, Grande ou Extra com prévia na hora! Todo o aplicativo se reorganiza automaticamente sem cortar nem sobrepor textos.',
    actionHint: 'Escolha o melhor tamanho de leitura',
    icon: Type,
    padding: 10,
  },
  {
    id: 'faq-btn',
    selector: '[data-tour="faq-btn"]',
    tab: 'profile',
    title: 'Guia & FAQ Sempre à Mão',
    description:
      'Ficou com alguma dúvida ou quer rever o tutorial? Toque aqui a qualquer momento para abrir o passo a passo completo e as perguntas frequentes.',
    actionHint: 'Ajuda rápida quando precisar',
    icon: HelpCircle,
    padding: 8,
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface GuidedTourOverlayProps {
  isOpen: boolean;
  onClose: (completed?: boolean) => void;
  onNavigateTab: (tab: NavTab) => void;
  onFinishCreateList?: () => void;
}

function findVisibleElement(selector: string): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      style.opacity !== '0'
    ) {
      return el;
    }
  }
  return null;
}

export const GuidedTourOverlay: React.FC<GuidedTourOverlayProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
  onFinishCreateList,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  const currentStep = TOUR_STEPS[stepIndex];
  const isLastStep = stepIndex === TOUR_STEPS.length - 1;

  const measureTarget = useCallback(
    (shouldScroll = false) => {
      if (!isOpen || !currentStep) return;
      const el = findVisibleElement(currentStep.selector);
      if (!el) {
        setRect(null);
        return;
      }

      if (shouldScroll) {
        const rawRect = el.getBoundingClientRect();
        const isOutOfView =
          rawRect.top < 70 || rawRect.bottom > window.innerHeight - 90;
        if (isOutOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      const r = el.getBoundingClientRect();
      const pad = currentStep.padding ?? 6;
      const top = Math.max(4, r.top - pad);
      const left = Math.max(4, r.left - pad);
      const width = Math.min(window.innerWidth - left - 4, r.width + pad * 2);
      const height = Math.min(window.innerHeight - top - 4, r.height + pad * 2);
      setRect({ top, left, width, height });
    },
    [isOpen, currentStep]
  );

  const onNavigateTabRef = useRef(onNavigateTab);
  onNavigateTabRef.current = onNavigateTab;

  // Reset to step 0 when opened
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  // Switch tab & repeatedly measure while tab transition animates
  useEffect(() => {
    if (!isOpen || !currentStep) return;

    onNavigateTabRef.current(currentStep.tab);
    setRect(null);

    const timers = [
      window.setTimeout(() => measureTarget(true), 80),
      window.setTimeout(() => measureTarget(true), 280),
      window.setTimeout(() => measureTarget(false), 520),
      window.setTimeout(() => measureTarget(false), 820),
    ];

    const handleViewportChange = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      measureTarget(false);
    };

    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      timers.forEach(id => window.clearTimeout(id));
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, stepIndex]);

  if (!isOpen || !currentStep) return null;

  const markSeen = () => {
    try {
      localStorage.setItem('mercadopro_intro_seen', 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const handleSkip = () => {
    markSeen();
    onClose(false);
  };

  const handleComplete = (startCreate = false) => {
    markSeen();
    soundService.playSuccessSound();
    confetti({
      particleCount: 80,
      spread: 65,
      origin: { y: 0.65 },
      colors: ['#16A36A', '#21B77A', '#F59E0B'],
    });
    onNavigateTab('dashboard');
    onClose(true);
    if (startCreate && onFinishCreateList) {
      window.setTimeout(() => onFinishCreateList(), 250);
    }
  };

  const handleNext = () => {
    if (isLastStep) {
      handleComplete(false);
    } else {
      soundService.playAddSound();
      setStepIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    setStepIndex(prev => Math.max(0, prev - 1));
  };

  // Calculate smart tooltip position (avoid covering the highlighted target)
  const cardWidth = Math.min(370, viewport.w - 24);
  let cardStyle: React.CSSProperties = {
    width: cardWidth,
    left: Math.max(12, (viewport.w - cardWidth) / 2),
    top: Math.max(16, (viewport.h - 260) / 2),
  };

  let pointerPlacement: 'top' | 'bottom' | 'none' = 'none';

  if (rect) {
    const spaceBelow = viewport.h - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const preferredLeft = Math.min(
      Math.max(12, rect.left + rect.width / 2 - cardWidth / 2),
      viewport.w - cardWidth - 12
    );

    if (spaceBelow >= 230 || spaceBelow >= spaceAbove) {
      const topPos = Math.min(rect.top + rect.height + 16, viewport.h - 24);
      cardStyle = {
        width: cardWidth,
        left: preferredLeft,
        top: Math.max(12, Math.min(topPos, viewport.h - 260)),
      };
      pointerPlacement = 'top';
    } else {
      const bottomPos = Math.max(16, viewport.h - rect.top + 16);
      cardStyle = {
        width: cardWidth,
        left: preferredLeft,
        bottom: Math.min(bottomPos, viewport.h - 20),
      };
      pointerPlacement = 'bottom';
    }
  }

  const StepIcon = currentStep.icon;

  return (
    <div
      className="fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-label="Tour interativo passo a passo"
    >
      {/* Dim backdrop fallback when target isn't measured yet */}
      {!rect && (
        <div
          className="fixed inset-0 bg-black/72 transition-opacity duration-200"
          onClick={handleNext}
        />
      )}

      {/* Spotlight Cutout Ring hugging the REAL element on screen */}
      {rect && (
        <motion.button
          type="button"
          key={`spot-${currentStep.id}`}
          onClick={handleNext}
          aria-label={`${currentStep.actionHint} — Clique para avançar`}
          initial={false}
          animate={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed z-[91] rounded-2xl bg-transparent cursor-pointer focus:outline-hidden"
          style={{
            boxShadow:
              '0 0 0 9999px rgba(0, 0, 0, 0.72), 0 0 0 3px #16A36A, 0 0 28px rgba(22, 163, 106, 0.7)',
          }}
        >
          {/* Animated pulsing outer ring */}
          <span className="absolute -inset-1.5 rounded-[1.15rem] border-2 border-[#34D399] animate-ping opacity-60 pointer-events-none" />

          {/* Floating "Toque aqui" badge on the target itself */}
          <span className="absolute -top-7 right-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#16A36A] text-white text-[10px] font-black shadow-lg whitespace-nowrap pointer-events-none animate-bounce">
            <MousePointerClick className="w-3 h-3" />
            <span>Clique aqui</span>
          </span>
        </motion.button>
      )}

      {/* Floating Instruction Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          initial={{ opacity: 0, y: pointerPlacement === 'bottom' ? -12 : 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={cardStyle}
          className="fixed z-[95] bg-white dark:bg-[#1D2521] border-2 border-[#16A36A]/50 rounded-3xl shadow-2xl p-4 sm:p-5 max-h-[65vh] overflow-y-auto"
        >
          {/* Top Bar: Step Counter + Skip */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#16A36A] dark:text-[#21B77A]">
              <span className="w-2 h-2 rounded-full bg-[#16A36A] animate-pulse" />
              Passo {stepIndex + 1} de {TOUR_STEPS.length}
            </span>

            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
            >
              <span>Pular tour</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Progress Dots */}
          <div className="grid grid-cols-9 gap-1 mb-3">
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1 rounded-full transition-all duration-300 ${
                  idx === stepIndex
                    ? 'bg-[#16A36A]'
                    : idx < stepIndex
                    ? 'bg-[#16A36A]/50'
                    : 'bg-gray-200 dark:bg-gray-700'
                }`}
              />
            ))}
          </div>

          {/* Step Content */}
          <div className="flex items-start gap-3 mb-3.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#16A36A]/25">
              <StepIcon className="w-5 h-5 stroke-[2.3]" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white leading-snug">
                {currentStep.title}
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mt-1">
                {currentStep.description}
              </p>
            </div>
          </div>

          {/* Hint Pill */}
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#16A36A] dark:text-[#21B77A] bg-[#16A36A]/10 px-3 py-1.5 rounded-xl mb-3.5">
            <MousePointerClick className="w-3.5 h-3.5 shrink-0" />
            <span className="leading-snug">{currentStep.actionHint}</span>
          </div>

          {/* Navigation Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar</span>
              </button>
            )}

            {!isLastStep ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex-1 min-w-[8rem] py-2 px-4 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-extrabold shadow-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <span>Próximo</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleComplete(Boolean(onFinishCreateList))}
                className="flex-1 min-w-[9rem] py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#16A36A] to-[#21B77A] hover:brightness-105 text-white text-xs font-black shadow-md shadow-[#16A36A]/25 flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{onFinishCreateList ? 'Concluir e Criar Lista!' : 'Concluir Tour!'}</span>
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
