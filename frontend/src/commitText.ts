// コミットを git のように見せるための文字列（ハッシュ、メッセージ）。複数の画面で使う

import type { SharedView } from './api.ts';
import { AREA_CODES, CARD_COMMIT_TYPES, CARD_LABELS } from './labels.ts';

type Commit = SharedView['commits'][number];

/**
 * コミット番号から作る、7桁の16進数の見た目の ID。同じ番号からは必ず同じ文字列になるので、
 * 画面をまたいで（開発中のログと、終わったあとのバグの履歴で）同じコミットを指せる
 */
export function commitHash(id: number): string {
  // 連番がばらけて見えるように、大きな奇数を掛けて 32 ビットに収める
  return (Math.imul(id + 1, 0x9e3779b1) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

/** 例: feat(frontend): 通常実装 +1 */
export function commitMessage(commit: Commit): string {
  return `${CARD_COMMIT_TYPES[commit.card]}(${AREA_CODES[commit.area]}): ${CARD_LABELS[commit.card]} +${commit.progress}`;
}
