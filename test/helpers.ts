// テスト用の小さな道具。

import type { Card, CardType, DevActionRequest, RoleKey } from '../src/shared/api.ts';
import { Game } from '../src/game/game.ts';
import type { Rng } from '../src/game/rules.ts';

/** いつも同じ値を返す乱数。0.99 ならバグは起きず、0 なら実装のたびにバグが起きる */
export const NEVER_BUG: Rng = () => 0.99;
export const ALWAYS_BUG: Rng = () => 0;

/**
 * 開始済みのゲームを作る。役職は roles の順に p1, p2, ... へ割り当て直す。
 * 手札は役職と同様にテスト側で setHand() を使って決める。
 */
export function startGame(options: { roles: RoleKey[]; sprintCount?: number; rng?: Rng }): Game {
  const game = new Game({ id: 'test', rng: options.rng ?? NEVER_BUG });
  options.roles.forEach((_, i) => game.addPlayer(`プレイヤー${i + 1}`));
  game.start('p1', { sprintCount: options.sprintCount ?? 8 });
  game.players.forEach((player, i) => {
    player.role = options.roles[i];
  });
  return game;
}

/** 手札を決め打ちする。カードIDは「プレイヤーID-番号」（例: p1-0） */
export function setHand(game: Game, playerId: string, types: CardType[]): Card[] {
  const hand = types.map((type, i) => ({ id: `${playerId}-${i}`, type }));
  game.getPlayer(playerId)!.hand = hand;
  return hand;
}

/** 全員を「準備完了」にする */
export function allReady(game: Game): void {
  for (const player of game.players) game.markReady(player.id);
}

/**
 * PLANNING から開発フェーズを1回分進める（終わると RETRO になる）。
 * actions に書かなかったプレイヤーはパスする。
 */
export function playDevelopment(game: Game, actions: Record<string, DevActionRequest>): void {
  allReady(game); // PLANNING → DEVELOPMENT
  for (const player of game.players) {
    game.submitDevAction(player.id, actions[player.id] ?? { cardId: null });
  }
}

/** 6人ゲームの標準的な役職の並び（p5, p6 が産業スパイ） */
export const SIX_ROLES: RoleKey[] = [
  'FRONTEND_ENGINEER',
  'BACKEND_ENGINEER',
  'INFRA_ENGINEER',
  'FULLSTACK_ENGINEER',
  'SPY',
  'SPY',
];
