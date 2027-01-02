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
  Filter,
  BarChart3,
  ShieldCheck,
  WifiOff,
  Users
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
      tip: 'Para voltar para a tela inicial a qualquer momento, toque no logo MERCADOPRO. Quando você tiver várias listas abertas, todas aparecem organizadas em grade na tela Início para você escolher.'
    },
    {
      number: '2',
      title: 'Adicionar Produto em Tela Cheia (+)',
      subtitle: 'Escolha em qual lista salvar o item',
      icon: Star,
      color: 'bg-amber-500',
      description: 'Tocar no botão "+" abre a tela cheia de adicionar produtos com busca rápida, categorias e aviso inteligente de itens repetidos.',
      instructions: [
        'Mais de uma lista aberta? Logo no topo aparece "Adicionar em qual lista?" para você escolher exatamente onde o produto será salvo.',
        'Os seus Favoritos e categorias com itens favoritados aparecem primeiro para agilizar. Toque em "Ver todas" se quiser explorar o restante.',
        'Toque na estrelinha (⭐) para favoritar qualquer produto ou clique para adicionar com 1 toque.',
        'Aviso de repetido: se o produto já estiver na lista, o app avisa na tela e pergunta se você quer somar mais (e quantos). Em listas compartilhadas, alerta com som que outra pessoa já colocou o item!'
      ],
      tip: 'Você também pode usar os cards de categoria dentro de "Produtos", nas Listas ou no próprio Modo Supermercado.'
    },
    {
      number: '3',
      title: 'Modo Supermercado & Filtros (Etapa 2)',
      subtitle: 'Quando estiver no mercado, inicie a compra',
      icon: Filter,
      color: 'bg-blue-500',
      description: 'Quando chegar no supermercado, toque em "Ir às Compras" (ou "2. Compras") para iniciar com foco total, filtros grandes e lixeira em cada item.',
      instructions: [
        'Acima dos itens, toque nos botões grandes de categoria para exibir somente aquele corredor.',
        'Cada botão mostra o ícone colorido e a quantidade de itens da categoria. Toque em "Limpar" ou "Ver todas" para voltar a exibir a lista completa.',
        'Use os botões de status (como ocultar já comprados) para focar somente no que ainda falta colocar no carrinho.',
        'Mudou de ideia na gôndola? Apague qualquer item tocando no ícone da lixeira ou adicione novos usando o botão "+" em tela cheia.'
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
      title: 'Listas Compartilhadas & Convite por @usuario',
      subtitle: 'Convide direto sem precisar ler QR Code',
      icon: ShieldCheck,
      color: 'bg-emerald-600',
      description: 'Compartilhe listas em tempo real digitando o @usuario da pessoa, escolhendo um contato salvo ou usando código/QR Code.',
      instructions: [
        'Dentro de uma lista, toque em "Compartilhar" e digite o @usuario (ex: @maria) para enviar o convite direto no app.',
        'Quem recebe o convite vê um alerta na hora na tela e entra na lista com 1 toque — sem precisar escanear QR Code.',
        'Após convidar alguém novo, você já pode tocar em "Salvar como amigo ou familiar" para guardar o parentesco.',
        'Se outra pessoa já adicionou um item na lista compartilhada, você recebe alerta com som. E somente quem criou a lista pode apagá-la inteira.'
      ],
      tip: 'Os avisos gerais enviados pelo administrador também chegam em tempo real na tela e nas notificações do sistema quando permitido.'
    },
    {
      number: '6',
      title: 'Amigos & Família por Parentesco',
      subtitle: 'Aba principal para sua rede de compras',
      icon: Users,
      color: 'bg-rose-500',
      description: 'A aba "Amigos & Família" agora fica direto na barra principal do app para você organizar quem divide as compras com você.',
      instructions: [
        'Toque em "Amigos" (no celular) ou "Amigos & Família" (no computador) para abrir o ambiente completo com resumo por grupo.',
        'Toque em "+ Adicionar Contato", busque pelo @usuario e escolha o parentesco ou relação: Casal (esposa, marido, namorada(o), noiva(o)), Família (mãe, pai, filho(a), irmão(ã), avós, netos, tios, primos, sobrinhos, sogros, cunhados, nora, genro, padrasto, madrasta, enteado(a)), Amigos (amigo(a), melhor amigo(a), colega de casa/trabalho, vizinho(a)) ou Outro personalizado.',
        'Use a busca e os filtros por grupo para encontrar qualquer contato rapidamente.',
        'Toque em "Convidar" em qualquer contato salvo para enviar um convite direto (se houver várias listas abertas, você escolhe em qual convidar).'
      ],
      tip: 'Nos convites recebidos e na lista de participantes, o app mostra automaticamente a etiqueta de parentesco de quem já estiver salvo.'
    },
    {
      number: '7',
      title: 'Histórico com Variação & Gráficos',
      subtitle: 'Acompanhe gastos por Semana, Mês ou Ano',
      icon: BarChart3,
      color: 'bg-indigo-500',
      description: 'Feche sua compra no caixa e acompanhe facilmente se você gastou mais ou menos ao longo do tempo.',
      instructions: [
        'Ao passar no caixa, toque em "Finalizar Compra", confira o total e informe o valor real pago no cupom.',
        'Na aba "Histórico", veja o gráfico de evolução e filtre rapidamente por Semana, Mês ou Ano.',
        'Compare a variação percentual entre períodos de forma clara e fácil de entender.',
        'Toque em "Reutilizar Lista" em qualquer compra antiga para criar uma nova lista igual em 1 segundo.'
      ],
      tip: 'Todas as compras finalizadas ficam salvas no aparelho e sincronizadas com a sua conta.'
    },
    {
      number: '8',
      title: 'Meu Perfil & Configurações Separados',
      subtitle: 'Mais organização para personalizar o app',
      icon: SlidersHorizontal,
      color: 'bg-purple-500',
      description: 'Agora Meu Perfil e Configurações ficam em telas separadas (com abas rápidas no topo) para deixar tudo mais simples e organizado.',
      instructions: [
        'Meu Perfil: altere nome, foto ou avatar animado, confira dados da sua conta, atalho rápido para Amigos & Família e troca de senha. Ao sair da conta, todos os dados são limpos e volta sempre para a tela de login.',
        'Modo Claro/Escuro: o app abre sempre no modo claro por padrão. Se você escolher o modo escuro, ele fica salvo até você mudar novamente.',
        'Configurações: ajuste Tamanho das Letras (Pequeno, Padrão, Grande ou Extra), temas de som, notificações na tela de bloqueio, alertas de orçamento e backup (JSON).',
        'Modo Offline: após entrar uma vez com internet, o app funciona com ou sem sinal — tudo salva no aparelho e sobe sozinho quando a internet voltar.'
      ],
      tip: 'Antes de redefinir tudo ou limpar dados, você pode baixar um arquivo de segurança em Configurações → Backup.'
    },
    {
      number: '9',
      title: 'Funciona Com ou Sem Internet',
      subtitle: 'Tecnologia PWA offline reforçada',
      icon: WifiOff,
      color: 'bg-amber-600',
      description: 'O MercadoPro guarda os arquivos do app, listas e contatos diretamente no aparelho para você nunca ficar na mão dentro do supermercado.',
      instructions: [
        'Após abrir e entrar na sua conta uma vez com internet, você pode usar listas, preços, Amigos & Família, Modo Supermercado e histórico mesmo sem sinal 4G/Wi-Fi.',
        'Um aviso discreto no topo indica quando você está sem internet e confirma quando a conexão volta.',
        'Todas as alterações feitas offline são sincronizadas automaticamente com a nuvem assim que o sinal retornar.',
        'Apenas criar conta nova, fazer o primeiro login ou buscar/enviar convite pelo @usuario exige conexão com a internet.'
      ],
      tip: 'Para abrir ainda mais rápido e usar como aplicativo nativo, instale o MercadoPro na tela inicial do seu celular.'
    }
  ];

  const faqs = [
    {
      q: 'Onde encontro e organizo meus Amigos & Família?',
      a: 'A seção "Amigos & Família" fica direto na barra principal do aplicativo (aba "Amigos" no celular e "Amigos & Família" no menu lateral do computador). Lá você vê o resumo por grupo, busca contatos, filtra por Casal, Família, Amigos ou Outros e convida para listas com 1 toque.'
    },
    {
      q: 'Quais parentescos e relações posso definir ao salvar um contato?',
      a: 'Você pode escolher entre Casal (esposa, marido, namorada, namorado, noiva, noivo, companheira, companheiro), Família (mãe, pai, filha, filho, irmã, irmão, avó, avô, neta, neto, tia, tio, prima, primo, sobrinha, sobrinho, sogra, sogro, cunhada, cunhado, nora, genro, madrasta, padrasto, enteada, enteado e outro familiar), Amigos (melhor amigo(a), amigo, amiga, colega de casa, vizinho(a), colega de trabalho) ou Outro com nome personalizado.'
    },
    {
      q: 'Como convidar alguém direto pelo @usuario sem QR Code?',
      a: 'Abra uma lista compartilhada e toque em "Compartilhar" → digite o @usuario (ex: @maria) → toque em "Enviar". A pessoa recebe o convite na hora dentro do app e entra com 1 toque. Se ela já estiver salva em Amigos & Família, basta tocar no chip dela para convidar!'
    },
    {
      q: 'Como funciona o botão "+" quando tenho mais de uma lista aberta?',
      a: 'O botão "+" abre a tela cheia de adicionar produtos. Se você tiver duas ou mais listas abertas ao mesmo tempo, aparece o seletor "Adicionar em qual lista?" logo no topo para você escolher exatamente em qual lista deseja salvar o produto.'
    },
    {
      q: 'Onde vejo todas as minhas listas na tela inicial?',
      a: 'Quando houver mais de uma lista em andamento, a tela "Início" exibe automaticamente todas elas organizadas em grade com progresso, valor previsto e botões rápidos para "Abrir Lista" ou "Ir às Compras".'
    },
    {
      q: 'O app avisa se alguém já adicionou o mesmo produto?',
      a: 'Sim! Se você tentar colocar um item que já está na lista, o app avisa na tela e pergunta se deseja somar mais unidades (e quantas). Se a lista for compartilhada, aparece um alerta com som avisando que outra pessoa já adicionou esse item.'
    },
    {
      q: 'Por que não consigo apagar uma lista compartilhada?',
      a: 'Por segurança, somente quem criou a lista compartilhada pode apagá-la por completo. Se você for participante e tentar excluir, o app exibe um alerta explicando que apenas o criador tem essa permissão.'
    },
    {
      q: 'O aplicativo funciona com ou sem internet (offline)?',
      a: 'Sim! Após entrar na sua conta uma vez com internet, o app salva os arquivos, listas, preços, favoritos e histórico no aparelho. Você pode usar normalmente no supermercado sem sinal; tudo sincroniza automaticamente quando a internet voltar. Apenas o primeiro login ou criação de conta exige conexão.'
    },
    {
      q: 'O app abre no modo claro ou escuro por padrão?',
      a: 'Por padrão o MercadoPro abre sempre no modo claro. Se você mudar para o modo escuro (pelo ícone de Sol/Lua ou em Configurações), essa preferência fica salva e permanece assim até você alterar novamente.'
    },
    {
      q: 'Onde ficaram as Configurações depois que foram separadas do Perfil?',
      a: 'Em "Meu Perfil" ficam nome, foto/avatar, conta e senha. Em "Configurações" (acessível pelo botão no topo do Perfil ou no menu lateral do computador) ficam tema claro/escuro, tamanho das letras, sons, notificações, ajuda/FAQ e backup.'
    },
    {
      q: 'Como acompanhar meus gastos por semana, mês ou ano?',
      a: 'Abra a aba "Histórico". Lá você encontra gráficos completos da evolução dos seus gastos com botões para filtrar por Semana, Mês ou Ano e ver facilmente a variação de quanto foi gasto.'
    },
    {
      q: 'O que acontece quando eu saio da conta (deslogar)?',
      a: 'Para sua privacidade e organização, ao sair da conta todos os dados locais da sessão ficam limpos e o app volta sempre direto para a tela de login (com a aba "Criar Conta" separada se quiser cadastrar outro usuário). As 10 primeiras contas são totalmente grátis!'
    },
    {
      q: 'Como funcionam os avisos do administrador e notificações?',
      a: 'Avisos gerais do administrador aparecem em tempo real dentro do app (mesmo antes do login) e, quando você permite notificações no aparelho, também chegam com alerta na tela de bloqueio enquanto o app estiver aberto ou em segundo plano.'
    },
    {
      q: 'Como volto rapidamente para a tela inicial do app?',
      a: 'Basta clicar ou tocar no nome/logo "MERCADOPRO" no topo da tela (no celular) ou no topo da barra lateral (no computador). Ele sempre leva você de volta para a tela "Início".'
    },
    {
      q: 'Como aumento ou diminuo o tamanho das letras do aplicativo?',
      a: 'Abra "Configurações" e encontre a seção "Tamanho das Letras". Escolha entre Pequeno, Padrão, Grande ou Extra com prévia na hora e salvamento automático.'
    },
    {
      q: 'Como funciona o teclado próprio de valores?',
      a: 'Sempre que você informa um preço ou limite de gastos, o MercadoPro abre seu teclado numérico na própria tela. Assim, o teclado virtual do celular não cobre os botões nem esconde o total da compra.'
    },
    {
      q: 'Como rever a apresentação animada de entrada?',
      a: 'Você pode clicar em "Rever Apresentação Inicial" no rodapé deste guia ou dentro de "Configurações", onde todos os itens flutuantes aparecem novamente.'
    }
  ];

  const currentStep = steps[selectedStep];
  const StepIcon = currentStep.icon;

  return (
    <div 
      className="fixed inset-0 z-[140] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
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
