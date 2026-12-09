// 画面に出す、役職・陣営・開発領域・カードの名前と説明。複数の画面で使う

import type { PrivateView, SharedView } from './api.ts';

type Role = NonNullable<PrivateView['role']>;
type Team = NonNullable<SharedView['result']>['winner'];
type Area = SharedView['areas'][number]['area'];
type CardKind = PrivateView['hand'][number];

export const ROLE_LABELS = {
  ENGINEER: 'エンジニア',
  SPY: '産業スパイ',
} as const satisfies Record<Role, string>;

/** 役職の所属陣営（§4）。本人の役職から陣営を出すときに使う */
export const ROLE_TEAMS = {
  ENGINEER: 'COMPANY',
  SPY: 'SPIES',
} as const satisfies Record<Role, Team>;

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
} as const satisfies Record<CardKind, string>;

/** カードの効果（§7）。カードを選ぶときに出す */
export const CARD_DESCRIPTIONS = {
  IMPLEMENT: '進捗 +1・バグ率 1/6',
} as const satisfies Record<CardKind, string>;

/** カードで増える進捗の見込み（§7.3 基本進捗）。出し先を選ぶときに、出したあとの進捗を薄く重ねるのに使う */
export const CARD_PROGRESS = {
  IMPLEMENT: 1,
} as const satisfies Record<CardKind, number>;

/** コミットメッセージの種類（feat / fix / test …） */
export const CARD_COMMIT_TYPES = {
  IMPLEMENT: 'feat',
} as const satisfies Record<CardKind, string>;
