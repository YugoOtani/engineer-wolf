// 何を誰に見せるかを決める（§10）。レスポンスに出すゲームの状態は、必ずここを通す。
// ほかの場所でレスポンス用にデータを加工しないこと。
//
// - sharedView: 全員に同じ内容。「誰が見ているか」を受け取らないので、個人データが紛れ込む余地がない。
//   いまつながっている人（connected）はゲームの状態ではないので、外から受け取る
// - privateView: 本人だけに見せる内容
//
// どちらも Game や Player をそのまま広げず（{ ...player } としない）、出す項目を1つずつ書く。
// Game や Player に項目を足しても、ここに書かない限り外には出ない。

import type { Area } from './areas.ts';
import type { Action, CardKind } from './cards.ts';
import type { Commit } from './cicd.ts';
import { SPRINT_COUNT, type Game, type Phase, type Player, type SprintProgress } from './game.ts';
import { teamOf, type Role, type Team } from './roles.ts';

export interface SharedPlayerView {
  id: string;
  name: string;
  /** いま画面を開いてつながっているか（SSE の接続があるか） */
  connected: boolean;
  /** マージ権限（§6.1、§10 全員に公開） */
  canMerge: boolean;
  /** このスプリントのカードを出したか。何を出したかは、全員の行動が確定するまで見せない（§9 Phase 4） */
  submitted: boolean;
  /** レトロスペクティブ（§9 Phase 6）で、次に進む準備ができたか */
  ready: boolean;
}

/** 開発領域の進捗と必要工数（§10 全員に公開）。残存バグ数は出さない */
export interface SharedAreaView {
  area: Area;
  required: number;
  done: number;
}

/** スプリントの CI/CD を終えた時点の、開発領域ごとの進捗（§10 開発進捗は全員に公開）。残存バグ数は出さない */
export interface SprintProgressView {
  sprint: number;
  areas: { area: Area; done: number }[];
}

/**
 * コミット履歴の1件（§10 実行されたカード・カードの使用者・作業対象は全員に公開）。
 * バグが入ったか・意図的か（§10 レビューで公開・本人と監視した情シスだけ）は出さない。終わったら result で出す
 */
export interface SharedCommitView {
  id: number;
  sprint: number;
  playerId: string;
  card: CardKind;
  area: Area;
  /** このコミットで進んだ工数（§10 開発進捗は全員に公開） */
  progress: number;
}

/** リリース判定の結果と、終わったあとにだけ公開する情報（§12） */
export interface ResultView {
  winner: Team;
  /** 全員の役職と所属陣営。参加した順 */
  players: { id: string; role: Role; team: Team }[];
  /** 開発領域ごとの残存バグ数 */
  areas: { area: Area; bugs: number }[];
  /** バグが入ったコミット（バグの発生履歴）と、それが意図的なバグ混入（特殊能力の使用）だったか。古い順 */
  bugs: { commitId: number; intentional: boolean }[];
}

/** 全員に同じ内容で見せる状態（GET /shared） */
export interface SharedView {
  gameId: string;
  phase: Phase;
  hostId: string;
  /** いまのスプリント。始まる前は 0 */
  sprint: number;
  sprintCount: number;
  /** 参加した順 */
  players: SharedPlayerView[];
  /** 始まる前は空 */
  areas: SharedAreaView[];
  /** コミット履歴。すべての開発領域の分を古い順に並べる */
  commits: SharedCommitView[];
  /** スプリントごとの、CI/CD を終えた時点の進捗。古い順。前のスプリントと比べると、そのスプリントで進んだ分が分かる */
  progress: SprintProgressView[];
  /** リリース判定の結果。終わるまでは null */
  result: ResultView | null;
}

/** 本人だけに見せる状態（GET /private） */
export interface PrivateView {
  /** 自分の役職（§4）。始まる前は null */
  role: Role | null;
  /** 本人宛ての通知(保護の結果などを表示する想定)。古い順 */
  notices: { message: string }[];
  /** 自分の手札（§10 本人のみ） */
  hand: CardKind[];
  /** このスプリントに自分が選んだ行動。まだ出していなければ null */
  submission: Action | null;
  /** 自分が意図的にバグを混入したコミット（§5.7）の番号。本人は知っている（§10）。古い順 */
  injectedCommitIds: number[];
}

/** connected は、いまつながっているプレイヤーの ID */
export function sharedView(game: Game, connected: ReadonlySet<string>): SharedView {
  return {
    gameId: game.id,
    phase: game.phase,
    hostId: game.hostId,
    sprint: game.sprint,
    sprintCount: SPRINT_COUNT,
    // token、役職、手札、出したカードの中身は出さない
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: connected.has(p.id),
      canMerge: p.canMerge,
      submitted: p.submission !== undefined,
      ready: p.ready,
    })),
    // 残存バグ数は出さない（§3、§10）
    areas: game.areas.map((a) => ({ area: a.area, required: a.required, done: a.done })),
    commits: game.commits.map(commitView),
    progress: game.progress.map(progressView),
    // 終わったあとにだけ、役職・残存バグ数・バグの発生履歴を公開する（§12）
    result: game.phase === 'FINISHED' ? resultView(game) : null,
  };
}

// バグが入ったか・意図的かは出さない
function commitView(commit: Commit): SharedCommitView {
  return {
    id: commit.id,
    sprint: commit.sprint,
    playerId: commit.playerId,
    card: commit.card,
    area: commit.area,
    progress: commit.progress,
  };
}

function progressView(progress: SprintProgress): SprintProgressView {
  return { sprint: progress.sprint, areas: progress.areas.map((a) => ({ area: a.area, done: a.done })) };
}

function roleView(id: string, role: Role): ResultView['players'][number] {
  return { id, role, team: teamOf(role) };
}

// リリース判定をする前（winner がない）なら null
function resultView(game: Game): ResultView | null {
  if (game.winner === undefined) return null;
  return {
    winner: game.winner,
    // 役職は始めたときに全員に付くので、ない人はいない
    players: game.players.flatMap((p) => (p.role === undefined ? [] : [roleView(p.id, p.role)])),
    areas: game.areas.map((a) => ({ area: a.area, bugs: a.bugs })),
    bugs: game.commits.filter((c) => c.bug).map((c) => ({ commitId: c.id, intentional: c.intentional })),
  };
}

/**
 * me は game.authenticate で確かめた本人。
 * game は、自分のコミットのようにゲーム全体から本人の分を選ぶものに使う。内通者が知る仲間（§5.9）もここで足す
 */
export function privateView(game: Game, me: Player): PrivateView {
  return {
    role: me.role ?? null,
    notices: me.notices.map((n) => ({ message: n.message })),
    hand: [...me.hand],
    // 自分が選んだ行動を見せる。実際に実行される行動（executed）は、クラッカー（§5.8）がいると違うことがあり、本人に見せるかは別に決める
    submission: me.submission === undefined ? null : actionView(me.submission.chosen),
    injectedCommitIds: injectedCommitIds(game, me),
  };
}

// 自分のコミットのうち、意図的にバグを混入したもの。他人のコミットの intentional は見せない
function injectedCommitIds(game: Game, me: Player): number[] {
  return game.commits.filter((c) => c.playerId === me.id && c.intentional).map((c) => c.id);
}

function actionView(action: Action): Action {
  return { card: action.card, area: action.area, injectBug: action.injectBug };
}
