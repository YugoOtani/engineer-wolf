// アクションカードと手札（§7）。
import type { Area } from './areas.ts';
import type { Random } from '../types/random.ts';

export const CARD_KINDS = ['IMPLEMENT', 'AI_IMPLEMENT', 'TEST', 'FIX', 'REVIEW'] as const;
export type CardKind = (typeof CARD_KINDS)[number];
export type ImplementationCard = 'IMPLEMENT' | 'AI_IMPLEMENT';
export const HAND_SIZE = 3;

const WEIGHTS: ReadonlyArray<readonly [CardKind, number]> = [
  ['IMPLEMENT', 40], ['AI_IMPLEMENT', 20], ['TEST', 15], ['FIX', 15], ['REVIEW', 10],
];

export const CARD_NAMES: Record<CardKind, string> = {
  IMPLEMENT: '通常実装', AI_IMPLEMENT: 'AI実装', TEST: 'テスト', FIX: 'バグ修正', REVIEW: 'コードレビュー',
};

function drawCard(random: Random): CardKind {
  let roll = random() * 100;
  for (const [card, weight] of WEIGHTS) {
    if (roll < weight) return card;
    roll -= weight;
  }
  return 'REVIEW';
}

export function drawCards(count: number, random: Random): CardKind[] {
  return Array.from({ length: count }, () => drawCard(random));
}

/** テストを、そのスプリントの実装・修正の前（BEFORE）と後（AFTER）のどちらで行うか */
export const TEST_TIMINGS = ['BEFORE', 'AFTER'] as const;
export type TestTiming = (typeof TEST_TIMINGS)[number];

export const TIMING_NAMES: Record<TestTiming, string> = { BEFORE: '実装・修正の前', AFTER: '実装・修正の後' };

export type Action =
  | { card: ImplementationCard | 'FIX'; area: Area; injectBug: boolean }
  | { card: 'TEST'; area: Area; injectBug: boolean; timing: TestTiming }
  | { card: 'REVIEW'; commitId: number; injectBug: boolean };

export function isImplementation(card: CardKind): card is ImplementationCard {
  return card === 'IMPLEMENT' || card === 'AI_IMPLEMENT';
}

export interface Submission {
  chosen: Action;
  executed: Action | null;
  crackerId?: string;
  /** 開発開始時の手札での位置。カード変更では、この位置に元のカードを戻す */
  handIndex: number;
}
