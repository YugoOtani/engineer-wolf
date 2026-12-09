import type { Random } from '../types/random.ts';

/** 並びを入れ替えた新しい配列を返す（Fisher–Yates）。元の配列は変えない */
export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
