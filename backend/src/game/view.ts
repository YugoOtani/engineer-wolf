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
import { SPRINT_COUNT, type Game, type Phase, type Player } from './game.ts';
import type { Role } from './roles.ts';

export interface SharedPlayerView {
  id: string;
  name: string;
  /** いま画面を開いてつながっているか（SSE の接続があるか） */
  connected: boolean;
  /** マージ権限（§6.1、§10 全員に公開） */
  canMerge: boolean;
  /** このスプリントのカードを出したか。何を出したかは、全員の行動が確定するまで見せない（§9 Phase 4） */
  submitted: boolean;
}

/** 開発領域の進捗と必要工数（§10 全員に公開）。残存バグ数は出さない */
export interface SharedAreaView {
  area: Area;
  required: number;
  done: number;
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
    })),
    // 残存バグ数は出さない（§3、§10）
    areas: game.areas.map((a) => ({ area: a.area, required: a.required, done: a.done })),
  };
}

/**
 * me は game.authenticate で確かめた本人。
 * game はいまは使わないが、内通者が知る仲間（§5.9）や終了後の公開（§12）のように、ゲーム全体を見て決めるものを足すときに使う
 */
export function privateView(_game: Game, me: Player): PrivateView {
  return {
    role: me.role ?? null,
    notices: me.notices.map((n) => ({ message: n.message })),
    hand: [...me.hand],
    // 自分が選んだ行動を見せる。実際に実行される行動（executed）は、クラッカー（§5.8）がいると違うことがあり、本人に見せるかは別に決める
    submission: me.submission === undefined ? null : actionView(me.submission.chosen),
  };
}

function actionView(action: Action): Action {
  return { card: action.card, area: action.area, injectBug: action.injectBug };
}
