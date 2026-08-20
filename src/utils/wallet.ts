import { TXN_RANDOM_DIGITS, WALLET_PREFIX, WALLET_RANDOM_DIGITS } from '../constants';

function randomDigits(count: number): string {
  let value = '';
  for (let i = 0; i < count; i += 1) {
    value += Math.floor(Math.random() * 10).toString();
  }
  return value;
}

export function generateWalletNumber(): string {
  return `${WALLET_PREFIX}${randomDigits(WALLET_RANDOM_DIGITS)}`;
}

export function generateTxnId(): string {
  return `TXN-${randomDigits(TXN_RANDOM_DIGITS)}`;
}

export function isWalletNumber(value: string): boolean {
  return new RegExp(`^${WALLET_PREFIX}\\d{${WALLET_RANDOM_DIGITS}}$`).test(value);
}
