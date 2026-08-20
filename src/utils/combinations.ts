function comboKey(cells: number[]): string {
  return [...cells].sort((a, b) => a - b).join('+');
}

export function suggestCombinations(
  unmarked: number[],
  target: number,
  max = 6,
): number[][] {
  if (target <= 0) return [];

  const results: number[][] = [];
  const seen = new Set<string>();

  const add = (combo: number[]) => {
    if (combo.length === 0) return;
    const key = comboKey(combo);
    if (seen.has(key)) return;
    seen.add(key);
    results.push([...combo].sort((a, b) => a - b));
  };

  const pool = unmarked.filter((n) => n <= target).sort((a, b) => a - b);
  const set = new Set(pool);

  if (set.has(target)) add([target]);

  for (const a of pool) {
    const b = target - a;
    if (b > a && set.has(b)) add([a, b]);
    if (results.length >= max) return results;
  }

  for (let i = 0; i < pool.length && results.length < max; i += 1) {
    for (let j = i + 1; j < pool.length; j += 1) {
      const c = target - pool[i] - pool[j];
      if (c > pool[j] && set.has(c)) {
        add([pool[i], pool[j], c]);
        break;
      }
    }
  }

  const greedyDesc: number[] = [];
  let remain = target;
  for (const n of [...pool].reverse()) {
    if (n <= remain) {
      greedyDesc.push(n);
      remain -= n;
      if (remain === 0 || greedyDesc.length >= 5) break;
    }
  }
  if (remain === 0) add(greedyDesc);

  return results.slice(0, max);
}

export function suggestWithdrawal(
  marked: number[],
  target: number,
): number[] | null {
  const combos = suggestCombinations(marked, target, 4);
  if (combos.length > 0) return combos[0];

  const greedy: number[] = [];
  let remain = target;
  for (const n of [...marked].filter((cell) => cell <= target).sort((a, b) => b - a)) {
    if (n <= remain) {
      greedy.push(n);
      remain -= n;
      if (remain === 0) return greedy;
    }
  }
  return null;
}
