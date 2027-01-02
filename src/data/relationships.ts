import { ContactGroup, ContactRelationship, SavedContact } from '../types';

export interface RelationshipOption {
  id: ContactRelationship;
  label: string;
  group: ContactGroup;
  badgeClass: string;
}

export interface RelationshipGroupMeta {
  id: ContactGroup;
  label: string;
  shortLabel: string;
  description: string;
  accentClass: string;
  pillClass: string;
}

export const RELATIONSHIP_GROUPS: RelationshipGroupMeta[] = [
  {
    id: 'parceiro',
    label: 'Casal & Parceiro(a)',
    shortLabel: 'Casal',
    description: 'Esposa, marido, namorada(o), noiva(o)...',
    accentClass: 'text-rose-600 dark:text-rose-400',
    pillClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
  },
  {
    id: 'familia',
    label: 'Família',
    shortLabel: 'Família',
    description: 'Pais, filhos, irmãos, avós, tios, sogros...',
    accentClass: 'text-[#16A36A] dark:text-[#21B77A]',
    pillClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  {
    id: 'amigos',
    label: 'Amigos & Convivência',
    shortLabel: 'Amigos',
    description: 'Amigos, colegas de casa, vizinhos, trabalho...',
    accentClass: 'text-blue-600 dark:text-blue-400',
    pillClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25',
  },
  {
    id: 'outros',
    label: 'Outros',
    shortLabel: 'Outros',
    description: 'Defina qualquer outro vínculo personalizado',
    accentClass: 'text-amber-600 dark:text-amber-400',
    pillClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
];

const ROSE = 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25';
const EMERALD = 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
const BLUE = 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25';
const AMBER = 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25';

export const RELATIONSHIP_OPTIONS: RelationshipOption[] = [
  // Casal & Parceiro(a)
  { id: 'esposa', label: 'Esposa', group: 'parceiro', badgeClass: ROSE },
  { id: 'marido', label: 'Marido', group: 'parceiro', badgeClass: ROSE },
  { id: 'namorada', label: 'Namorada', group: 'parceiro', badgeClass: ROSE },
  { id: 'namorado', label: 'Namorado', group: 'parceiro', badgeClass: ROSE },
  { id: 'noiva', label: 'Noiva', group: 'parceiro', badgeClass: ROSE },
  { id: 'noivo', label: 'Noivo', group: 'parceiro', badgeClass: ROSE },
  { id: 'companheira', label: 'Companheira', group: 'parceiro', badgeClass: ROSE },
  { id: 'companheiro', label: 'Companheiro', group: 'parceiro', badgeClass: ROSE },

  // Família
  { id: 'mae', label: 'Mãe', group: 'familia', badgeClass: EMERALD },
  { id: 'pai', label: 'Pai', group: 'familia', badgeClass: EMERALD },
  { id: 'filha', label: 'Filha', group: 'familia', badgeClass: EMERALD },
  { id: 'filho', label: 'Filho', group: 'familia', badgeClass: EMERALD },
  { id: 'irma', label: 'Irmã', group: 'familia', badgeClass: EMERALD },
  { id: 'irmao', label: 'Irmão', group: 'familia', badgeClass: EMERALD },
  { id: 'avo_f', label: 'Avó', group: 'familia', badgeClass: EMERALD },
  { id: 'avo_m', label: 'Avô', group: 'familia', badgeClass: EMERALD },
  { id: 'neta', label: 'Neta', group: 'familia', badgeClass: EMERALD },
  { id: 'neto', label: 'Neto', group: 'familia', badgeClass: EMERALD },
  { id: 'tia', label: 'Tia', group: 'familia', badgeClass: EMERALD },
  { id: 'tio', label: 'Tio', group: 'familia', badgeClass: EMERALD },
  { id: 'prima', label: 'Prima', group: 'familia', badgeClass: EMERALD },
  { id: 'primo', label: 'Primo', group: 'familia', badgeClass: EMERALD },
  { id: 'sobrinha', label: 'Sobrinha', group: 'familia', badgeClass: EMERALD },
  { id: 'sobrinho', label: 'Sobrinho', group: 'familia', badgeClass: EMERALD },
  { id: 'sogra', label: 'Sogra', group: 'familia', badgeClass: EMERALD },
  { id: 'sogro', label: 'Sogro', group: 'familia', badgeClass: EMERALD },
  { id: 'cunhada', label: 'Cunhada', group: 'familia', badgeClass: EMERALD },
  { id: 'cunhado', label: 'Cunhado', group: 'familia', badgeClass: EMERALD },
  { id: 'nora', label: 'Nora', group: 'familia', badgeClass: EMERALD },
  { id: 'genro', label: 'Genro', group: 'familia', badgeClass: EMERALD },
  { id: 'madrasta', label: 'Madrasta', group: 'familia', badgeClass: EMERALD },
  { id: 'padrasto', label: 'Padrasto', group: 'familia', badgeClass: EMERALD },
  { id: 'enteada', label: 'Enteada', group: 'familia', badgeClass: EMERALD },
  { id: 'enteado', label: 'Enteado', group: 'familia', badgeClass: EMERALD },
  { id: 'familiar', label: 'Outro familiar', group: 'familia', badgeClass: EMERALD },

  // Amigos & Convivência
  { id: 'melhor_amigo', label: 'Melhor amigo(a)', group: 'amigos', badgeClass: BLUE },
  { id: 'amigo', label: 'Amigo', group: 'amigos', badgeClass: BLUE },
  { id: 'amiga', label: 'Amiga', group: 'amigos', badgeClass: BLUE },
  { id: 'colega_casa', label: 'Colega de casa', group: 'amigos', badgeClass: BLUE },
  { id: 'vizinho', label: 'Vizinho(a)', group: 'amigos', badgeClass: BLUE },
  { id: 'colega_trabalho', label: 'Colega de trabalho', group: 'amigos', badgeClass: BLUE },

  // Outros
  { id: 'outro', label: 'Outro', group: 'outros', badgeClass: AMBER },
];

export const RELATIONSHIP_MAP: Record<ContactRelationship, RelationshipOption> =
  RELATIONSHIP_OPTIONS.reduce((acc, opt) => {
    acc[opt.id] = opt;
    return acc;
  }, {} as Record<ContactRelationship, RelationshipOption>);

export function getRelationshipOption(rel: ContactRelationship): RelationshipOption {
  return RELATIONSHIP_MAP[rel] || RELATIONSHIP_MAP.amigo;
}

export function getRelationshipDisplayLabel(
  contact: Pick<SavedContact, 'relationship' | 'customLabel'>
): string {
  if (contact.relationship === 'outro' && contact.customLabel?.trim()) {
    return contact.customLabel.trim();
  }
  return getRelationshipOption(contact.relationship).label;
}

export function getRelationshipGroup(rel: ContactRelationship): ContactGroup {
  return getRelationshipOption(rel).group;
}

export function getGroupMeta(group: ContactGroup): RelationshipGroupMeta {
  return RELATIONSHIP_GROUPS.find(g => g.id === group) || RELATIONSHIP_GROUPS[2];
}
