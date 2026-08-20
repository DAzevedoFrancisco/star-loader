import { ACHIEVEMENTS, GOAL_EMOJIS, MULTIPLIER_PRESETS, STARTER_GOAL_SLOTS, DAILY_CELL_LIMIT } from '../constants';
import { GOAL_COLORS } from '../theme';
import type { GoalStats } from '../types';

export function achievementKeySet(items: { key: string }[]): Set<string> {
  return new Set(items.map((item) => item.key));
}

export function maxActiveGoals(unlocked: Set<string>): number {
  if (unlocked.has('slots_8')) return 8;
  if (unlocked.has('slots_5')) return 5;
  if (unlocked.has('slots_2')) return 2;
  return STARTER_GOAL_SLOTS;
}

export function activeGoalCount(goals: Pick<GoalStats, 'completedAt'>[]): number {
  return goals.filter((goal) => !goal.completedAt).length;
}

export function canCreateGoal(goals: Pick<GoalStats, 'completedAt'>[], unlocked: Set<string>): boolean {
  return activeGoalCount(goals) < maxActiveGoals(unlocked);
}

export function dailyMarkLimit(_activeGoals?: number): number {
  return DAILY_CELL_LIMIT;
}

export function nextSlotHintKey(unlocked: Set<string>): string {
  if (!unlocked.has('slots_2')) return 'unlock.slots2';
  if (!unlocked.has('slots_5')) return 'unlock.slots5';
  if (!unlocked.has('slots_8')) return 'unlock.slots8';
  return 'unlock.max';
}

export function isEmojiUnlocked(emoji: string, unlocked: Set<string>): boolean {
  const def = GOAL_EMOJIS.find((item) => item.emoji === emoji);
  if (!def) return true;
  return !def.unlockKey || unlocked.has(def.unlockKey);
}

export function emojiUnlockTitle(unlockKey: string): string {
  return ACHIEVEMENTS.find((item) => item.key === unlockKey)?.title ?? unlockKey;
}

export function unlockedMultipliers(unlocked: Set<string>): number[] {
  return MULTIPLIER_PRESETS.filter((value) => {
    if (value <= 2) return true;
    if (value === 5) return unlocked.has('first_mark');
    if (value === 10) return unlocked.has('slots_2');
    if (value === 20) return unlocked.has('slots_5');
    return false;
  });
}

export function maxCustomMultiplier(unlocked: Set<string>): number | null {
  const allowed = new Set(unlockedMultipliers(unlocked));
  const locked = MULTIPLIER_PRESETS.filter((value) => !allowed.has(value));
  if (locked.length === 0) return null;
  return Math.min(...locked) - 1;
}

export function isCustomMultiplierAllowed(value: number, unlocked: Set<string>): boolean {
  if (!Number.isFinite(value) || value <= 0) return false;
  const max = maxCustomMultiplier(unlocked);
  return max == null || value <= max;
}

export function multiplierUnlockHintKey(value: number): string {
  if (value === 5) return 'unlock.x5';
  if (value === 10) return 'unlock.x10';
  if (value === 20) return 'unlock.x20';
  return 'create.lockedTitle';
}

export function isColorUnlocked(color: string, unlocked: Set<string>): boolean {
  const def = GOAL_COLORS.find((item) => item.color === color);
  if (!def) return true;
  return !def.unlockKey || unlocked.has(def.unlockKey);
}

export function colorUnlockTitle(color: string): string {
  const def = GOAL_COLORS.find((item) => item.color === color);
  if (!def?.unlockKey) return 'uma medalha';
  return emojiUnlockTitle(def.unlockKey);
}

export function achievementByKey(key: string) {
  return ACHIEVEMENTS.find((item) => item.key === key);
}
