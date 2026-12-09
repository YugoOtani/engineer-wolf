// アクションカード（§7）。骨格の段階では「通常実装」だけ。

import type { Random } from '../types/random.ts';
import type { Area } from './areas.ts';

/**
 * カードの種類。
 * - IMPLEMENT: 通常実装（§7.1）
 * AI実装・テスト・バグ修正・コードレビューは、骨格ができたあとに足す
 */
export type CardKind = 'IMPLEMENT';

export const CARD_KINDS: readonly CardKind[] = ['IMPLEMENT'];

/** 手札の枚数（§7、§8-4）。スプリントの終わりにこの枚数まで補充する（§9 Phase 7） */
export const HAND_SIZE = 3;

/**
 * 共通の抽選分布から count 枚を引く（§7）。
 * いまは通常実装しかないので、乱数は使わない。残りのカードを足すときに出現率で引く
 */
export function drawCards(count: number, _random: Random): CardKind[] {
  return Array.from({ length: count }, () => 'IMPLEMENT');
}

/**
 * 開発フェーズで選ぶ行動（§9 Phase 4）。手札から出すカード、作業対象の領域、意図的なバグ混入（§5.7）
 */
export interface Action {
  card: CardKind;
  area: Area;
  /** 意図的にバグを入れるか。産業スパイだけが true にできる（§5.7） */
  injectBug: boolean;
}

/**
 * 提出した行動。選んだ行動と、実際に実行される行動を分けて持つ。
 * クラッカー（§5.8）が行動を書き換え、情シス（§5.4）はその両方を見るため。
 * いまはクラッカーがいないので、2つは同じ値になる
 */
export interface Submission {
  chosen: Action;
  executed: Action;
}
