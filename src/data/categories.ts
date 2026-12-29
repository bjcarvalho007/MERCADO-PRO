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

export function getCategoryById(id: string): CategoryDefinition {
  const found = CATEGORIES.find(c => c.id === id);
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
