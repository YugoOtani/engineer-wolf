// リリース判定（§12）。最終スプリントのあとに、どちらの陣営が勝ったかを決める。

import type { AreaState } from './areas.ts';
import type { Team } from './roles.ts';

/** すべての開発領域の必要工数を消化し、残存バグが0件なら自社陣営、それ以外は産業スパイ陣営の勝ち（§2、§12） */
export function judgeRelease(areas: readonly AreaState[]): Team {
  const completed = areas.every((a) => a.done >= a.required);
  const bugFree = areas.every((a) => a.bugs === 0);
  return completed && bugFree ? 'COMPANY' : 'SPIES';
}
