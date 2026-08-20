export type ViewMode = 'grid' | 'list';
export type DeadlineUnit = 'weeks' | 'months' | 'years';
export type TransactionType = 'deposit' | 'withdrawal';
export type LedgerType = 'wallet_deposit' | 'goal_save' | 'goal_withdraw';
export type LedgerStatus = 'completed';
export type ResolvedTheme = 'light' | 'dark';
export type ThemeId = ResolvedTheme | 'system';
export type Gender = 'female' | 'male' | 'other' | 'unspecified';
export type AvatarType = 'icon' | 'photo';
export type Language = 'pt' | 'en' | 'fr';

export type Goal = {
  id: number;
  name: string;
  icon: string;
  color: string;
  limitN: number;
  multiplier: number;
  currency: string;
  vaultLocked: boolean;
  pinHash: string | null;
  viewMode: ViewMode;
  createdAt: string;
  completedAt: string | null;
  deadlineValue: number | null;
  deadlineUnit: DeadlineUnit | null;
  dueAt: string | null;
};

export type GoalStats = Goal & {
  markedCount: number;
  savedUnits: number;
  savedAmount: number;
  targetAmount: number;
  remainingAmount: number;
  percent: number;
};

export type Transaction = {
  id: number;
  goalId: number;
  type: TransactionType;
  amount: number;
  cells: number[];
  createdAt: string;
};

export type Wallet = {
  number: string;
  balance: number;
  createdAt: string;
};

export type LedgerEntry = {
  id: number;
  txnId: string;
  type: LedgerType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  goalId: number | null;
  goalName: string | null;
  cells: number[];
  status: LedgerStatus;
  createdAt: string;
  hidden: boolean;
};

export type LevelDef = {
  level: number;
  key: string;
  minSaved: number;
  maxDeposit: number;
};

export type LevelProgress = {
  level: number;
  key: string;
  maxDeposit: number;
  lifetimeSaved: number;
  nextLevel: number | null;
  nextKey: string | null;
  nextMinSaved: number | null;
  progress: number;
};

export type AchievementDef = {
  key: string;
  title: string;
  description: string;
  icon: string;
  reward: string;
};

export type UnlockedAchievement = AchievementDef & {
  unlockedAt: string;
};

export type UserProfile = {
  firstName: string;
  lastName: string;
  birthDate: string;
  gender: Gender;
  avatarType: AvatarType;
  avatarValue: string;
};

export type DailyHint = {
  date: string;
  goalId: number;
  cell: number;
};

export type AppSettings = {
  reminderEnabled: boolean;
  reminderDays: number[];
  reminderHour: number;
  reminderMinute: number;
  theme: ThemeId;
  haptics: boolean;
  showDailyHint: boolean;
  defaultViewMode: ViewMode;
  dailyHint: DailyHint | null;
  language: Language;
  currency: string;
};
