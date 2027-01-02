export type UnitType = 
  | 'un' 
  | 'kg' 
  | 'g' 
  | 'l' 
  | 'ml' 
  | 'pct' 
  | 'cx' 
  | 'dz' 
  | 'bdj' 
  | 'gf' 
  | 'lata' 
  | 'fardo' 
  | 'rolo' 
  | 'par' 
  | 'pote' 
  | 'saco' 
  | 'maço' 
  | 'peça';

export interface UnitDefinition {
  id: UnitType;
  label: string;
  short: string;
  step: number;
  allowsFractions: boolean;
}

export interface ListItem {
  id: string;
  listId: string;
  name: string;
  category: string;
  subcategory?: string;
  quantity: number;
  unit: UnitType;
  unitPrice?: number;
  note?: string;
  isBought: boolean;
  addedBy?: {
    name: string;
    avatar: string;
    isCurrentUser?: boolean;
  };
  boughtBy?: {
    name: string;
    avatar: string;
  };
  createdAt: number;
  updatedAt: number;
}

export interface ListMember {
  id: string;
  name: string;
  avatar: string;
  role: 'owner' | 'editor' | 'viewer';
  joinedAt: number;
}

export interface ShoppingList {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  date: string;
  budget?: number;       // Orçamento de referência
  targetGoal?: number;   // Meta de gastos (quanto deseja gastar)
  maxLimit?: number;     // Limite máximo (não ultrapassar)
  notes?: string;
  status: 'active' | 'completed' | 'archived';
  isShared: boolean;
  inviteCode: string;
  memberIds?: string[];
  members: ListMember[];
  recentActivity?: ActivityLogItem[];
  items: ListItem[];
  finalAmountPaid?: number;
  completedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface CatalogItem {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  defaultUnit: UnitType;
  defaultPrice?: number;
  isFavorite?: boolean;
  barcode?: string;
  frequency?: number;
}

export interface CategoryDefinition {
  id: string;
  name: string;
  iconName: string;
  color: string;
  order: number;
  subcategories: string[];
}

export interface ActivityLogItem {
  id: string;
  listId: string;
  userName: string;
  userAvatar: string;
  action: 'add_item' | 'edit_item' | 'remove_item' | 'buy_item' | 'unbuy_item' | 'update_budget' | 'join_list';
  details: string;
  timestamp: number;
}

export type FontSizeScale = 'small' | 'normal' | 'large' | 'xlarge';

export type SoundThemeId = 'classic' | 'crystal' | 'bell' | 'pop' | 'retro' | 'alert';

export interface UserProfile {
  id: string;
  username?: string;
  name: string;
  email: string;
  avatar: string;
  theme: 'light' | 'dark' | 'system';
  fontSize?: FontSizeScale;
  defaultUnit: UnitType;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  soundTheme?: SoundThemeId;
  budgetAlert50: boolean;
  budgetAlert75: boolean;
  budgetAlert90: boolean;
  budgetAlert100: boolean;
  // Privacy-safe account telemetry (no item contents or spent values)
  createdAt?: number;
  updatedAt?: number;
  lastLoginAt?: number;
  lastSeenAt?: number;
  loginCount?: number;
  appUsed?: boolean;
  lastDevice?: string;
  hasLists?: boolean;
  privateListsCount?: number;
  sharedListsCount?: number;
  activeListsCount?: number;
  completedListsCount?: number;
}

export type BroadcastType = 'info' | 'feature' | 'warning' | 'urgent';

export interface BroadcastMessage {
  id: string;
  title: string;
  message: string;
  type: BroadcastType;
  active: boolean;
  senderEmail: string;
  senderName?: string;
  createdAt: number;
}

export interface ShoppingHistoryRecord {
  id: string;
  listId: string;
  name: string;
  date: string;
  budget?: number;
  totalEstimated: number;
  totalPaid: number;
  itemCount: number;
  boughtItemCount: number;
  items: ListItem[];
  participants: string[];
  completedAt: number;
}

export interface DirectListInvite {
  id: string;
  listId: string;
  listName: string;
  inviteCode: string;
  fromUid: string;
  fromName: string;
  fromUsername?: string;
  fromAvatar: string;
  toUid: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
  updatedAt: number;
}

export type ContactGroup = 'parceiro' | 'familia' | 'amigos' | 'outros';

export type ContactRelationship =
  | 'esposa'
  | 'marido'
  | 'namorada'
  | 'namorado'
  | 'noiva'
  | 'noivo'
  | 'companheira'
  | 'companheiro'
  | 'mae'
  | 'pai'
  | 'filha'
  | 'filho'
  | 'irma'
  | 'irmao'
  | 'avo_f'
  | 'avo_m'
  | 'neta'
  | 'neto'
  | 'tia'
  | 'tio'
  | 'prima'
  | 'primo'
  | 'sobrinha'
  | 'sobrinho'
  | 'sogra'
  | 'sogro'
  | 'cunhada'
  | 'cunhado'
  | 'nora'
  | 'genro'
  | 'madrasta'
  | 'padrasto'
  | 'enteada'
  | 'enteado'
  | 'familiar'
  | 'melhor_amigo'
  | 'amigo'
  | 'amiga'
  | 'colega_casa'
  | 'vizinho'
  | 'colega_trabalho'
  | 'outro';

export interface SavedContact {
  id: string;
  uid?: string;
  username?: string;
  name: string;
  avatar?: string;
  relationship: ContactRelationship;
  customLabel?: string;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export type SyncState = 'synced' | 'syncing' | 'offline' | 'error';
