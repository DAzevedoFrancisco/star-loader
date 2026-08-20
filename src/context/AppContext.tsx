import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as repo from '../db/repository';
import type { AppSettings, GoalStats, LedgerEntry, LevelProgress, UnlockedAchievement, UserProfile, Wallet } from '../types';
import { consecutiveStreak } from '../utils/dates';
import { levelForSaved } from '../utils/levels';

type Hint = {
  goalId: number;
  name: string;
  cell: number;
  value: number;
  currency: string;
};

type DailyMarks = {
  used: number;
  limit: number;
  remaining: number;
};

type DailyDeposits = {
  used: number;
  limit: number;
  remaining: number;
  maxedToday: boolean;
  depositedToday: number;
  remainingAmount: number;
};

type AppContextValue = {
  ready: boolean;
  profile: UserProfile | null;
  goals: GoalStats[];
  achievements: UnlockedAchievement[];
  settings: AppSettings;
  streak: number;
  weeklySaved: number;
  todayHint: Hint | null;
  dailyMarks: DailyMarks;
  wallet: Wallet | null;
  level: LevelProgress;
  dailyDeposits: DailyDeposits;
  lastTransaction: LedgerEntry | null;
  refresh: () => Promise<void>;
  newlyUnlocked: string[];
  clearNewlyUnlocked: () => void;
};

const defaultSettings: AppSettings = {
  reminderEnabled: false,
  reminderDays: [2, 3, 4, 5, 6],
  reminderHour: 9,
  reminderMinute: 0,
  theme: 'light',
  haptics: true,
  showDailyHint: true,
  defaultViewMode: 'grid',
  dailyHint: null,
  language: 'pt',
  currency: 'MT',
};

const defaultLevel = levelForSaved(0);

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [goals, setGoals] = useState<GoalStats[]>([]);
  const [achievements, setAchievements] = useState<UnlockedAchievement[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [streak, setStreak] = useState(0);
  const [weeklySaved, setWeeklySaved] = useState(0);
  const [todayHint, setTodayHint] = useState<Hint | null>(null);
  const [dailyMarks, setDailyMarks] = useState<DailyMarks>({ used: 0, limit: 5, remaining: 5 });
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [level, setLevel] = useState<LevelProgress>(defaultLevel);
  const [dailyDeposits, setDailyDeposits] = useState<DailyDeposits>({
    used: 0,
    limit: 2,
    remaining: 2,
    maxedToday: false,
    depositedToday: 0,
    remainingAmount: defaultLevel.maxDeposit,
  });
  const [lastTransaction, setLastTransaction] = useState<LedgerEntry | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    try {
      const unlockedKeys = await repo.evaluateAchievements();
      const hint = await repo.resolveDailyHint();
      const [
        nextProfile,
        nextGoals,
        nextAchievements,
        nextSettings,
        days,
        weekTotal,
        nextDailyMarks,
        nextWallet,
        nextLevel,
        nextDailyDeposits,
        nextLast,
      ] = await Promise.all([
        repo.getProfile(),
        repo.listGoals(),
        repo.listUnlockedAchievements(),
        repo.getSettings(),
        repo.listMarkDays(),
        repo.getWeeklySaved(),
        repo.getDailyMarkState(),
        repo.getWallet(),
        repo.getLevelProgress(),
        repo.getDailyDepositState(),
        repo.getLastLedgerEntry(),
      ]);
      setProfile(nextProfile);
      setGoals(nextGoals);
      setSettings(nextSettings);
      setAchievements(nextAchievements);
      setStreak(consecutiveStreak(days));
      setWeeklySaved(weekTotal);
      setTodayHint(hint);
      setDailyMarks(nextDailyMarks);
      setWallet(nextWallet);
      setLevel(nextLevel);
      setDailyDeposits(nextDailyDeposits);
      setLastTransaction(nextLast);
      if (unlockedKeys.length > 0) setNewlyUnlocked(unlockedKeys);
    } catch (error) {
      console.warn('Falha a carregar dados', error);
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setReady(true));
  }, [refresh]);

  const value = useMemo(
    () => ({
      ready,
      profile,
      goals,
      achievements,
      settings,
      streak,
      weeklySaved,
      todayHint,
      dailyMarks,
      wallet,
      level,
      dailyDeposits,
      lastTransaction,
      refresh,
      newlyUnlocked,
      clearNewlyUnlocked: () => setNewlyUnlocked([]),
    }),
    [
      ready,
      profile,
      goals,
      achievements,
      settings,
      streak,
      weeklySaved,
      todayHint,
      dailyMarks,
      wallet,
      level,
      dailyDeposits,
      lastTransaction,
      refresh,
      newlyUnlocked,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
