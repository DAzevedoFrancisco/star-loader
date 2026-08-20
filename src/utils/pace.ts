import type { Transaction } from '../types';
import { addDays, formatDate, toDateKey } from './dates';

export type PaceCopy = {
  key: string;
  vars?: Record<string, string | number>;
};

export function estimateCompletion(
  remainingAmount: number,
  transactions: Transaction[],
  locale = 'pt-PT',
): PaceCopy {
  if (remainingAmount <= 0) return { key: 'pace.done' };

  const deposits = transactions.filter((item) => item.type === 'deposit');
  if (deposits.length < 2) {
    return { key: 'pace.moreDeposits' };
  }

  const first = new Date(deposits[0].createdAt).getTime();
  const last = new Date(deposits[deposits.length - 1].createdAt).getTime();
  const days = Math.max(1, (last - first) / 86_400_000);
  const totalSaved = deposits.reduce((sum, item) => sum + item.amount, 0);
  const perDay = totalSaved / days;

  if (perDay <= 0) {
    return { key: 'pace.noRhythm' };
  }

  const daysLeft = Math.ceil(remainingAmount / perDay);
  const eta = addDays(new Date(), daysLeft);
  const months = daysLeft / 30;
  const date = formatDate(toDateKey(eta), locale);

  if (months >= 1.5) {
    return { key: 'pace.months', vars: { months: Math.round(months), date } };
  }
  if (daysLeft <= 1) {
    return { key: 'pace.tomorrow' };
  }
  return { key: 'pace.days', vars: { days: daysLeft, date } };
}

export function lowestUnmarked(limitN: number, marked: Set<number>): number | null {
  for (let n = 1; n <= limitN; n += 1) {
    if (!marked.has(n)) return n;
  }
  return null;
}
