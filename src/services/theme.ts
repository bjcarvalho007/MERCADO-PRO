import { FontSizeScale } from '../types';

export type ThemeMode = 'light' | 'dark' | 'system';
export type { FontSizeScale };

export const THEME_PREFERENCE_KEY = 'mercadopro_theme_preference';

export function getStoredThemePreference(): ThemeMode | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(THEME_PREFERENCE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveThemePreference(theme: ThemeMode): void {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem(THEME_PREFERENCE_KEY, theme);
  } catch {
    // Ignore storage restrictions
  }
}

export function resolveEffectiveTheme(theme?: ThemeMode | null): ThemeMode {
  if (theme === 'dark' || theme === 'light') return theme;
  const stored = getStoredThemePreference();
  if (stored) return stored;
  return 'light';
}

export const FONT_SIZE_OPTIONS: Array<{
  id: FontSizeScale;
  label: string;
  shortDesc: string;
  rootPx: string;
  previewClass: string;
}> = [
  { id: 'small', label: 'Pequeno', shortDesc: 'Compacto', rootPx: '14.5px', previewClass: 'text-xs' },
  { id: 'normal', label: 'Padrão', shortDesc: 'Equilibrado', rootPx: '16px', previewClass: 'text-sm' },
  { id: 'large', label: 'Grande', shortDesc: 'Confortável', rootPx: '17.25px', previewClass: 'text-base' },
  { id: 'xlarge', label: 'Extra', shortDesc: 'Máxima leitura', rootPx: '18.5px', previewClass: 'text-lg' },
];

export function applyFontSize(scale: FontSizeScale = 'normal'): void {
  if (typeof document === 'undefined') return;
  const option = FONT_SIZE_OPTIONS.find(o => o.id === scale) || FONT_SIZE_OPTIONS[1];
  const root = document.documentElement;
  root.style.fontSize = option.rootPx;
  root.setAttribute('data-font-size', option.id);
}

export function applyTheme(theme: ThemeMode): boolean {
  if (typeof document === 'undefined') return false;

  const root = document.documentElement;
  const body = document.body;

  let isDark = false;

  if (theme === 'dark') {
    isDark = true;
  } else if (theme === 'system') {
    isDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  } else {
    isDark = false;
  }

  if (isDark) {
    root.classList.add('dark');
    body.classList.add('dark');
    root.style.colorScheme = 'dark';
    root.setAttribute('data-theme', 'dark');
  } else {
    root.classList.remove('dark');
    body.classList.remove('dark');
    root.style.colorScheme = 'light';
    root.setAttribute('data-theme', 'light');
  }

  return isDark;
}
