// コミットを git のように見せるための文字列（ハッシュ、メッセージ）。複数の画面で使う

import type { SharedView } from './api.ts';
import { AREA_CODES, AREA_LABELS, CARD_COMMIT_TYPES, CARD_LABELS } from './labels.ts';

type Commit = SharedView['commits'][number];

/**
 * コミット番号から作る、7桁の16進数の見た目の ID。同じ番号からは必ず同じ文字列になるので、
 * 画面をまたいで（開発中のログと、終わったあとのバグの履歴で）同じコミットを指せる
 */
export function commitHash(id: number): string {
  // 連番がばらけて見えるように、大きな奇数を掛けて 32 ビットに収める
  return (Math.imul(id + 1, 0x9e3779b1) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
}

/** 例: feat(frontend): 実装 */
export function commitMessage(commit: Commit): string {
  return `${CARD_COMMIT_TYPES[commit.card]}(${AREA_CODES[commit.area]}): ${commitSubject(commit)}`;
}

export function commitCardLabel(card: keyof typeof CARD_LABELS): string {
  return card === 'IMPLEMENT' || card === 'AI_IMPLEMENT' ? '実装' : CARD_LABELS[card];
}

/** 領域を付けないコミットメッセージ。領域ごとに分けた一覧で使う */
export function commitSubject(commit: Commit): string {
  const result = commitResult(commit);
  const label = commitCardLabel(commit.card);
  return result === null ? label : `${label}（${result}）`;
}

/** CI/CD の結果。まだ結果がなければ null。例: マージされませんでした */
export function commitResult(commit: Commit): string | null {
  const result = commit.result;
  if (!result) return null;
  switch (result.kind) {
    case 'NOT_MERGED': return result.reason === 'AREA_COMPLETE' ? '必要工数を消化済み' : 'マージされませんでした';
    case 'FIX': return result.fixed ? '1件修正' : '修正対象なし';
    case 'TEST': return result.counts.map(({ area, bugs }) => `${AREA_LABELS[area]} 残りバグ${bugs}件`).join('、');
    case 'REVIEW': return `${commitHash(result.commitId)} にバグ混入${result.bug ? 'あり' : 'なし'}`;
  }
}

/**
 * そのテストで分かった、領域の残存バグ数。テストでないか、その領域を調べていなければ undefined。
 * QA のテストは全領域、ほかの人のテストは出した領域だけを調べる
 */
export function testedBugs(commit: Commit, area: Commit['area']): number | undefined {
  if (commit.result?.kind !== 'TEST') return undefined;
  return commit.result.counts.find((c) => c.area === area)?.bugs;
}

/** そのブランチ（領域）のログに出すか。テストは調べた領域すべてに出す */
export function isOnBranch(commit: Commit, area: Commit['area']): boolean {
  return commit.result?.kind === 'TEST' ? testedBugs(commit, area) !== undefined : commit.area === area;
}
