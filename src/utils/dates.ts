import type { DeadlineUnit } from '../types';

export function isoNow(): string {
  return new Date().toISOString();
}

export function toDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.slice(0, 10).split('-').map(Number);
  return new Date(year || 1970, (month || 1) - 1, day || 1);
}

export function dayKey(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.slice(0, 10);
  return toDateKey(parsed);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function greeting(name?: string): string {
  const hour = new Date().getHours();
  const base = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  return name ? `${base}, ${name}` : base;
}

export function ageFrom(birthDate: string): number {
  const birth = parseDateKey(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const month = today.getMonth() - birth.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

export function isBirthday(birthDate: string): boolean {
  const birth = parseDateKey(birthDate);
  const today = new Date();
  return birth.getDate() === today.getDate() && birth.getMonth() === today.getMonth();
}

export function dailyTip(name: string): string {
  const tips = [
    `${name}, um número pequeno hoje ainda conta.`,
    `Mantém o ritmo, ${name}. A tabela cresce casa a casa.`,
    `Se puderes, risca o valor mais baixo disponível hoje.`,
    `${name}, consistência vence o impulso de gastar.`,
    `O teu eu de amanhã vai agradecer este depósito.`,
  ];
  return tips[new Date().getDate() % tips.length];
}

export function formatDate(iso: string, locale = 'pt-PT'): string {
  const date = dateFromIso(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateNumeric(iso: string, locale = 'pt-PT'): string {
  const date = dateFromIso(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function dateFromIso(iso: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso.slice(0, 10)) && iso.length <= 10 ? parseDateKey(iso) : new Date(iso);
}

export function calendarDate(from: Date = new Date()): Date {
  return new Date(from.getFullYear(), from.getMonth(), from.getDate());
}

export function addDeadline(from: Date, value: number, unit: DeadlineUnit): Date {
  const next = calendarDate(from);
  if (unit === 'weeks') next.setDate(next.getDate() + value * 7);
  else if (unit === 'months') next.setMonth(next.getMonth() + value);
  else next.setFullYear(next.getFullYear() + value);
  return next;
}

export function dueDateKey(from: Date, value: number, unit: DeadlineUnit): string {
  return toDateKey(addDeadline(from, value, unit));
}

export function formatHistoryWhen(iso: string, locale = 'pt-PT'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date);
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  return `${day} — ${time}`;
}

export function addDays(from: Date, days: number): Date {
  const next = new Date(from);
  next.setDate(next.getDate() + days);
  return next;
}

export function consecutiveStreak(dayKeys: string[]): number {
  const unique = [...new Set(dayKeys)].sort().reverse();
  if (unique.length === 0) return 0;

  const today = todayKey();
  const yesterday = toDateKey(addDays(new Date(), -1));
  if (unique[0] !== today && unique[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < unique.length; i += 1) {
    const expected = toDateKey(addDays(parseDateKey(unique[i - 1]), -1));
    if (unique[i] !== expected) break;
    streak += 1;
  }
  return streak;
}
