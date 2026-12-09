// 何を誰に見せるかを決める（§10）。レスポンスに出すゲームの状態は、必ずここを通す。
// ほかの場所でレスポンス用にデータを加工しないこと。
//
// - sharedView: 全員に同じ内容。「誰が見ているか」を受け取らないので、個人データが紛れ込む余地がない。
//   いまつながっている人（connected）はゲームの状態ではないので、外から受け取る
// - privateView: 本人だけに見せる内容
//
// どちらも Game や Player をそのまま広げず（{ ...player } としない）、出す項目を1つずつ書く。
// Game や Player に項目を足しても、ここに書かない限り外には出ない。

import type { Game, Phase, Player } from './game.ts';
import type { Role } from './roles.ts';

export interface SharedPlayerView {
  id: string;
  name: string;
  /** いま画面を開いてつながっているか（SSE の接続があるか） */
  connected: boolean;
}

/** 全員に同じ内容で見せる状態（GET /shared） */
export interface SharedView {
  gameId: string;
  phase: Phase;
  hostId: string;
  /** 参加した順 */
  players: SharedPlayerView[];
}

/** 本人だけに見せる状態（GET /private） */
export interface PrivateView {
  /** 自分の役職（§4）。始まる前は null */
  role: Role | null;
  /** 本人宛ての通知(保護の結果などを表示する想定)。古い順 */
  notices: { message: string }[];
}

/** connected は、いまつながっているプレイヤーの ID */
export function sharedView(game: Game, connected: ReadonlySet<string>): SharedView {
  return {
    gameId: game.id,
    phase: game.phase,
    hostId: game.hostId,
    // token と役職は出さない
    players: game.players.map((p) => ({ id: p.id, name: p.name, connected: connected.has(p.id) })),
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
  };
}
