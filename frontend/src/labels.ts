// 画面に出す、役職・陣営・開発領域・カードの名前。複数の画面で使う

import type { PrivateView, SharedView } from './api.ts';

type Role = NonNullable<PrivateView['role']>;
type Team = NonNullable<SharedView['result']>['winner'];
type Area = SharedView['areas'][number]['area'];
type CardKind = PrivateView['hand'][number];

export const ROLE_LABELS = {
  ENGINEER: 'エンジニア',
  SPY: '産業スパイ',
} as const satisfies Record<Role, string>;

export const TEAM_LABELS = {
  COMPANY: '自社陣営',
  SPIES: '産業スパイ陣営',
} as const satisfies Record<Team, string>;

export const AREA_LABELS = {
  FRONTEND: 'フロントエンド',
  BACKEND: 'バックエンド',
  INFRA: 'インフラ',
} as const satisfies Record<Area, string>;

export const CARD_LABELS = {
  IMPLEMENT: '通常実装',
} as const satisfies Record<CardKind, string>;
