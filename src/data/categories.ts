import { CategoryDefinition } from '../types';

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'hortifruti',
    name: 'Hortifruti',
    iconName: 'Apple',
    color: '#16A36A',
    order: 1,
    subcategories: ['Frutas', 'Verduras', 'Legumes', 'Temperos']
  },
  {
    id: 'carnes_bovinas',
    name: 'Carnes Bovinas',
    iconName: 'Beef',
    color: '#B91C1C',
    order: 2,
    subcategories: ['Cortes Nobres', 'Cortes Tradicionais', 'Carnes Moídas e Picadas']
  },
  {
    id: 'carnes_suinas',
    name: 'Carnes Suínas',
    iconName: 'Ham',
    color: '#D97706',
    order: 3,
    subcategories: ['Lombos e Costelas', 'Bacon e Linguiça', 'Miúdos e Cortes']
  },
  {
    id: 'frango_aves',
    name: 'Frango e Aves',
    iconName: 'Drumstick',
    color: '#EA580C',
    order: 4,
    subcategories: ['Frango Inteiro e Peito', 'Cortes e Miúdos', 'Aves Especiais']
  },
  {
    id: 'peixes_frutos_mar',
    name: 'Peixes e Frutos do Mar',
    iconName: 'Fish',
    color: '#0284C7',
    order: 5,
    subcategories: ['Peixes Frescos', 'Peixes Congelados', 'Frutos do Mar']
  },
  {
    id: 'frios_laticinios',
    name: 'Frios e Laticínios',
    iconName: 'Milk',
    color: '#3B82F6',
    order: 6,
    subcategories: ['Leites', 'Queijos', 'Manteigas e Requeijão', 'Iogurtes', 'Frios e Embutidos']
  },
  {
    id: 'padaria_confeitaria',
    name: 'Padaria e Confeitaria',
    iconName: 'Croissant',
    color: '#D97706',
    order: 7,
    subcategories: ['Pães', 'Doces e Bolos', 'Torradas e Massas']
  },
  {
    id: 'mercearia',
    name: 'Mercearia',
    iconName: 'Wheat',
    color: '#CA8A04',
    order: 8,
    subcategories: ['Grãos e Cereais', 'Massas', 'Farinhas e Grãos', 'Óleos e Condimentos Básicos']
  },
  {
    id: 'cafe_chas',
    name: 'Café e Chás',
    iconName: 'Coffee',
    color: '#78350F',
    order: 9,
    subcategories: ['Cafés', 'Chás', 'Achocolatados e Solúveis']
  },
  {
    id: 'bebidas',
    name: 'Bebidas',
    iconName: 'CupSoda',
    color: '#06B6D4',
    order: 10,
    subcategories: ['Águas', 'Sucos', 'Refrigerantes', 'Energéticos e Isotônicos']
  },
  {
    id: 'congelados',
    name: 'Congelados',
    iconName: 'Snowflake',
    color: '#0284C7',
    order: 11,
    subcategories: ['Pratos Prontos', 'Sobremesas e Sorvetes', 'Vegetais Congelados']
  },
  {
    id: 'enlatados_conservas',
    name: 'Enlatados e Conservas',
    iconName: 'Package',
    color: '#65A30D',
    order: 12,
    subcategories: ['Conservas', 'Extratos e Molhos', 'Peixes Enlatados']
  },
  {
    id: 'molhos_condimentos',
    name: 'Molhos e Condimentos',
    iconName: 'Sparkles',
    color: '#DC2626',
    order: 13,
    subcategories: ['Molhos de Mesa', 'Temperos e Ervas', 'Especiarias']
  },
  {
    id: 'doces_chocolates',
    name: 'Doces e Chocolates',
    iconName: 'Cookie',
    color: '#EC4899',
    order: 14,
    subcategories: ['Chocolates', 'Guloseimas', 'Geleias e Doces de Colher']
  },
  {
    id: 'snacks',
    name: 'Snacks',
    iconName: 'Popcorn',
    color: '#F59E0B',
    order: 15,
    subcategories: ['Salgadinhos e Chips', 'Castanhas e Amendoins', 'Biscoitos Salgados']
  },
  {
    id: 'limpeza_domestica',
    name: 'Limpeza Doméstica',
    iconName: 'Sparkle',
    color: '#0D9488',
    order: 16,
    subcategories: ['Lavanderia', 'Cozinha e Louça', 'Geral e Banheiro', 'Acessórios de Limpeza']
  },
  {
    id: 'higiene_pessoal',
    name: 'Higiene Pessoal',
    iconName: 'Smile',
    color: '#8B5CF6',
    order: 17,
    subcategories: ['Banho e Cabelo', 'Higiene Bucal', 'Cuidados Corporais']
  },
  {
    id: 'bebes',
    name: 'Bebês',
    iconName: 'Baby',
    color: '#F472B6',
    order: 18,
    subcategories: ['Fraldas e Toalhas', 'Higiene Infantil', 'Alimentação']
  },
  {
    id: 'pet_shop',
    name: 'Pet Shop',
    iconName: 'Dog',
    color: '#10B981',
    order: 19,
    subcategories: ['Alimentação Pet', 'Higiene e Conforto', 'Acessórios']
  },
  {
    id: 'descartaveis_utilidades',
    name: 'Descartáveis e Utilidades',
    iconName: 'Utensils',
    color: '#64748B',
    order: 20,
    subcategories: ['Descartáveis', 'Embalagens e Filmes', 'Utilidades Domésticas']
  },
  {
    id: 'outros',
    name: 'Outros',
    iconName: 'MoreHorizontal',
    color: '#6B7280',
    order: 21,
    subcategories: ['Diversos']
  }
];

const CUSTOM_CATEGORIES_KEY = 'mercadopro_custom_categories_v1';

export const CUSTOM_CATEGORY_COLORS = [
  '#16A36A',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#F59E0B',
  '#EF4444',
  '#0D9488',
  '#6366F1',
];

export const CUSTOM_CATEGORY_ICONS = [
  'ShoppingBag',
  'Package',
  'Sparkles',
  'Apple',
  'Beef',
  'Milk',
  'Coffee',
  'Cookie',
  'Utensils',
  'Smile',
  'Baby',
  'Dog',
];

const categoryListeners: Set<() => void> = new Set();

function notifyCategoryListeners() {
  categoryListeners.forEach(fn => {
    try { fn(); } catch { /* ignore */ }
  });
}

export function subscribeCategories(listener: () => void): () => void {
  categoryListeners.add(listener);
  return () => {
    categoryListeners.delete(listener);
  };
}

export function getCustomCategories(): CategoryDefinition[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomCategories(custom: CategoryDefinition[]): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(custom));
    }
  } catch {
    // Ignore storage errors
  }
  notifyCategoryListeners();
}

export function addCustomCategory(
  name: string,
  color: string = '#16A36A',
  iconName: string = 'ShoppingBag'
): CategoryDefinition {
  const cleanName = name.trim().slice(0, 40);
  const existing = getAllCategories().find(
    c => c.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) return existing;

  const slug = cleanName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const newCat: CategoryDefinition = {
    id: `cat_${slug || 'custom'}_${Date.now().toString(36)}`,
    name: cleanName,
    iconName,
    color,
    order: 50,
    subcategories: ['Personalizado'],
  };

  const current = getCustomCategories();
  saveCustomCategories([...current, newCat]);
  return newCat;
}

export function deleteCustomCategory(categoryId: string): boolean {
  const current = getCustomCategories();
  const next = current.filter(c => c.id !== categoryId);
  if (next.length === current.length) return false;
  saveCustomCategories(next);
  return true;
}

export function getAllCategories(): CategoryDefinition[] {
  const merged = [...CATEGORIES, ...getCustomCategories()];
  return merged.sort((a, b) => {
    if (a.id === 'outros') return 1;
    if (b.id === 'outros') return -1;
    return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
  });
}

export function getCategoryById(id: string): CategoryDefinition {
  const found =
    CATEGORIES.find(c => c.id === id) ||
    getCustomCategories().find(c => c.id === id);
  if (found) return found;
  return {
    id: 'outros',
    name: id || 'Outros',
    iconName: 'MoreHorizontal',
    color: '#6B7280',
    order: 99,
    subcategories: ['Geral']
  };
}
