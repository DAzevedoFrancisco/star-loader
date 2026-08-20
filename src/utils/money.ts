export function arithmeticTotal(limitN: number, multiplier = 1): number {
  return (limitN * (limitN + 1)) / 2 * multiplier;
}

export function cellValue(cell: number, multiplier = 1): number {
  return cell * multiplier;
}

export function formatMoney(value: number, currency = 'MT', locale = 'pt-PT'): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${formatted} ${currency}`;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function parseAmount(raw: string): number | null {
  const normalized = raw.replace(/\s/g, '').replace(',', '.');
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return roundMoney(value);
}

export function toUnits(amount: number, multiplier: number): number | null {
  const units = amount / multiplier;
  if (Math.abs(units - Math.round(units)) > 0.001) return null;
  return Math.round(units);
}
