// 画面に出す、役職・陣営・開発領域・カードの名前と説明。複数の画面で使う

import type { PrivateView, SharedView } from './api.ts';

type Role = NonNullable<PrivateView['role']>;
type RoleSlot = SharedView['settings']['roles'][number]['role'];
type Team = NonNullable<SharedView['result']>['winner'];
type Area = SharedView['areas'][number]['area'];
type CardKind = PrivateView['hand'][number];
export type TestTiming = Extract<NonNullable<PrivateView['submission']>, { card: 'TEST' }>['timing'];

export const ROLE_LABELS = {
  ENGINEER: 'エンジニア',
  FRONTEND_ENGINEER: 'フロントエンドエンジニア',
  BACKEND_ENGINEER: 'バックエンドエンジニア',
  INFRA_ENGINEER: 'インフラエンジニア',
  FULLSTACK: 'フルスタックエンジニア',
  INCOMPETENT: '無能',
  IT: '情報システム担当',
  QA: 'QAエンジニア',
  SECURITY: 'セキュリティエンジニア',
  SPY: '産業スパイ',
  CRACKER: 'クラッカー',
  INSIDER: '内通者',
} as const satisfies Record<Role, string>;

/** 役職の構成に出す名前。SPECIALIST は、自動の構成で領域を開始時に抽選する専門エンジニア */
export const ROLE_SLOT_LABELS = {
  ...ROLE_LABELS,
  SPECIALIST: '専門エンジニア（領域は抽選）',
} as const satisfies Record<RoleSlot, string>;

/** 役職の能力（§5）。自分の役職と、役職一覧に出す */
export const ROLE_ABILITIES = {
  ENGINEER: '特別な能力はありません。',
  FRONTEND_ENGINEER: 'フロントエンドの実装で進捗がさらに1増えます。',
  BACKEND_ENGINEER: 'バックエンドの実装で進捗がさらに1増えます。',
  INFRA_ENGINEER: 'インフラの実装で進捗がさらに1増えます。',
  SPECIALIST: '担当する領域の実装で進捗がさらに1増えます。',
  FULLSTACK: 'すべての領域の実装で進捗がさらに1増えます。',
  INCOMPETENT: '本人には専門エンジニアとして伝わります。実装でバグが入る確率が3倍になります。',
  IT: '管理で1人を選び、その人の選択と実行結果を確認できます。',
  QA: 'テストカードで全領域の残存バグ数を公開します。',
  SECURITY: '管理で1人を選び、今スプリントのクラッキングから守れます。',
  SPY: '実装カードを出すときに、意図的なバグ混入を選べます。',
  CRACKER: '管理で対象を指定し、カード提出後にその人の行動を操作できます。',
  INSIDER: '産業スパイとクラッカーが誰かを知っています。専門領域の実装では進捗がさらに1増えます。',
} as const satisfies Record<RoleSlot, string>;

/** 役職の所属陣営（§4）。本人の役職から陣営を出すときに使う */
export const ROLE_TEAMS = {
  ENGINEER: 'COMPANY',
  FRONTEND_ENGINEER: 'COMPANY',
  BACKEND_ENGINEER: 'COMPANY',
  INFRA_ENGINEER: 'COMPANY',
  FULLSTACK: 'COMPANY',
  INCOMPETENT: 'COMPANY',
  IT: 'COMPANY',
  QA: 'COMPANY',
  SECURITY: 'COMPANY',
  SPY: 'SPIES',
  CRACKER: 'SPIES',
  INSIDER: 'SPIES',
} as const satisfies Record<Role, Team>;

export const ROLE_SLOT_TEAMS = {
  ...ROLE_TEAMS,
  SPECIALIST: 'COMPANY',
} as const satisfies Record<RoleSlot, Team>;

export const TEAM_LABELS = {
  COMPANY: '自社陣営',
  SPIES: '産業スパイ陣営',
} as const satisfies Record<Team, string>;

export const AREA_LABELS = {
  FRONTEND: 'フロントエンド',
  BACKEND: 'バックエンド',
  INFRA: 'インフラ',
} as const satisfies Record<Area, string>;

/** コミットメッセージやブランチ名に使う、開発領域の短い名前 */
export const AREA_CODES = {
  FRONTEND: 'frontend',
  BACKEND: 'backend',
  INFRA: 'infra',
} as const satisfies Record<Area, string>;

export const CARD_LABELS = {
  IMPLEMENT: '通常実装',
  AI_IMPLEMENT: 'AI実装',
  TEST: 'テスト',
  FIX: 'バグ修正',
  REVIEW: 'コードレビュー',
} as const satisfies Record<CardKind, string>;

/**
 * 手札を出す順に並べた、手札での位置の一覧。同じカードが続くように、カードの種類の順（CARD_LABELS の順）に並べる。
 * 例: [テスト, 通常実装, 通常実装] なら [1, 2, 0]（通常実装、通常実装、テスト）。位置は変えないので、提出や交換にはそのまま使える
 */
export function handOrder(hand: readonly CardKind[]): number[] {
  const kinds = Object.keys(CARD_LABELS);
  return hand.map((_, slot) => slot).sort((a, b) => kinds.indexOf(hand[a] ?? '') - kinds.indexOf(hand[b] ?? ''));
}

/** カードの効果（§7）。カードを選ぶときに出す */
export const CARD_DESCRIPTIONS = {
  IMPLEMENT: '進捗 +1・バグ率 1/6',
  AI_IMPLEMENT: '進捗 +3・バグ率 2/3',
  TEST: '残存バグ数を調べて公開',
  FIX: '残存バグを最大1件修正',
  REVIEW: '過去の実装でバグが入ったか公開',
} as const satisfies Record<CardKind, string>;

/** テストを行うタイミング（ほかの人の実装・修正の前か後か）。選ぶときと、選んだものを見せるときに使う */
export const TIMING_LABELS = {
  BEFORE: 'ほかの人のコミットの前',
  AFTER: 'ほかの人のコミットの後',
} as const satisfies Record<TestTiming, string>;

/** タイミングを選ぶときに添える、何を調べることになるかの説明 */
export const TIMING_DESCRIPTIONS = {
  BEFORE: '前のスプリントまでに残ったバグを数える',
  AFTER: 'このスプリントの実装・修正のあとのバグを数える',
} as const satisfies Record<TestTiming, string>;

/** カードで増える進捗の見込み（§7.3 基本進捗）。出し先を選ぶときに、出したあとの進捗を薄く重ねるのに使う */
export const CARD_PROGRESS = {
  IMPLEMENT: 1,
  AI_IMPLEMENT: 3,
  TEST: 0,
  FIX: 0,
  REVIEW: 0,
} as const satisfies Record<CardKind, number>;

/** コミットメッセージの種類（feat / fix / test …） */
export const CARD_COMMIT_TYPES = {
  IMPLEMENT: 'feat',
  AI_IMPLEMENT: 'feat',
  TEST: 'test',
  FIX: 'fix',
  REVIEW: 'review',
} as const satisfies Record<CardKind, string>;

export const SPECIALTY_AREA = {
  FRONTEND_ENGINEER: 'FRONTEND', BACKEND_ENGINEER: 'BACKEND', INFRA_ENGINEER: 'INFRA',
} as const;

export function isImplementation(card: CardKind | null): boolean {
  return card === 'IMPLEMENT' || card === 'AI_IMPLEMENT';
}
