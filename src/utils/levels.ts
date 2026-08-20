import { LEVELS } from '../constants';
import type { LevelProgress } from '../types';

export function levelForSaved(lifetimeSaved: number): LevelProgress {
  const saved = Math.max(0, lifetimeSaved);
  let current: (typeof LEVELS)[number] = LEVELS[0];
  for (const item of LEVELS) {
    if (saved >= item.minSaved) current = item;
  }
  const next = LEVELS.find((item) => item.level === current.level + 1) ?? null;
  const span = next ? next.minSaved - current.minSaved : 1;
  const gained = next ? saved - current.minSaved : span;
  return {
    level: current.level,
    key: current.key,
    maxDeposit: current.maxDeposit,
    lifetimeSaved: saved,
    nextLevel: next?.level ?? null,
    nextKey: next?.key ?? null,
    nextMinSaved: next?.minSaved ?? null,
    progress: next ? Math.max(0, Math.min(100, (gained / span) * 100)) : 100,
  };
}

export function maxDepositForSaved(lifetimeSaved: number): number {
  return levelForSaved(lifetimeSaved).maxDeposit;
}
