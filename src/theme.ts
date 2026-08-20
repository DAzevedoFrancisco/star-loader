import type { ResolvedTheme, ThemeId } from './types';

export type ColorPalette = {
  bg: string;
  bgDeep: string;
  surface: string;
  surfaceMuted: string;
  ink: string;
  inkSoft: string;
  muted: string;
  line: string;
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  gold: string;
  goldSoft: string;
  coral: string;
  coralSoft: string;
  azure: string;
  violet: string;
  lagoon: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  overlay: string;
  white: string;
  hero: readonly [string, string, string];
};

export const palettes: Record<ResolvedTheme, ColorPalette> = {
  light: {
    bg: '#F6F7F9',
    bgDeep: '#E8EAEE',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F3F6',
    ink: '#17181C',
    inkSoft: '#4B5160',
    muted: '#7A8190',
    line: '#E2E5EB',
    primary: '#0EBE7A',
    primaryDeep: '#067A52',
    primarySoft: '#D9FBEB',
    gold: '#F5C518',
    goldSoft: '#FFF4C2',
    coral: '#E24B3B',
    coralSoft: '#FFE8E4',
    azure: '#4C7DFF',
    violet: '#7C5CF0',
    lagoon: '#12B5C9',
    success: '#0EBE7A',
    successSoft: '#D9FBEB',
    danger: '#D61F4A',
    dangerSoft: '#FFE3EA',
    warning: '#D97706',
    overlay: 'rgba(18, 18, 22, 0.45)',
    white: '#FFFFFF',
    hero: ['#0A2F4A', '#0F8F78', '#F5C518'],
  },
  dark: {
    bg: '#0D1422',
    bgDeep: '#182235',
    surface: '#172033',
    surfaceMuted: '#1D2940',
    ink: '#F3F6FF',
    inkSoft: '#C2CCE0',
    muted: '#8B97B0',
    line: '#2A3A55',
    primary: '#1ED890',
    primaryDeep: '#0EBE7A',
    primarySoft: '#12382C',
    gold: '#F5C518',
    goldSoft: '#3A3210',
    coral: '#FF7A6E',
    coralSoft: '#3A1C1A',
    azure: '#7BA0FF',
    violet: '#C084FC',
    lagoon: '#22D3EE',
    success: '#1ED890',
    successSoft: '#12382C',
    danger: '#FB7185',
    dangerSoft: '#3A1520',
    warning: '#FBBF24',
    overlay: 'rgba(4, 8, 16, 0.72)',
    white: '#FFFFFF',
    hero: ['#052018', '#0EBE7A', '#F5C518'],
  },
};

export const colors = palettes.light;

export function resolveTheme(preference: ThemeId, scheme?: 'light' | 'dark' | null): ResolvedTheme {
  if (preference === 'system') return scheme === 'dark' ? 'dark' : 'light';
  if (preference === 'dark') return 'dark';
  return 'light';
}

export const goalPalette = [
  '#0EBE7A',
  '#FF7A3D',
  '#4C7DFF',
  '#A855F7',
  '#12B5C9',
  '#E11D74',
  '#F5C518',
  '#FF4D6D',
];

export const GOAL_COLORS: { color: string; unlockKey: string | null }[] = [
  { color: '#0EBE7A', unlockKey: null },
  { color: '#FF7A3D', unlockKey: null },
  { color: '#4C7DFF', unlockKey: 'first_mark' },
  { color: '#A855F7', unlockKey: 'first_goal' },
  { color: '#12B5C9', unlockKey: 'streak_7' },
  { color: '#E11D74', unlockKey: 'goal_complete' },
  { color: '#F5C518', unlockKey: 'slots_2' },
  { color: '#FF4D6D', unlockKey: 'slots_5' },
];

export const medalColors: Record<string, string> = {
  first_goal: '#4C7DFF',
  first_mark: '#0EBE7A',
  streak_7: '#FF7A3D',
  streak_30: '#E8B923',
  goal_complete: '#F5C518',
  slots_2: '#12B5C9',
  slots_5: '#A855F7',
  slots_8: '#FF4D6D',
  big_table: '#4C7DFF',
  combo_master: '#0EBE7A',
  comeback: '#FF5B4A',
  first_deposit: '#0EBE7A',
  double_deposit: '#12B5C9',
  closed_vault: '#4C7DFF',
  level_saver: '#0EBE7A',
  level_consistent: '#12B5C9',
  level_advanced: '#4C7DFF',
  level_master: '#A855F7',
  level_legend: '#F5C518',
};

export const radii = {
  sm: 12,
  md: 18,
  lg: 26,
  xl: 32,
  pill: 999,
};

export const shadow = {
  card: {
    shadowColor: '#16324F',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  glow: {
    shadowColor: '#0EBE7A',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
};

export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').slice(0, 6);
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${clean}${a}`;
}
