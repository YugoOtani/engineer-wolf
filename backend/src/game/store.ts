// ゲームをメモリ上に持つ。サーバーは1台だけで動かす前提（AGENTS.md「状態とデプロイ」）。

import { Game } from './game.ts';
import { randomIds, type IdGenerator } from './ids.ts';
import { err, ok, type Result } from './result.ts';

/** 参加した本人にだけ返す、本人だと名乗るための情報 */
export interface Credentials {
  gameId: string;
  playerId: string;
  token: string;
}

export class GameStore {
  readonly #games = new Map<string, Game>();
  readonly #ids: IdGenerator;

  constructor(ids: IdGenerator = randomIds) {
    this.#ids = ids;
  }

  /** ゲームを作る。作った人がホストになる */
  createGame(hostName: string): Result<Credentials> {
    const gameId = this.#newGameId();
    if (gameId === undefined) return err('ゲームを作れませんでした。しばらくしてからやり直してください');

    const host = { id: this.#ids.playerId(), name: hostName, token: this.#ids.token() };
    this.#games.set(gameId, new Game(gameId, host));
    return ok({ gameId, playerId: host.id, token: host.token });
  }

  getGame(gameId: string): Game | undefined {
    return this.#games.get(gameId);
  }

  // 使用中のIDと重なったら作り直す。100回続けて重なったら諦めて undefined を返す
  #newGameId(): string | undefined {
    for (let i = 0; i < 100; i++) {
      const id = this.#ids.gameId();
      if (!this.#games.has(id)) return id;
    }
    return undefined;
  }
}
