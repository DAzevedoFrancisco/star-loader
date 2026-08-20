import type { AchievementDef } from './types';

export const APP_NAME = 'PoupeFacil';
export const APP_AUTHOR = 'Wesley dos Santos Francisco';
export const APP_SIGNATURE = `Desenvolvido por ${APP_AUTHOR}`;
export const SUPPORT_EMAIL = 'wesdsfrancisco@gmail.com';

export const MIN_LIMIT = 20;
export const DEFAULT_CURRENCY = 'MT';
export const PIN_LENGTH = 4;
export const STARTER_GOAL_SLOTS = 1;
export const WALLET_PREFIX = '1102';
export const WALLET_RANDOM_DIGITS = 5;
export const TXN_RANDOM_DIGITS = 5;
export const DAILY_DEPOSIT_LIMIT = 2;
export const DAILY_CELL_LIMIT = 5;
export const DEADLINE_UNITS = ['weeks', 'months', 'years'] as const;

export const LEVELS = [
  { level: 1, key: 'beginner', minSaved: 0, maxDeposit: 500 },
  { level: 2, key: 'saver', minSaved: 1000, maxDeposit: 1000 },
  { level: 3, key: 'consistent', minSaved: 5000, maxDeposit: 2500 },
  { level: 4, key: 'advanced', minSaved: 15000, maxDeposit: 5000 },
  { level: 5, key: 'master', minSaved: 40000, maxDeposit: 10000 },
  { level: 6, key: 'legend', minSaved: 100000, maxDeposit: 20000 },
] as const;

export const GOAL_ICONS = [
  'phone-portrait-outline',
  'airplane-outline',
  'medkit-outline',
  'home-outline',
  'car-outline',
  'school-outline',
  'gift-outline',
  'wallet-outline',
  'heart-outline',
  'bicycle-outline',
  'cafe-outline',
  'diamond-outline',
  'umbrella-outline',
  'cart-outline',
  'musical-notes-outline',
  'briefcase-outline',
] as const;

export type GoalEmojiDef = {
  emoji: string;
  unlockKey: string | null;
};

export const GOAL_EMOJIS: GoalEmojiDef[] = [
  { emoji: '✈️', unlockKey: null },
  { emoji: '🏠', unlockKey: null },
  { emoji: '📱', unlockKey: 'first_goal' },
  { emoji: '💻', unlockKey: 'first_goal' },
  { emoji: '🚗', unlockKey: 'first_mark' },
  { emoji: '🛵', unlockKey: 'first_mark' },
  { emoji: '🎓', unlockKey: 'goal_complete' },
  { emoji: '⌚', unlockKey: 'goal_complete' },
  { emoji: '🚲', unlockKey: 'streak_7' },
  { emoji: '📷', unlockKey: 'streak_7' },
  { emoji: '🎸', unlockKey: 'streak_7' },
  { emoji: '👟', unlockKey: 'streak_7' },
  { emoji: '🎧', unlockKey: 'streak_7' },
  { emoji: '👜', unlockKey: 'streak_7' },
  { emoji: '🛏️', unlockKey: 'streak_7' },
  { emoji: '🛋️', unlockKey: 'streak_7' },
  { emoji: '💍', unlockKey: 'streak_30' },
  { emoji: '🏝️', unlockKey: 'streak_30' },
  { emoji: '⛵', unlockKey: 'streak_30' },
  { emoji: '🏡', unlockKey: 'streak_30' },
  { emoji: '💎', unlockKey: 'streak_30' },
  { emoji: '🏎️', unlockKey: 'streak_30' },
  { emoji: '💼', unlockKey: 'combo_master' },
  { emoji: '🛠️', unlockKey: 'combo_master' },
  { emoji: '🎯', unlockKey: 'combo_master' },
  { emoji: '🚀', unlockKey: 'big_table' },
  { emoji: '🌍', unlockKey: 'big_table' },
  { emoji: '🏰', unlockKey: 'big_table' },
  { emoji: '💪', unlockKey: 'comeback' },
  { emoji: '🏥', unlockKey: 'comeback' },
  { emoji: '🧳', unlockKey: 'slots_2' },
  { emoji: '🗺️', unlockKey: 'slots_2' },
  { emoji: '🏖️', unlockKey: 'slots_5' },
  { emoji: '💒', unlockKey: 'slots_5' },
  { emoji: '👑', unlockKey: 'slots_8' },
  { emoji: '🏆', unlockKey: 'slots_8' },
];

export const MULTIPLIER_PRESETS = [1, 2, 5, 10, 20];

export const AVATAR_EMOJIS = [
  '😊',
  '😎',
  '🤓',
  '😍',
  '😇',
  '👩',
  '👨',
  '🧑',
  '👱',
  '🧔',
  '👸',
  '🤴',
  '🧕',
  '🤠',
  '🤩',
] as const;

export const WEEKDAYS = [
  { expo: 2, label: 'Seg' },
  { expo: 3, label: 'Ter' },
  { expo: 4, label: 'Qua' },
  { expo: 5, label: 'Qui' },
  { expo: 6, label: 'Sex' },
  { expo: 7, label: 'Sáb' },
  { expo: 1, label: 'Dom' },
] as const;

export const GENDERS: { id: 'female' | 'male' | 'other' | 'unspecified'; label: string }[] = [
  { id: 'female', label: 'Feminino' },
  { id: 'male', label: 'Masculino' },
  { id: 'other', label: 'Outro' },
  { id: 'unspecified', label: 'Prefiro não dizer' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    key: 'first_goal',
    title: 'Primeira missão',
    description: 'Criaste a tua primeira meta. O jogo começou!',
    icon: 'flag-outline',
    reward: 'Emojis 📱 telemóvel e 💻 computador',
  },
  {
    key: 'first_mark',
    title: 'Primeiro risco',
    description: 'Marcas-te o primeiro número. Cada risco conta.',
    icon: 'checkmark-circle-outline',
    reward: 'Emojis 🚗 carro e 🛵 moto, o multiplicador x5 e uma cor nova',
  },
  {
    key: 'streak_7',
    title: 'Semana de fogo',
    description: 'Poupaste 7 dias seguidos. Ritmo de campeão.',
    icon: 'flame-outline',
    reward: 'Sonhos do dia-a-dia: 🚲 📷 🎸 👟 🎧 👜 🛏️ 🛋️',
  },
  {
    key: 'streak_30',
    title: 'Lenda do mês',
    description: '30 dias seguidos a poupar. Quase imbatível.',
    icon: 'trophy-outline',
    reward: 'Grandes sonhos: 💍 🏝️ ⛵ 🏡 💎 🏎️',
  },
  {
    key: 'goal_complete',
    title: 'Missão cumprida',
    description: 'Completaste uma tabela inteira.',
    icon: 'star-outline',
    reward: 'Emojis 🎓 ⌚ e cores extra',
  },
  {
    key: 'slots_2',
    title: 'Cofre duplo',
    description: 'Concluíste uma meta de pelo menos 1.000 MT.',
    icon: 'albums-outline',
    reward: 'Até 2 metas ao mesmo tempo e emojis 🧳 🗺️',
  },
  {
    key: 'slots_5',
    title: 'Equipa de cinco',
    description: 'Concluíste uma meta de pelo menos 5.000 MT.',
    icon: 'layers-outline',
    reward: 'Até 5 metas ao mesmo tempo e emojis 🏖️ 💒',
  },
  {
    key: 'slots_8',
    title: 'Mestre dos cofres',
    description: 'Concluíste uma meta de pelo menos 10.000 MT.',
    icon: 'planet-outline',
    reward: 'Até 8 metas ao mesmo tempo e emojis 👑 🏆',
  },
  {
    key: 'big_table',
    title: 'Ambicioso',
    description: 'Criaste uma tabela com 100 casas ou mais.',
    icon: 'rocket-outline',
    reward: 'Emojis 🚀 🌍 🏰',
  },
  {
    key: 'combo_master',
    title: 'Estratega',
    description: 'Usaste uma combinação de casas num depósito.',
    icon: 'grid-outline',
    reward: 'Emojis 💼 🛠️ 🎯',
  },
  {
    key: 'comeback',
    title: 'Resiliente',
    description: 'Voltaste a poupar depois de um desfalque.',
    icon: 'refresh-outline',
    reward: 'Emojis 💪 🏥',
  },
  {
    key: 'first_deposit',
    title: 'Primeiro saldo',
    description: 'Adicionaste saldo virtual à carteira pela primeira vez.',
    icon: 'wallet-outline',
    reward: 'A carteira virtual fica pronta a poupar',
  },
  {
    key: 'double_deposit',
    title: 'Dia cheio',
    description: 'Usaste os 2 depósitos virtuais permitidos num só dia.',
    icon: 'duplicate-outline',
    reward: 'Ritmo de quem trata a poupança a sério',
  },
  {
    key: 'closed_vault',
    title: 'Cofre honrado',
    description: 'Completaste uma meta fechada sem retiradas a meio.',
    icon: 'lock-closed-outline',
    reward: 'Prova de disciplina com o objectivo',
  },
  {
    key: 'level_saver',
    title: 'Poupador',
    description: 'Chegaste ao nível 2. O limite por depósito sobe para 1.000 MT.',
    icon: 'trending-up-outline',
    reward: 'Depósitos virtuais até 1.000 MT',
  },
  {
    key: 'level_consistent',
    title: 'Consistente',
    description: 'Chegaste ao nível 3. O limite por depósito sobe para 2.500 MT.',
    icon: 'pulse-outline',
    reward: 'Depósitos virtuais até 2.500 MT',
  },
  {
    key: 'level_advanced',
    title: 'Avançado',
    description: 'Chegaste ao nível 4. O limite por depósito sobe para 5.000 MT.',
    icon: 'bar-chart-outline',
    reward: 'Depósitos virtuais até 5.000 MT',
  },
  {
    key: 'level_master',
    title: 'Mestre',
    description: 'Chegaste ao nível 5. O limite por depósito sobe para 10.000 MT.',
    icon: 'shield-checkmark-outline',
    reward: 'Depósitos virtuais até 10.000 MT',
  },
  {
    key: 'level_legend',
    title: 'Lenda',
    description: 'Chegaste ao nível máximo. O limite por depósito sobe para 20.000 MT.',
    icon: 'ribbon-outline',
    reward: 'Depósitos virtuais até 20.000 MT',
  },
];
