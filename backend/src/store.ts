// ゲームとログイン情報（トークン）をメモリに保存する。
// サーバーを止めると消える（雛形なので DB は使わない）。

import { randomUUID } from 'node:crypto';
import { Game, GameError } from './game/game.ts';

const games = new Map<string, Game>();

/** トークン → 誰か */
const sessions = new Map<string, { gameId: string; playerId: string }>();

/** ゲームを作り、作った人をホストとして参加させる */
export function createGame(hostName: unknown) {
  const game = new Game({ id: randomUUID().slice(0, 8) });
  games.set(game.id, game);
  return joinGame(game.id, hostName);
}

/** ゲームに参加し、以降の操作で使うトークンを発行する */
export function joinGame(gameId: string, name: unknown) {
  const game = getGame(gameId);
  const player = game.addPlayer(name);
  const token = randomUUID();
  sessions.set(token, { gameId: game.id, playerId: player.id });
  return { gameId: game.id, playerId: player.id, token };
}

export function getGame(gameId: string): Game {
  const game = games.get(gameId);
  if (!game) throw new GameError(404, 'ゲームが見つかりません');
  return game;
}

/** トークンからプレイヤーIDを求める。別のゲームのトークンは受け付けない */
export function authenticate(gameId: string, token: string | null): string {
  const session = sessions.get(token ?? '');
  if (!session || session.gameId !== gameId) {
    throw new GameError(401, 'トークンが正しくありません');
  }
  return session.playerId;
}
