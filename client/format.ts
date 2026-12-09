// 共有ボードと個人エリアの両方で使う、表示用の小さな関数。

import type { CommitView, Phase, RulesResponse, SharedView } from '../src/shared/api.ts';

export const PHASE_LABELS: Record<Phase, string> = {
  LOBBY: 'ロビー',
  PLANNING: 'スプリントプランニング',
  DEVELOPMENT: '開発',
  RETRO: 'レトロスペクティブ',
  FINISHED: 'ゲーム終了',
};

/** コミット1件を1行の文章にする。例: 「#3 [S1] プレイヤー2: AI実装 → バックエンド（進捗+4）」 */
export function describeCommit(commit: CommitView, shared: SharedView, rules: RulesResponse): string {
  const who = shared.players.find((p) => p.id === commit.playerId)?.name ?? commit.playerId;
  const head = `#${commit.id} [S${commit.sprint}] ${who}: `;
  if (commit.cardType === null) return `${head}パス`;

  const card = rules.cards[commit.cardType];
  const area = commit.area ? rules.areaLabels[commit.area] : '';
  const r = commit.publicResult;
  switch (card.kind) {
    case 'implement':
      return `${head}${card.label} → ${area}（進捗+${r.progress}）`;
    case 'fix':
      return `${head}${card.label} → ${area}（${r.fixed ? '1件修正' : 'バグなし'}）`;
    case 'test':
      return `${head}${card.label} → ${area}（バグ${r.bugCount}件）`;
    case 'review':
      return `${head}${card.label} → #${commit.targetCommitId}（${r.foundBug ? 'バグあり' : 'バグなし'}）`;
  }
}

/** コードレビューの対象にできる、実装のコミット */
export function implementCommits(shared: SharedView, rules: RulesResponse): CommitView[] {
  return shared.commits.filter((c) => c.cardType !== null && rules.cards[c.cardType].kind === 'implement');
}

/** HTML に埋め込む文字列のエスケープ。プレイヤー名など入力由来の値には必ず通す */
export function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}
