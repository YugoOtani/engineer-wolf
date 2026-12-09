// ゲームの本体。HTTP のことは知らない。
// レスポンスに出すときは、この中身をそのまま返さず view.ts を通す。token や役職が漏れないようにするため。

import type { Credentials } from '../types/credentials.ts';
import type { Random } from '../types/random.ts';
import { err, ok, type Result } from '../types/result.ts';
import { dealRoles, MIN_PLAYERS, type Role } from './roles.ts';

/**
 * ゲームの進行段階。
 * - LOBBY: 参加者を集めている
 * - DEVELOPMENT: 開発フェーズ（§9 Phase 4）。骨格では PM選出・プランニング・管理フェーズを飛ばしてここから始める
 */
export type Phase = 'LOBBY' | 'DEVELOPMENT';

/**
 * 本人宛ての通知。監視結果（§5.4）、クラッキングを防いだこと（§5.6）、内通者が知る仲間の正体（§5.9）などを入れる。
 * 骨格の段階ではまだ何も入れない。中身の種類は、その役職を足すときに kind で分けて足す
 */
export interface Notice {
  message: string;
}

export interface Player {
  id: string;
  name: string;
  /** 本人だと確かめるための秘密の値。本人以外に見せない */
  token: string;
  /** 開始したときに割り当てる。本人以外に見せない（§4） */
  role?: Role;
  /** 本人宛ての通知。古い順に並べる。本人以外に見せない */
  notices: Notice[];
}

export class Game {
  readonly id: string;
  /** ホストが抜けると、次に古くから参加している人に替わる */
  hostId: string;
  readonly players: Player[];
  phase: Phase = 'LOBBY';
  readonly #random: Random;

  /** 作った人（host）がホストになり、最初のプレイヤーになる（§8-1） */
  constructor(id: string, host: Player, random: Random) {
    this.id = id;
    this.hostId = host.id;
    this.players = [host];
    this.#random = random;
  }

  /** ゲームに参加する（§8-1）。開始前だけ参加できる。同じゲームに同じ名前の人は入れない */
  join(player: Player): Result<Credentials> {
    if (this.phase !== 'LOBBY') return err('ゲームはすでに始まっています');
    if (this.players.some((p) => p.name === player.name)) return err('同じ名前の人がすでに参加しています');

    this.players.push(player);
    return ok({ gameId: this.id, playerId: player.id, token: player.token });
  }

  /**
   * ゲームから抜ける。開始前だけ抜けられる（始まると役職が決まっているため）。
   * ホストが抜けたら、残った人のうち最も早く参加した人がホストになる。最後の1人が抜けると、参加者は0人になる
   */
  leave(playerId: string): Result<void> {
    if (this.phase !== 'LOBBY') return err('ゲームが始まったあとは抜けられません');
    const index = this.players.findIndex((p) => p.id === playerId);
    if (index === -1) return err('このゲームに参加していません');

    this.players.splice(index, 1);
    const nextHost = this.players[0];
    if (playerId === this.hostId && nextHost !== undefined) this.hostId = nextHost.id;
    return ok(undefined);
  }

  /** playerId と token の組が、このゲームのプレイヤーと合っているか確かめる */
  authenticate(playerId: string, token: string): Result<Player> {
    const player = this.players.find((p) => p.id === playerId);
    if (player === undefined || player.token !== token) {
      return err('プレイヤーを確かめられませんでした。参加し直してください');
    }
    return ok(player);
  }

  /** ゲームを始める（§8）。ホストだけができる。役職を割り当てて第1スプリントに入る */
  start(playerId: string): Result<void> {
    if (playerId !== this.hostId) return err('ゲームを始められるのはホストだけです');
    if (this.phase !== 'LOBBY') return err('ゲームはすでに始まっています');
    if (this.players.length < MIN_PLAYERS) return err(`${MIN_PLAYERS}人以上集まると始められます`);

    // §8-3 役職の割り当て
    const roles = dealRoles(this.players.length, this.#random);
    this.players.forEach((player, i) => {
      player.role = roles[i];
    });
    // §8-7 第1スプリントを始める（必要工数・手札・マージ権限など §8 の残りは段階5で足す）
    this.phase = 'DEVELOPMENT';
    return ok(undefined);
  }
}
