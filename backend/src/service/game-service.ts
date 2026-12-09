// ゲームの操作の手順。store からゲームを取り出し、game/ のルールを当てはめて、store に保存する。
// HTTP のことは知らない。失敗は ServiceError の種類で返し、handler/common.ts の errorResponse がステータスコードに置き換える。
// ゲームを保存したら、そのゲームの変化を購読している人に「変わった」とだけ知らせる（中身は GET で取り直してもらう）。
// 変化の購読（SSE の接続）は「画面を開いてつながっている」ことも表す。つながった人・切れた人が出たときも知らせる。

import type { Action } from '../game/cards.ts';
import { Game, newPlayer, type Player } from '../game/game.ts';
import { randomIds } from '../game/ids.ts';
import { privateView, sharedView, type PrivateView, type SharedView } from '../game/view.ts';
import type { GameStore } from '../repository/store.ts';
import type { Credentials } from '../types/credentials.ts';
import type { IdGenerator } from '../types/ids.ts';
import type { Random } from '../types/random.ts';
import { err, ok, type Result } from '../types/result.ts';
import { Presence } from '../util/presence.ts';
import { PubSub, type Unsubscribe } from '../util/pubsub.ts';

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
  /** ゲームの変化の購読者。キーはゲームID */
  readonly #changes: PubSub;
  /** 変化を購読しているプレイヤー（いまつながっている人）。グループはゲームID、メンバーはプレイヤーID */
  readonly #presence = new Presence();

  /**
   * ids と random はテストで固定の値を返すものに差し替える。
   * changes はテストで購読の数を確かめるときに渡す
   */
  constructor(store: GameStore, ids: IdGenerator = randomIds, random: Random = Math.random, changes = new PubSub()) {
    this.#store = store;
    this.#ids = ids;
    this.#random = random;
    this.#changes = changes;
  }

  /** ゲームを作る。作った人がホストになる */
  createGame(hostName: string): ServiceResult<Credentials> {
    const gameId = this.#newGameId();
    if (gameId === undefined) {
      return err({ kind: 'UNAVAILABLE', message: 'ゲームを作れませんでした。しばらくしてからやり直してください' });
    }

    const host = this.#newPlayer(hostName);
    this.#commit(new Game(gameId, host, this.#random));
    return ok({ gameId, playerId: host.id, token: host.token });
  }

  /** ゲームに参加する */
  joinGame(gameId: string, name: string): ServiceResult<Credentials> {
    const game = this.#store.get(gameId);
    if (game === undefined) return err(GAME_NOT_FOUND);

    const result = game.join(this.#newPlayer(name));
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    this.#commit(game);
    return result;
  }

  /** ゲームを始める（ホストだけ） */
  startGame(gameId: string, playerId: string, token: string): ServiceResult<void> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    const { game, me } = found.value;

    const result = game.start(me.id);
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    this.#commit(game);
    return result;
  }

  /** 手札からカードを1枚出し、作業対象を決める（開発フェーズ） */
  submitAction(gameId: string, playerId: string, token: string, action: Action): ServiceResult<void> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    const { game, me } = found.value;

    const result = game.submit(me.id, action);
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    this.#commit(game);
    return result;
  }

  /** 振り返りを終えて、次に進む準備ができたことにする（レトロスペクティブ）。全員がそろうとスプリントを終える */
  markReady(gameId: string, playerId: string, token: string): ServiceResult<void> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    const { game, me } = found.value;

    const result = game.markReady(me.id);
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    this.#commit(game);
    return result;
  }

  /** 準備完了を取り消す（レトロスペクティブ） */
  cancelReady(gameId: string, playerId: string, token: string): ServiceResult<void> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    const { game, me } = found.value;

    const result = game.cancelReady(me.id);
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    this.#commit(game);
    return result;
  }

  /** ゲームから抜ける（開始前だけ）。最後の1人が抜けたら、ゲームを消す */
  leaveGame(gameId: string, playerId: string, token: string): ServiceResult<void> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    const { game, me } = found.value;

    const result = game.leave(me.id);
    if (!result.ok) return err({ kind: 'REJECTED', message: result.error });
    if (game.players.length === 0) this.#store.delete(game.id);
    else this.#commit(game);
    return result;
  }

  /** 全員に同じ内容の状態。参加者だけが見られる */
  getShared(gameId: string, playerId: string, token: string): ServiceResult<SharedView> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    return ok(sharedView(found.value.game, this.#presence.members(gameId)));
  }

  /** 本人だけに見せる状態 */
  getPrivate(gameId: string, playerId: string, token: string): ServiceResult<PrivateView> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;
    return ok(privateView(found.value.game, found.value.me));
  }

  /**
   * ゲームの状態が変わるたびに onChange を呼ぶ（参加者だけ）。何が変わったかは渡さない。
   * 購読しているあいだは、その人を「つながっている」とみなす。
   * 成功すると、購読をやめる関数を返す（やめると「つながっていない」に戻る）
   */
  subscribe(gameId: string, playerId: string, token: string, onChange: () => void): ServiceResult<Unsubscribe> {
    const found = this.#authenticate(gameId, playerId, token);
    if (!found.ok) return found;

    const stopWatching = this.#changes.subscribe(gameId, onChange);
    const disconnect = this.#connect(gameId, found.value.me.id);
    return ok(() => {
      // 自分には切れたことを知らせなくてよいので、先に購読をやめる
      stopWatching();
      disconnect();
    });
  }

  // 変えたゲームを保存し、そのゲームを購読している人に知らせる
  #commit(game: Game): void {
    this.#store.save(game);
    this.#changes.publish(game.id);
  }

  // つながったことを記録し、新しくつながった人なら知らせる。切れたことを記録する関数を返す（2回目からは何もしない）
  #connect(gameId: string, playerId: string): () => void {
    if (this.#presence.connect(gameId, playerId)) this.#changes.publish(gameId);
    let connected = true;
    return () => {
      if (!connected) return;
      connected = false;
      if (this.#presence.disconnect(gameId, playerId)) this.#changes.publish(gameId);
    };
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
    return newPlayer(this.#ids.playerId(), name, this.#ids.token());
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
