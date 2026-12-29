export interface PresetAvatar {
  id: string;
  name: string;
  emoji: string;
  bgGradient: string;
  borderColor: string;
  animationClass: string;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  {
    id: 'avatar_cart',
    name: 'Carrinho Pro',
    emoji: '🛒',
    bgGradient: 'from-emerald-500 to-teal-600',
    borderColor: '#16A36A',
    animationClass: 'hover:scale-110 hover:-rotate-3 transition-transform duration-300'
  },
  {
    id: 'avatar_avocado',
    name: 'Abacate Zen',
    emoji: '🥑',
    bgGradient: 'from-green-500 to-lime-600',
    borderColor: '#22c55e',
    animationClass: 'hover:scale-110 hover:rotate-6 transition-transform duration-300'
  },
  {
    id: 'avatar_apple',
    name: 'Maçã Fresca',
    emoji: '🍎',
    bgGradient: 'from-rose-500 to-red-600',
    borderColor: '#ef4444',
    animationClass: 'hover:scale-110 hover:-rotate-6 transition-transform duration-300'
  },
  {
    id: 'avatar_watermelon',
    name: 'Melancia',
    emoji: '🍉',
    bgGradient: 'from-red-400 to-emerald-600',
    borderColor: '#10b981',
    animationClass: 'hover:scale-110 hover:rotate-3 transition-transform duration-300'
  },
  {
    id: 'avatar_croissant',
    name: 'Padeiro',
    emoji: '🥐',
    bgGradient: 'from-amber-400 to-orange-500',
    borderColor: '#f59e0b',
    animationClass: 'hover:scale-110 hover:-rotate-3 transition-transform duration-300'
  },
  {
    id: 'avatar_coffee',
    name: 'Café Forte',
    emoji: '☕',
    bgGradient: 'from-amber-700 to-yellow-900',
    borderColor: '#78350f',
    animationClass: 'hover:scale-110 hover:rotate-6 transition-transform duration-300'
  },
  {
    id: 'avatar_cheese',
    name: 'Queijo Minas',
    emoji: '🧀',
    bgGradient: 'from-amber-300 to-yellow-500',
    borderColor: '#eab308',
    animationClass: 'hover:scale-110 hover:-rotate-6 transition-transform duration-300'
  },
  {
    id: 'avatar_bbq',
    name: 'Churrasqueiro',
    emoji: '🥩',
    bgGradient: 'from-red-600 to-orange-700',
    borderColor: '#dc2626',
    animationClass: 'hover:scale-110 hover:rotate-3 transition-transform duration-300'
  },
  {
    id: 'avatar_cat',
    name: 'Gatinho Pet',
    emoji: '🐱',
    bgGradient: 'from-purple-500 to-indigo-600',
    borderColor: '#8b5cf6',
    animationClass: 'hover:scale-110 hover:rotate-6 transition-transform duration-300'
  },
  {
    id: 'avatar_dog',
    name: 'Doguinho',
    emoji: '🐶',
    bgGradient: 'from-amber-500 to-amber-700',
    borderColor: '#d97706',
    animationClass: 'hover:scale-110 hover:-rotate-6 transition-transform duration-300'
  },
  {
    id: 'avatar_star',
    name: 'Estrela',
    emoji: '⭐',
    bgGradient: 'from-yellow-400 to-amber-500',
    borderColor: '#f59e0b',
    animationClass: 'hover:scale-110 hover:rotate-12 transition-transform duration-300'
  },
  {
    id: 'avatar_user',
    name: 'Perfil Pessoal',
    emoji: '👤',
    bgGradient: 'from-slate-500 to-slate-700',
    borderColor: '#64748b',
    animationClass: 'hover:scale-110 transition-transform duration-300'
  }
];

export function getPresetAvatar(id: string): PresetAvatar {
  const found = PRESET_AVATARS.find(a => a.id === id);
  return found || PRESET_AVATARS[0];
}
