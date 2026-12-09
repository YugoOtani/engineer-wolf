// ゲームの保存と取り出しだけを行う。ID を作る、ルールを当てはめる、といったことはしない（service/ で行う）。
// 今はメモリ上に持つ。サーバーは1台だけで動かす前提（AGENTS.md「状態とデプロイ」）。

import type { Game } from '../game/game.ts';

export class GameStore {
  readonly #games = new Map<string, Game>();

  get(gameId: string): Game | undefined {
    return this.#games.get(gameId);
  }

  has(gameId: string): boolean {
    return this.#games.has(gameId);
  }

  /** 新しいゲームも、変更したゲームも、これで保存する */
  save(game: Game): void {
    this.#games.set(game.id, game);
  }

  delete(gameId: string): void {
    this.#games.delete(gameId);
  }
}
