// ゲームの操作の手順。store からゲームを取り出し、game/ のルールを当てはめて、store に保存する。
// HTTP のことは知らない。失敗は ServiceError の種類で返し、handler/common.ts の errorResponse がステータスコードに置き換える。

import { Game, type Player } from '../game/game.ts';
import { randomIds } from '../game/ids.ts';
import { privateView, sharedView, type PrivateView, type SharedView } from '../game/view.ts';
import type { GameStore } from '../repository/store.ts';
import type { Credentials } from '../types/credentials.ts';
import type { IdGenerator } from '../types/ids.ts';
import type { Random } from '../types/random.ts';
import { err, ok, type Result } from '../types/result.ts';

/**
 * 失敗の種類。message は画面にそのまま出せる日本語。
 * - NOT_FOUND: ゲームがない
 * - UNAUTHORIZED: 本人だと確かめられない
 * - REJECTED: ルール上できない操作
 * - UNAVAILABLE: サーバー側の都合でできない
 */
export interface ServiceError {
  kind: 'NOT_FOUND' | 'UNAUTHORIZED' | 'REJECTED' | 'UNAVAILABLE';
  message: string;
}

export type ServiceResult<T> = Result<T, ServiceError>;

const GAME_NOT_FOUND: ServiceError = { kind: 'NOT_FOUND', message: 'ゲームが見つかりません。ゲームIDを確かめてください' };

export class GameService {
  readonly #store: GameStore;
  readonly #ids: IdGenerator;
  readonly #random: Random;

  /** ids と random はテストで固定の値を返すものに差し替える */
  constructor(store: GameStore, ids: IdGenerator = randomIds, random: Random = Math.random) {
    this.#store = store;
    this.#ids = ids;
    this.#random = random;
  }

  /** ゲームを作る。作った人がホストになる */
  createGame(hostName: string): ServiceResult<Credentials> {
    const gameId = this.#newGameId();
    if (gameId === undefined) {
      return err({ kind: 'UNAVAILABLE', message: 'ゲームを作れませんでした。しばらくしてからやり直してください' });
    }

    const host = this.#newPlayer(hostName);
    this.#store.save(new Game(gameId, host, this.#random));
    return ok({ gameId, playerId: host.id, token: host.token });
  }

  /** ゲームに参加する */
  joinGame(gameId: string, name: string): ServiceResult<Credentials> {
    const game = this.#store.get(gameId);
    if (game === undefined) return err(GAME_NOT_FOUND);

    const result = game.join(this.#newPlayer(name));
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    this.#store.save(game);
    return result;
  }

  /** ゲームを始める（ホストだけ） */
  startGame(gameId: string, playerId: string, token: string): ServiceResult<void> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    const { game, me } = found.value;

    const result = game.start(me.id);
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    this.#store.save(game);
    return result;
  }

  /** 全員に同じ内容の状態。参加者だけが見られる */
  getShared(gameId: string, playerId: string, token: string): ServiceResult<SharedView> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    return ok(sharedView(found.value.game));
  }

  /** 本人だけに見せる状態 */
  getPrivate(gameId: string, playerId: string, token: string): ServiceResult<PrivateView> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    return ok(privateView(found.value.game, found.value.me));
  }

  // ゲームを取り出し、playerId と token の組が本人のものか確かめる
  #authenticate(gameId: string, playerId: string, token: string): ServiceResult<{ game: Game; me: Player }> {
    const game = this.#store.get(gameId);
    if (game === undefined) return err(GAME_NOT_FOUND);

    const me = game.authenticate(playerId, token);
    if (!me.ok) return err({ kind: 'UNAUTHORIZED', message: me.error });
    return ok({ game, me: me.value });
  }

  #newPlayer(name: string): Player {
    return { id: this.#ids.playerId(), name, token: this.#ids.token(), notices: [] };
  }

  // 使用中のIDと重なったら作り直す。100回続けて重なったら諦めて undefined を返す
  #newGameId(): string | undefined {
    for (let i = 0; i < 100; i++) {
      const id = this.#ids.gameId();
      if (!this.#store.has(id)) return id;
    }
    return undefined;
  }
}
