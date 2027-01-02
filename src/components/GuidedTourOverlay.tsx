import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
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
  Settings,
  Type,
  HelpCircle,
  CheckCircle2,
  PlusCircle,
  Users,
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
      'De qualquer tela, toque no nome MERCADOPRO para voltar ao Início. Quando você tiver várias listas abertas, todas aparecem organizadas lá para você escolher.',
    actionHint: 'Clique aqui para voltar ao Início',
    icon: Home,
    padding: 6,
  },
  {
    id: 'create-list',
    selector: '[data-tour="create-list-btn"]',
    tab: 'dashboard',
    title: 'Etapa 1: Crie sua Lista em Casa',
    description:
      'Toque em "Nova Lista", dê um nome e defina um limite de gastos opcional usando o teclado numérico do próprio app. Você pode criar listas individuais ou compartilhadas em família.',
    actionHint: 'Comece criando sua lista aqui',
    icon: Plus,
    padding: 8,
  },
  {
    id: 'quick-add',
    selector: '[data-tour="quick-add-btn"]',
    tab: 'dashboard',
    title: 'Botão + em Tela Cheia',
    description:
      'Toque no "+" para abrir a tela cheia de adicionar produtos. Se houver mais de uma lista aberta, o app pergunta em qual lista salvar e avisa se o item já foi adicionado!',
    actionHint: 'Adicione produtos escolhendo a lista',
    icon: PlusCircle,
    padding: 6,
  },
  {
    id: 'nav-catalog',
    selector: '[data-tour="nav-catalog"]',
    tab: 'dashboard',
    title: 'Catálogo de Produtos',
    description:
      'Na aba "Produtos", todas as categorias ficam organizadas em cards compactos para você montar seus favoritos e adicionar com apenas 1 toque.',
    actionHint: 'Vamos para Produtos',
    icon: BookOpen,
    padding: 6,
  },
  {
    id: 'catalog-categories',
    selector: '[data-tour="catalog-categories"]',
    tab: 'catalog',
    title: 'Favoritos & Sem Itens Repetidos',
    description:
      'Toque em uma categoria, marque a estrelinha (⭐) para favoritar e adicione à lista. Se alguém já colocou o item na lista (inclusive compartilhada), o app alerta com som e pergunta se deseja somar mais.',
    actionHint: 'Toque numa categoria para explorar',
    icon: Star,
    padding: 6,
  },
  {
    id: 'nav-lists',
    selector: '[data-tour="nav-lists"]',
    tab: 'lists',
    title: 'Listas, @usuario & Modo Compras',
    description:
      'Monte tudo em "1. Editar Lista", convide direto pelo @usuario (ou QR Code) e no mercado abra "2. Compras" com filtros grandes. Em listas compartilhadas, apenas quem criou pode apagar a lista inteira.',
    actionHint: 'Gerencie suas listas e compras aqui',
    icon: ListChecks,
    padding: 6,
  },
  {
    id: 'nav-contacts',
    selector: '[data-tour="nav-contacts"]',
    tab: 'contacts',
    title: 'Amigos & Família por Parentesco',
    description:
      'Agora Amigos & Família fica na barra principal! Salve esposa, marido, namorada(o), filhos, pais, avós, amigos ou outro vínculo personalizado e convide qualquer um para suas listas com 1 toque.',
    actionHint: 'Organize seus contatos e parentescos aqui',
    icon: Users,
    padding: 6,
  },
  {
    id: 'nav-history',
    selector: '[data-tour="nav-history"]',
    tab: 'history',
    title: 'Histórico com Gráficos',
    description:
      'Veja todas as compras finalizadas e acompanhe a variação dos seus gastos com filtros fáceis por Semana, Mês ou Ano. Também dá para reutilizar uma lista antiga em 1 segundo.',
    actionHint: 'Consulte gastos por semana, mês ou ano',
    icon: History,
    padding: 6,
  },
  {
    id: 'nav-profile',
    selector: '[data-tour="nav-profile"]',
    tab: 'profile',
    title: 'Meu Perfil Separado',
    description:
      'Agora o Perfil é separado das Configurações! Aqui ficam seu nome, foto ou avatar animado, dados da conta e troca de senha. Ao sair da conta, os dados ficam limpos e volta sempre ao login.',
    actionHint: 'Gerencie sua identidade e conta',
    icon: User,
    padding: 6,
  },
  {
    id: 'settings-area',
    selector: '[data-tour="font-size-selector"]',
    tab: 'settings',
    title: 'Configurações, Tema Claro & Letras',
    description:
      'O app abre sempre no modo claro por padrão (e mantém o escuro salvo se você escolher). Em Configurações também ficam tamanho das letras, sons, avisos na tela de bloqueio, backup e modo offline.',
    actionHint: 'Ajuste aparência, sons e leitura',
    icon: Settings,
    padding: 8,
  },
  {
    id: 'faq-btn',
    selector: '[data-tour="faq-btn"]',
    tab: 'dashboard',
    title: 'Guia & FAQ Sempre à Mão',
    description:
      'Ficou com alguma dúvida ou quer rever este tutorial? Toque aqui a qualquer momento para abrir o passo a passo completo, dicas offline e perguntas frequentes.',
    actionHint: 'Ajuda rápida quando precisar',
    icon: HelpCircle,
    padding: 6,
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

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(val, max));
}

export const GuidedTourOverlay: React.FC<GuidedTourOverlayProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
  onFinishCreateList,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);
  const [cardSize, setCardSize] = useState<{ w: number; h: number }>({ w: 360, h: 290 });
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  const cardRef = useRef<HTMLDivElement | null>(null);
  const currentStep = TOUR_STEPS[stepIndex];
  const isLastStep = stepIndex === TOUR_STEPS.length - 1;

  const measureTarget = useCallback(
    (shouldScroll = false) => {
      if (!isOpen || !currentStep) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport({ w: vw, h: vh });

      const el = findVisibleElement(currentStep.selector);
      if (!el) {
        setRect(null);
        return;
      }

      if (shouldScroll) {
        const rawRect = el.getBoundingClientRect();
        const isOutOfView = rawRect.top < 72 || rawRect.bottom > vh - 100;
        if (isOutOfView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }

      const r = el.getBoundingClientRect();
      const pad = currentStep.padding ?? 6;
      const top = Math.max(6, r.top - pad);
      const left = Math.max(6, r.left - pad);
      const width = Math.min(vw - left - 6, Math.max(24, r.width + pad * 2));
      // Cap very tall sections (e.g. entire category grids) so the tooltip always has clean room
      const maxHighlightHeight = Math.max(120, Math.min(r.height + pad * 2, vh * 0.44));
      const height = Math.min(vh - top - 6, maxHighlightHeight);

      setRect({ top, left, width, height });
    },
    [isOpen, currentStep]
  );

  // Measure actual tooltip card height so it NEVER clips off top/bottom/sides
  useEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const node = cardRef.current;

    const updateSize = () => {
      const r = node.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setCardSize(prev =>
          Math.abs(prev.w - r.width) > 1 || Math.abs(prev.h - r.height) > 1
            ? { w: r.width, h: r.height }
            : prev
        );
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(node);
    return () => ro.disconnect();
  }, [isOpen, stepIndex, viewport.w, viewport.h]);

  const onNavigateTabRef = useRef(onNavigateTab);
  onNavigateTabRef.current = onNavigateTab;

  // Reset to step 0 when opened & lock accidental background click-through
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
      window.setTimeout(() => measureTarget(false), 540),
      window.setTimeout(() => measureTarget(false), 860),
    ];

    const handleViewportChange = () => {
      measureTarget(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        try {
          localStorage.setItem('mercadopro_intro_seen', 'true');
        } catch {
          // Ignore
        }
        onClose(false);
      }
    };

    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      timers.forEach(id => window.clearTimeout(id));
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, stepIndex]);

  if (!isOpen || !currentStep || typeof document === 'undefined') return null;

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

  // Safe, viewport-clamped tooltip positioning using REAL card height
  const SAFE_MARGIN = 12;
  const GAP = 14;
  const cardWidth = Math.min(390, viewport.w - SAFE_MARGIN * 2);
  const measuredHeight = Math.min(cardSize.h || 290, viewport.h - SAFE_MARGIN * 2);

  let topPos = clamp((viewport.h - measuredHeight) / 2, SAFE_MARGIN, Math.max(SAFE_MARGIN, viewport.h - measuredHeight - SAFE_MARGIN));
  let leftPos = clamp((viewport.w - cardWidth) / 2, SAFE_MARGIN, Math.max(SAFE_MARGIN, viewport.w - cardWidth - SAFE_MARGIN));

  if (rect) {
    const spaceBelow = viewport.h - (rect.top + rect.height) - SAFE_MARGIN - GAP;
    const spaceAbove = rect.top - SAFE_MARGIN - GAP;
    const spaceRight = viewport.w - (rect.left + rect.width) - SAFE_MARGIN - GAP;

    // On desktop when highlighting narrow sidebar items, place card neatly to the right
    if (viewport.w >= 768 && rect.left < 270 && rect.width <= 270 && spaceRight >= cardWidth) {
      leftPos = clamp(
        rect.left + rect.width + GAP,
        SAFE_MARGIN,
        Math.max(SAFE_MARGIN, viewport.w - cardWidth - SAFE_MARGIN)
      );
      topPos = clamp(
        rect.top + rect.height / 2 - measuredHeight / 2,
        SAFE_MARGIN,
        Math.max(SAFE_MARGIN, viewport.h - measuredHeight - SAFE_MARGIN)
      );
    } else {
      leftPos = clamp(
        rect.left + rect.width / 2 - cardWidth / 2,
        SAFE_MARGIN,
        Math.max(SAFE_MARGIN, viewport.w - cardWidth - SAFE_MARGIN)
      );

      if (spaceBelow >= measuredHeight) {
        topPos = rect.top + rect.height + GAP;
      } else if (spaceAbove >= measuredHeight) {
        topPos = rect.top - GAP - measuredHeight;
      } else if (spaceBelow >= spaceAbove) {
        topPos = clamp(
          viewport.h - measuredHeight - SAFE_MARGIN,
          SAFE_MARGIN,
          Math.max(SAFE_MARGIN, viewport.h - measuredHeight - SAFE_MARGIN)
        );
      } else {
        topPos = SAFE_MARGIN;
      }
    }
  }

  // Final hard clamp guarantees the entire card stays 100% visible inside the viewport
  topPos = clamp(topPos, SAFE_MARGIN, Math.max(SAFE_MARGIN, viewport.h - measuredHeight - SAFE_MARGIN));
  leftPos = clamp(leftPos, SAFE_MARGIN, Math.max(SAFE_MARGIN, viewport.w - cardWidth - SAFE_MARGIN));

  const placeBadgeBelow = rect ? rect.top < 38 : false;
  const StepIcon = currentStep.icon;

  return createPortal(
    <div
      className="fixed inset-0 z-[180]"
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
          className="fixed z-[181] rounded-2xl bg-transparent cursor-pointer focus:outline-hidden"
          style={{
            boxShadow:
              '0 0 0 9999px rgba(0, 0, 0, 0.72), 0 0 0 3px #16A36A, 0 0 28px rgba(22, 163, 106, 0.7)',
          }}
        >
          {/* Animated pulsing outer ring */}
          <span className="absolute -inset-1.5 rounded-[1.15rem] border-2 border-[#34D399] animate-ping opacity-60 pointer-events-none" />

          {/* Floating "Clique aqui" badge positioned safely inside viewport */}
          <span
            className={`absolute ${
              placeBadgeBelow ? '-bottom-7' : '-top-7'
            } ${
              rect.left + rect.width > viewport.w - 110 ? 'right-0' : 'left-0'
            } inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#16A36A] text-white text-[10px] font-black shadow-lg whitespace-nowrap pointer-events-none animate-bounce`}
          >
            <MousePointerClick className="w-3 h-3" />
            <span>Clique aqui</span>
          </span>
        </motion.button>
      )}

      {/* Floating Instruction Card — NEVER clips off-screen */}
      <AnimatePresence>
        <motion.div
          ref={cardRef}
          key={currentStep.id}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96, pointerEvents: 'none' }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          style={{
            width: cardWidth,
            left: leftPos,
            top: topPos,
            maxHeight: `calc(100dvh - ${SAFE_MARGIN * 2}px)`,
          }}
          className="fixed z-[185] bg-white dark:bg-[#1D2521] border-2 border-[#16A36A]/55 rounded-3xl shadow-2xl p-4 sm:p-5 overflow-y-auto"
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
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer shrink-0"
            >
              <span>Pular</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Dynamic Progress Bars */}
          <div className="flex items-center gap-1 mb-3">
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1 flex-1 rounded-full transition-all duration-300 ${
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
          <div className="flex items-start gap-3 mb-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#16A36A]/25">
              <StepIcon className="w-5 h-5 stroke-[2.3]" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white leading-snug">
                {currentStep.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-gray-600 dark:text-gray-300 leading-relaxed mt-1">
                {currentStep.description}
              </p>
            </div>
          </div>

          {/* Hint Callout */}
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
                className="flex-1 min-w-[8rem] py-2.5 px-4 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-extrabold shadow-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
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
    </div>,
    document.body
  );
};
