import React, { useState } from 'react';
import { 
  HelpCircle, 
  X, 
  CheckCircle2, 
  ShoppingCart, 
  Calculator, 
  AlertTriangle, 
  Sparkles, 
  ChevronDown, 
  ChevronRight, 
  Play, 
  Zap, 
  Star, 
  DollarSign, 
  BookOpen, 
  Check, 
  Smartphone,
  Layers,
  ArrowRight,
  SlidersHorizontal,
  Filter
} from 'lucide-react';
import { soundService } from '../services/audio';

interface FaqGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReplayIntro?: () => void;
}

export const FaqGuideModal: React.FC<FaqGuideModalProps> = ({
  isOpen,
  onClose,
  onReplayIntro,
}) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'faq'>('guide');
  const [selectedStep, setSelectedStep] = useState<number>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const steps = [
    {
      number: '1',
      title: 'Criar e Montar a Lista (Etapa 1)',
      subtitle: 'Prepare tudo em casa antes de sair',
      icon: ShoppingCart,
      color: 'bg-emerald-500',
      description: 'Primeiro você cria e organiza sua lista com calma no Modo Lista, já definindo o limite de gastos com o teclado numérico do próprio app.',
      instructions: [
        'Toque em "+ Criar Nova Lista" ou escolha um modelo pronto (ex: Compras do Mês, Feira, Churrasco).',
        'Dê um nome à sua lista e, se desejar, defina uma Meta de Gastos / Limite Máximo (em R$) usando o teclado numérico do próprio app.',
        'Os preços iniciam limpos para você listar tudo em casa sem preocupação.',
        'Após criar, o app abre a sua lista na Etapa 1 ("Modo Lista") para você adicionar e revisar os itens antes de ir ao mercado.'
      ],
      tip: 'Para voltar para a tela inicial a qualquer momento (de qualquer aba), basta clicar no nome/logo MERCADOPRO no topo do celular ou na barra lateral do computador.'
    },
    {
      number: '2',
      title: 'Favoritos & Cards de Categoria',
      subtitle: 'Categorias compactas e 1 toque para adicionar',
      icon: Star,
      color: 'bg-amber-500',
      description: 'As categorias aparecem como cards compactos e práticos em Produtos, nas Listas e no Modo Supermercado, priorizando sempre onde você já tem favoritos.',
      instructions: [
        'Logo de cara, o app mostra os seus Favoritos e apenas as categorias que já possuem itens favoritados. Toque em "Ver todas" se quiser explorar todas as categorias.',
        'Toque em qualquer card de categoria para abrir a lista de produtos daquela seção e favoritar tocando na estrelinha (⭐) ou adicionar à lista com 1 toque.',
        'Use também a Barra de Adição Rápida digitando o nome do produto (ex: "Arroz", "Leite") para adicionar em segundos.',
        'Sem itens repetidos: se você tentar adicionar um produto que já está na lista, o app avisa ("Esse produto já está na lista!") e permite apenas somar à quantidade existente.'
      ],
      tip: 'Você pode favoritar ou desfavoritar qualquer produto na aba "Produtos", nas Listas ou dentro do próprio Modo Supermercado.'
    },
    {
      number: '3',
      title: 'Modo Supermercado & Filtros (Etapa 2)',
      subtitle: 'Quando estiver no mercado, inicie a compra',
      icon: Filter,
      color: 'bg-blue-500',
      description: 'Quando chegar no supermercado, toque em "Entrar no Modo Supermercado" (ou "2. Compras") para iniciar a compra com foco total, filtros grandes e lixeira em cada item.',
      instructions: [
        'Acima dos itens, toque nos botões grandes de categoria ("Toque em uma categoria para filtrar:" / "Filtrar por categoria:") para exibir somente aquele corredor.',
        'Cada botão mostra o ícone colorido e a quantidade de itens da categoria. Toque em "Limpar" ou "Ver todas" para voltar a exibir a lista completa.',
        'Use os botões de status (como ocultar já comprados) para focar somente no que ainda falta colocar no carrinho.',
        'Mudou de ideia na gôndola? Você pode apagar qualquer item tocando no ícone da lixeira ou adicionar novos usando "+ Adicionar" e os cards de categoria.'
      ],
      tip: 'No Modo Supermercado, a barra inferior fixa mostra em tempo real o total acumulado no carrinho e quanto ainda resta do seu limite.'
    },
    {
      number: '4',
      title: 'Teclado Próprio de Valores & Qtd',
      subtitle: 'Sem subir o teclado do celular!',
      icon: Calculator,
      color: 'bg-teal-500',
      description: 'Sempre que precisar inserir ou editar um valor (preço do item, limite ao criar lista ou ajuste de orçamento), o app abre seu teclado numérico próprio na tela.',
      instructions: [
        'Toque em "+ Inserir preço", no valor de um item ou no campo de limite/orçamento para abrir o teclado numérico interativo do app.',
        'O nome do item ou do campo aparece em destaque no topo para você conferir o que está editando.',
        'Ajuste a Quantidade diretamente com os botões [-] e [+] ou atalhos rápidos (1, 2, 3, etc.).',
        'Digite o valor em centavos progressivos (ex: 50 → R$ 0,50 | 1290 → R$ 12,90) ou use os atalhos (+0,50, +1,00, +2,00, +5,00).',
        'Ao tocar em "Confirmar", o item é marcado no carrinho com confirmação sonora!'
      ],
      tip: 'Como o teclado é próprio do aplicativo, o teclado virtual do aparelho nunca sobe para cobrir os botões ou esconder o total da compra.'
    },
    {
      number: '5',
      title: 'Alertas de Limite de Gastos',
      subtitle: 'Controle financeiro inteligente',
      icon: AlertTriangle,
      color: 'bg-orange-500',
      description: 'O app avisa visualmente e com som quando você estiver perto ou se ultrapassar o teto estipulado.',
      instructions: [
        'Perto do Limite (80% a 99%): surge um banner animado em âmbar informando quanto ainda resta para gastar.',
        'Limite Ultrapassado (> 100%): banner vermelho em destaque com alerta sonoro duplo mostrando o valor excedido.',
        'Barra Inferior Reativa: muda para vermelho pulsante com aviso "Ultrapassou!" para visibilidade imediata.',
        'Previsão no Teclado: antes de confirmar um preço, o teclado já avisa se aquele produto fará a compra passar do limite.'
      ],
      tip: 'Se ainda não definiu um limite, toque em "Ajustar Limite" ou no banner de orçamento a qualquer momento.'
    },
    {
      number: '6',
      title: 'Finalizar no Caixa & Histórico',
      subtitle: 'Conferência e economia registrada',
      icon: CheckCircle2,
      color: 'bg-emerald-600',
      description: 'Feche sua compra no caixa e mantenha todas as compras organizadas no Histórico para consultar ou reutilizar.',
      instructions: [
        'Ao passar no caixa, toque em "Finalizar Compra".',
        'Confira o total somado pelo app e informe o valor real pago no cupom fiscal.',
        'Celebre a conclusão com confetes e som de confirmação!',
        'Sua compra fica salva na aba "Histórico" com data, itens e preços para você consultar ou repetir depois.'
      ],
      tip: 'No Histórico, toque em "Reutilizar Lista" para gerar uma nova lista idêntica em 1 segundo.'
    },
    {
      number: '7',
      title: 'Personalizar, Tamanho das Letras & Redefinir',
      subtitle: 'Deixe o app do seu jeito no Perfil',
      icon: SlidersHorizontal,
      color: 'bg-purple-500',
      description: 'Na aba Perfil você ajusta o visual, o tamanho dos textos para uma leitura confortável, backups e pode redefinir todos os dados quando quiser.',
      instructions: [
        'Tamanho das Letras: em Perfil → "Tamanho das Letras", escolha entre Pequeno, Padrão, Grande ou Extra. A prévia atualiza na hora e a escolha é aplicada e salva automaticamente em todo o app.',
        'Modo Claro/Escuro: alterne pelo ícone de Sol/Lua no topo (celular) ou logo abaixo do logo MERCADOPRO (no computador), ou escolha no Perfil.',
        'Apresentação Animada: toque em "Rever Apresentação Animada" para assistir novamente à abertura com todos os itens flutuantes visíveis na tela.',
        'Redefinir Tudo: em Perfil → Backup, toque em "Redefinir Aplicativo e Apagar Tudo". Uma janela de confirmação perguntará se você realmente deseja apagar perfil, listas, histórico, favoritos e produtos personalizados.'
      ],
      tip: 'Antes de redefinir tudo, você pode salvar um arquivo de segurança clicando em "Baixar Backup Completo (JSON)".'
    }
  ];

  const faqs = [
    {
      q: 'Como volto rapidamente para a tela inicial do app?',
      a: 'Basta clicar ou tocar no nome/logo "MERCADOPRO" no topo da tela (no celular) ou no topo da barra lateral (no computador). Ele sempre leva você de volta para a tela "Início".'
    },
    {
      q: 'Como funcionam os filtros de categoria em Listas e no Modo Supermercado?',
      a: 'Acima dos itens há botões grandes e destacados com o rótulo "Toque em uma categoria para filtrar:" (ou "Filtrar por categoria:"). Cada botão mostra o ícone colorido e quantos itens existem naquela categoria. Toque em uma categoria para filtrar e use "Limpar" ou "Ver todas" para mostrar a lista completa novamente.'
    },
    {
      q: 'Como aumento ou diminuo o tamanho das letras do aplicativo?',
      a: 'Vá até a aba "Perfil" e encontre a seção "Tamanho das Letras". Escolha entre Pequeno, Padrão, Grande ou Extra. Você verá uma prévia na mesma hora, e a mudança é aplicada imediatamente em todas as telas e salva automaticamente.'
    },
    {
      q: 'Por que aparecem só algumas categorias de favoritos primeiro?',
      a: 'Para ficar mais prático e rápido, o app exibe logo de cara os seus Favoritos e apenas as categorias que já possuem itens favoritados. Se quiser ver todas as categorias para adicionar novos produtos ou favoritos, toque em "Ver todas".'
    },
    {
      q: 'Como faço para favoritar ou adicionar itens pelos cards de categoria?',
      a: 'Em "Produtos", em "Minhas Listas" ou no "Modo Supermercado", toque em um card compacto de categoria para expandir a lista de itens. Dali você pode tocar na estrelinha (⭐) para favoritar ou tocar no item para adicioná-lo com 1 toque.'
    },
    {
      q: 'O app deixa adicionar o mesmo produto repetido na lista?',
      a: 'Não. Para manter sua lista limpa e sem duplicidades, se você tentar adicionar um produto que já está na lista, o app mostra o aviso "Esse produto já está na lista!" e oferece a opção de somar a quantidade ao item existente.'
    },
    {
      q: 'Por que o teclado próprio do app aparece sempre que coloco um valor?',
      a: 'Sempre que você informa um preço ou limite de gastos (inclusive na hora de criar uma lista), o MercadoPro abre seu teclado numérico na própria tela. Assim, o teclado virtual do aparelho não cobre a visão nem atrapalha o preenchimento.'
    },
    {
      q: 'Qual a diferença entre Modo Lista e Modo Supermercado?',
      a: 'É um fluxo simples em 2 etapas: primeiro você cria e monta sua lista com calma no Modo Lista (Etapa 1). Depois, quando chegar ao supermercado, toca em "Entrar no Modo Supermercado" / "2. Compras" (Etapa 2) para marcar itens, inserir preços, filtrar corredores e apagar itens que não quiser levar.'
    },
    {
      q: 'Como funciona o botão "Redefinir Aplicativo e Apagar Tudo" no Perfil?',
      a: 'Ele limpa todos os dados salvos no aparelho: nome, e-mail, foto/avatar do perfil, todas as listas, histórico de compras, favoritos e produtos personalizados. Por segurança, ao clicar ele abre uma janela pedindo sua confirmação antes de apagar qualquer informação.'
    },
    {
      q: 'Onde encontro o botão Guia & FAQ e o botão de tema no computador?',
      a: 'No computador (PC), os botões "Guia & FAQ" e de alternar entre Modo Claro/Escuro ficam organizados logo abaixo do logo "MERCADOPRO" na barra lateral esquerda. No celular, eles ficam no cabeçalho superior.'
    },
    {
      q: 'Como rever a apresentação animada de entrada?',
      a: 'Você pode clicar em "Rever Apresentação Inicial" no rodapé deste guia ou em "Rever Apresentação Animada" dentro da aba "Perfil", onde todos os itens flutuantes ficam visíveis na tela.'
    },
    {
      q: 'O aplicativo funciona sem sinal de internet (offline)?',
      a: 'Sim! O MercadoPro foi feito com tecnologia PWA offline-first. Você pode usar dentro de supermercados sem sinal 4G/Wi-Fi que todos os itens, preços, favoritos e contas continuam funcionando e salvos no seu aparelho.'
    },
    {
      q: 'Como compartilho minha lista com meu parceiro(a) ou família?',
      a: 'Dentro do detalhe da lista, toque em "Compartilhar". Você pode enviar um convite pelo WhatsApp ou passar o código da lista para combinar as compras juntos.'
    },
    {
      q: 'Como defino ou altero o limite de gastos de uma compra?',
      a: 'Você pode definir o limite ao criar a lista ou alterá-lo depois no Modo Supermercado e no Detalhe da Lista tocando em "Ajustar Limite" ou no banner de orçamento. O teclado numérico do app abrirá para você digitar o novo valor em reais.'
    }
  ];

  const currentStep = steps[selectedStep];
  const StepIcon = currentStep.icon;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-2xl bg-white dark:bg-[#1D2521] rounded-3xl sm:rounded-4xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header with Title and Tab Switcher */}
        <div className="p-5 sm:p-6 pb-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#16A36A] to-[#21B77A] text-white flex items-center justify-center shadow-md shadow-[#16A36A]/20">
                <HelpCircle className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white leading-tight">
                  Guia do Usuário & FAQ
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Aprenda a dominar todas as funções do MercadoPro
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-200/60 dark:hover:bg-gray-800 transition"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toggle between Step-by-Step Guide and FAQ */}
          <div className="flex items-center bg-gray-200/70 dark:bg-gray-800 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'guide'
                  ? 'bg-white dark:bg-[#1D2521] text-[#16A36A] dark:text-[#21B77A] shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Passo a Passo Completo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('faq')}
              className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'faq'
                  ? 'bg-white dark:bg-[#1D2521] text-[#16A36A] dark:text-[#21B77A] shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Perguntas Frequentes (FAQ)</span>
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {activeTab === 'guide' && (
            <div>
              {/* Horizontal Step Navigation Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none mb-4">
                {steps.map((st, idx) => (
                  <button
                    key={st.number}
                    type="button"
                    onClick={() => setSelectedStep(idx)}
                    className={`px-3 py-2 rounded-2xl text-xs font-bold shrink-0 flex items-center gap-2 transition active:scale-95 ${
                      selectedStep === idx
                        ? 'bg-[#16A36A] text-white shadow-md shadow-[#16A36A]/20'
                        : 'bg-gray-100 dark:bg-gray-800/80 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                      selectedStep === idx ? 'bg-white text-[#16A36A]' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}>
                      {st.number}
                    </span>
                    <span>{st.title}</span>
                  </button>
                ))}
              </div>

              {/* Active Step Detailed Card */}
              <div className="bg-gray-50/70 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-800 rounded-3xl p-5 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl ${currentStep.color} text-white flex items-center justify-center shadow-md`}>
                    <StepIcon className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black tracking-wider text-[#16A36A] dark:text-[#21B77A] uppercase">
                      Passo {currentStep.number} de {steps.length} • {currentStep.subtitle}
                    </span>
                    <h4 className="text-lg font-black text-gray-900 dark:text-white leading-tight">
                      {currentStep.title}
                    </h4>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-medium">
                  {currentStep.description}
                </p>

                {/* Numbered Instruction Items */}
                <div className="space-y-2 pt-1">
                  {currentStep.instructions.map((inst, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 text-xs text-gray-800 dark:text-gray-200 font-medium">
                      <span className="w-5 h-5 rounded-lg bg-[#16A36A]/10 text-[#16A36A] dark:text-[#21B77A] font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{inst}</span>
                    </div>
                  ))}
                </div>

                {/* Practical Tip Callout */}
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="font-semibold leading-relaxed">{currentStep.tip}</span>
                </div>

                {/* Next / Prev Controls */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={selectedStep === 0}
                    onClick={() => setSelectedStep(prev => Math.max(0, prev - 1))}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none transition"
                  >
                    ← Passo Anterior
                  </button>

                  {selectedStep < steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setSelectedStep(prev => prev + 1)}
                      className="px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold transition active:scale-95 flex items-center gap-1.5 shadow-xs"
                    >
                      <span>Próximo Passo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128958] text-white text-xs font-bold transition active:scale-95 flex items-center gap-1.5 shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Entendi Tudo!</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="space-y-3">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                Dúvidas mais comuns sobre o funcionamento do aplicativo:
              </p>

              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="border border-gray-100 dark:border-gray-800 rounded-2xl bg-white dark:bg-[#1D2521] overflow-hidden shadow-2xs transition"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full p-4 text-left flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-gray-900 dark:text-white hover:text-[#16A36A] transition"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 text-xs text-gray-600 dark:text-gray-300 leading-relaxed border-t border-gray-50 dark:border-gray-800/60 animate-in fade-in">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer with Replay Intro & Close */}
        <div className="p-4 sm:p-5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/30 flex items-center justify-between gap-3">
          {onReplayIntro && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayIntro();
              }}
              className="text-xs font-bold text-gray-600 dark:text-gray-300 hover:text-[#16A36A] flex items-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Rever Apresentação Inicial</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128958] active:scale-95 text-white font-bold text-xs sm:text-sm shadow-xs transition ml-auto"
          >
            Fechar Guia
          </button>
        </div>
      </div>
    </div>
  );
};
