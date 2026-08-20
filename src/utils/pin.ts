import * as Crypto from 'expo-crypto';

export async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `poupe:${pin}`,
  );
}

export async function pinsMatch(pin: string, hash: string): Promise<boolean> {
  return (await hashPin(pin)) === hash;
}
