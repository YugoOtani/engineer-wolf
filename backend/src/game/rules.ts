// ゲームのルール定数。RULE.md の数値はすべてこのファイルに集める。
// 仕様（数値・役職・カード）が変わったときは、まずこのファイルを直す。

import type { AreaKey, CardDefinition, CardKind, CardType, RoleDefinition, RoleKey, Team } from '../../../shared/api.ts';

/** 開発領域（RULE.md §3） */
export const AREAS: AreaKey[] = ['frontend', 'backend', 'infra'];

export const AREA_LABELS: Record<AreaKey, string> = {
  frontend: 'フロントエンド',
  backend: 'バックエンド',
  infra: 'インフラ',
};

/** 陣営（RULE.md §2） */
export const TEAMS: Record<Team, string> = {
  company: '自社陣営',
  spy: '産業スパイ陣営',
};

/** 役職（RULE.md §4、§5 のうち雛形で扱うもの） */
export const ROLES: Record<RoleKey, RoleDefinition> = {
  FRONTEND_ENGINEER: { label: 'フロントエンドエンジニア', team: 'company', specialties: ['frontend'], canSabotage: false },
  BACKEND_ENGINEER: { label: 'バックエンドエンジニア', team: 'company', specialties: ['backend'], canSabotage: false },
  INFRA_ENGINEER: { label: 'インフラエンジニア', team: 'company', specialties: ['infra'], canSabotage: false },
  FULLSTACK_ENGINEER: { label: 'フルスタックエンジニア', team: 'company', specialties: [...AREAS], canSabotage: false },
  SPY: { label: '産業スパイ', team: 'spy', specialties: [], canSabotage: true },
};

/** アクションカード（RULE.md §7）。weight は出現率（%） */
export const CARDS: Record<CardType, CardDefinition> = {
  NORMAL_IMPL: { label: '通常実装', kind: 'implement', weight: 40, progress: 1, bugRate: 1 / 6 },
  AI_IMPL: { label: 'AI実装', kind: 'implement', weight: 20, progress: 3, bugRate: 2 / 3 },
  TEST: { label: 'テスト', kind: 'test', weight: 15 },
  BUG_FIX: { label: 'バグ修正', kind: 'fix', weight: 15 },
  CODE_REVIEW: { label: 'コードレビュー', kind: 'review', weight: 10 },
};

/** CI/CD の処理順（RULE.md §9 Phase 5）。同じ種類の中では席順に処理する */
export const CI_ORDER: CardKind[] = ['implement', 'fix', 'test', 'review'];

/** 専門領域で実装したときの進捗の上乗せ（RULE.md §5.1、§7.3） */
export const SPECIALTY_BONUS = 1;

/** 必要工数 = floor(参加人数 × スプリント数 × 係数)。小数の誤差を避けるため % で持つ（RULE.md §3） */
export const EFFORT_COEFFICIENT_PERCENT = 60;

/** 手札の枚数（RULE.md §7） */
export const HAND_SIZE = 3;

export const DEFAULT_SPRINT_COUNT = 8;
export const MAX_SPRINT_COUNT = 20;

/** 仕様は「6人以上を想定」。動作確認しやすいよう4人から許可している */
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 10;
export const MAX_NAME_LENGTH = 20;

/** 0以上1未満を返す乱数関数。テストでは固定値を返す関数に差し替える */
export type Rng = () => number;

/**
 * 人数に応じた役職の一覧を作る（RULE.md §13 で未確定。暫定の決め方）
 * - 産業スパイ: 人数の1/3（切り捨て、最低1人）
 * - 残り: フロント → バック → インフラ → フルスタック の順に繰り返す
 */
export function buildRoleList(playerCount: number): RoleKey[] {
  const spyCount = Math.max(1, Math.floor(playerCount / 3));
  const companyRotation: RoleKey[] = ['FRONTEND_ENGINEER', 'BACKEND_ENGINEER', 'INFRA_ENGINEER', 'FULLSTACK_ENGINEER'];

  const roles: RoleKey[] = [];
  for (let i = 0; i < playerCount - spyCount; i++) {
    roles.push(companyRotation[i % companyRotation.length]);
  }
  for (let i = 0; i < spyCount; i++) {
    roles.push('SPY');
  }
  return roles;
}

/**
 * 開発領域ごとの必要工数を計算する（RULE.md §3）
 * 全体の工数を3領域にできるだけ均等に分け、余りは先頭の領域から1ずつ足す。
 * 例: 6人・8スプリント → 全体28 → { frontend: 10, backend: 9, infra: 9 }
 */
export function calcRequiredEffort(playerCount: number, sprintCount: number): Record<AreaKey, number> {
  const total = Math.floor((playerCount * sprintCount * EFFORT_COEFFICIENT_PERCENT) / 100);
  const base = Math.floor(total / AREAS.length);
  const remainder = total % AREAS.length;

  const result = {} as Record<AreaKey, number>;
  AREAS.forEach((area, index) => {
    result[area] = base + (index < remainder ? 1 : 0);
  });
  return result;
}

/** 出現率（weight）に従ってカードの種類を1つ引く */
export function drawCardType(rng: Rng): CardType {
  const entries = Object.entries(CARDS) as [CardType, CardDefinition][];
  const totalWeight = entries.reduce((sum, [, card]) => sum + card.weight, 0);

  let roll = rng() * totalWeight;
  for (const [type, card] of entries) {
    if (roll < card.weight) return type;
    roll -= card.weight;
  }
  return entries[entries.length - 1][0]; // 浮動小数点の誤差対策
}
