// 開発フェーズの画面で使う、開発領域とカードの名前

import type { PrivateView, SharedView } from '../../api.ts';

type Area = SharedView['areas'][number]['area'];
type CardKind = PrivateView['hand'][number];

export const AREA_LABELS = {
  FRONTEND: 'フロントエンド',
  BACKEND: 'バックエンド',
  INFRA: 'インフラ',
} as const satisfies Record<Area, string>;

export const CARD_LABELS = {
  IMPLEMENT: '通常実装',
} as const satisfies Record<CardKind, string>;
