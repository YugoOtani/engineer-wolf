// CI/CD（§9 Phase 5）。確定した行動を処理して、開発領域の進捗とバグを変える。
// 骨格の段階では通常実装だけなので、「実装・バグ混入」（Phase 5-1）だけを処理する。

import type { Random } from '../types/random.ts';
import type { Area, AreaState } from './areas.ts';
import type { Action, CardKind } from './cards.ts';

/**
 * コミット履歴（§3）の1件。実行された行動1つにつき1件残す。
 * 使った人・カード・作業対象は全員に公開する（§10）。bug と intentional は終わるまで公開しない
 */
export interface Commit {
  /** 1 からの通し番号。コードレビュー（§7.6）で対象のコミットを指すのに使う */
  id: number;
  sprint: number;
  playerId: string;
  card: CardKind;
  area: Area;
  /** このコミットで進んだ工数（必要工数で頭打ちにしたあと）。全員に公開する（§10 開発進捗は全員に公開） */
  progress: number;
  /** このコミットでバグが入ったか。コードレビューで公開する（§10）。終わったら全員に公開する（§12） */
  bug: boolean;
  /** 意図的なバグ混入（§5.7）か。本人と、監視した情シスだけが知る（§10）。終わったら全員に公開する（§12） */
  intentional: boolean;
}

/** 進捗（§7.3 基本進捗） */
const PROGRESS = { IMPLEMENT: 1 } as const satisfies Record<CardKind, number>;

/** バグ発生率（§7.3 基本バグ発生率） */
const BUG_RATE = { IMPLEMENT: 1 / 6 } as const satisfies Record<CardKind, number>;

/** 実装を1回処理した結果 */
export interface ImplementResult {
  /** 進んだ工数。必要工数を消化し終わっていれば、カードの進捗より少なくなる（0 もありうる） */
  progress: number;
  /** バグが発生したか */
  bug: boolean;
}

/**
 * 実装を1回処理する（§7.1）。進捗を足し（必要工数で頭打ち）、バグが発生したら1件足す。進んだ工数と、バグが発生したかを返す。
 * 意図的なバグ混入なら必ず発生し、通常の確率による発生とは重ならない（§5.7）。1回の実装で発生するバグは最大1件（§7.3）。
 * 必要工数を消化し終わった領域でも、バグは同じように発生する（仮。README）
 */
export function implement(target: AreaState, action: Action, random: Random): ImplementResult {
  const before = target.done;
  target.done = Math.min(target.required, target.done + PROGRESS[action.card]);
  const bug = action.injectBug || random() < BUG_RATE[action.card];
  if (bug) target.bugs += 1;
  return { progress: target.done - before, bug };
}
