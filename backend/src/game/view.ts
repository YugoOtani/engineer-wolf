// クライアントへ返すゲームの状態を作る（RULE.md §10 情報の公開範囲）。
// 状態は次の2つに分けて返す。画面もこの2つを別々の場所に表示する。
//
//   buildSharedView  … 共有データ。参加者全員に同じ内容を返す
//   buildPrivateView … 個人データ。本人にだけ返す
//
// 【重要】クライアントへ返すゲームの情報は、必ずこのどちらかを通す。
// Game オブジェクトをそのまま JSON にすると、残存バグ数や他人の役職・手札が漏れる。
// buildSharedView は「誰が見ているか」を受け取らない。そのため、個人データが紛れ込む余地がない。
// 公開範囲を変えるときは、このファイルと test/view.test.ts を一緒に直す。

import type { CommitView, PrivateView, SharedView } from '../../../shared/api.ts';
import type { Commit, Game } from './game.ts';
import { AREAS } from './rules.ts';

/** 共有データ。ゲーム中は公開情報だけ、ゲーム終了後はすべて（RULE.md §12） */
export function buildSharedView(game: Game): SharedView {
  const finished = game.phase === 'FINISHED';

  return {
    gameId: game.id,
    version: game.version,
    phase: game.phase,
    sprint: game.sprint,
    sprintCount: game.sprintCount,
    hostId: game.hostId,

    players: game.players.map((player) => ({
      id: player.id,
      name: player.name,
      // 提出したかどうかは全員に見せる（中身は見せない）
      submitted: game.devActions.has(player.id),
      ready: game.readyPlayerIds.has(player.id),
      role: finished ? player.role : null,
    })),

    areas: AREAS.map((key) => {
      const area = game.areas[key]; // ゲーム開始前は undefined
      return {
        key,
        required: area?.required ?? 0,
        done: area?.done ?? 0,
        lastTest: area?.lastTest ?? null, // テスト結果は公開
        bugs: finished ? area.bugs : null, // 残存バグ数そのものは終了まで非公開
      };
    }),

    commits: game.commits.map((commit) => sharedCommit(commit, finished)),

    result: game.result,
  };
}

/** 個人データ。本人だけが知っていてよい情報 */
export function buildPrivateView(game: Game, playerId: string): PrivateView {
  const player = game.getPlayer(playerId);
  if (!player) throw new Error(`player not found: ${playerId}`); // 認証済みなので起きないはず

  return {
    version: game.version,
    playerId: player.id,
    role: player.role,
    hand: player.hand,
    submission: game.devActions.get(player.id) ?? null,
    // 意図的なバグ混入は本人だけが知る。偶然のバグは本人にも知らせない
    sabotagedCommitIds: game.commits
      .filter((commit) => commit.playerId === player.id && commit.secret.intentional)
      .map((commit) => commit.id),
  };
}

/** コミット1件の共有データ。非公開の事実（secret）はゲーム終了後だけ含める */
function sharedCommit(commit: Commit, finished: boolean): CommitView {
  const base: CommitView = {
    id: commit.id,
    sprint: commit.sprint,
    playerId: commit.playerId,
    cardType: commit.cardType,
    area: commit.area,
    targetCommitId: commit.targetCommitId,
    publicResult: commit.publicResult,
  };
  return finished ? { ...base, secret: commit.secret } : base;
}
