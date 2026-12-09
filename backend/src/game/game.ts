// ゲームの本体。HTTP のことは知らない。
// レスポンスに出すときは、この中身をそのまま返さず view.ts を通す。token や役職が漏れないようにするため。

import type { Credentials } from '../types/credentials.ts';
import type { Random } from '../types/random.ts';
import { err, ok, type Result } from '../types/result.ts';
import { createAreas, type Area, type AreaState } from './areas.ts';
import { drawCards, HAND_SIZE, type Action, type CardKind, type Submission } from './cards.ts';
import { implement, type Commit } from './cicd.ts';
import { judgeRelease } from './release.ts';
import { dealRoles, MIN_PLAYERS, type Role, type Team } from './roles.ts';

/** スプリント数（§1。暫定） */
export const SPRINT_COUNT = 2;

/**
 * ゲームの進行段階。
 * - LOBBY: 参加者を集めている
 * - DEVELOPMENT: 開発フェーズ（§9 Phase 4）。骨格では PM選出・プランニング・管理フェーズを飛ばしてここから始める。
 *   全員がカードを出したら CI/CD（§9 Phase 5）を処理し、レトロスペクティブに入る
 * - RETRO: レトロスペクティブ（§9 Phase 6）。スプリントの結果を見て話し合う。
 *   全員が準備完了にしたらスプリントを終え（§9 Phase 7）、次のスプリントの開発フェーズに入る。最終スプリントならリリース判定をする
 * - FINISHED: 最終スプリントが終わり、リリース判定（§12）をした
 */
export type Phase = 'LOBBY' | 'DEVELOPMENT' | 'RETRO' | 'FINISHED';

/** スプリントの CI/CD を終えた時点の、開発領域ごとの進捗。そのスプリントでどれだけ進んだかを、前のスプリントと比べて出すのに使う */
export interface SprintProgress {
  sprint: number;
  areas: { area: Area; done: number }[];
}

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
  /** 手札（§7）。本人以外に見せない */
  hand: CardKind[];
  /** マージ権限（§6.1）。始めたときに全員に付ける（§8-5）。全員に公開する */
  canMerge: boolean;
  /** このスプリントで提出した行動（§9 Phase 4）。まだなら undefined。中身は本人以外に見せない */
  submission?: Submission;
  /** レトロスペクティブ（§9 Phase 6）で、次に進む準備ができたか。スプリントを終えたら false に戻す。全員に公開する */
  ready: boolean;
}

/** 参加したばかりのプレイヤー。役職・手札・マージ権限は、始めたときに配る */
export function newPlayer(id: string, name: string, token: string): Player {
  return { id, name, token, notices: [], hand: [], canMerge: false, ready: false };
}

export class Game {
  readonly id: string;
  /** ホストが抜けると、次に古くから参加している人に替わる */
  hostId: string;
  readonly players: Player[];
  phase: Phase = 'LOBBY';
  /** いまのスプリント（1 から SPRINT_COUNT）。始まる前は 0 */
  sprint = 0;
  /** 開発領域（§3）。始まる前は空 */
  areas: AreaState[] = [];
  /** コミット履歴（§3）。すべての開発領域の分を古い順に並べる */
  readonly commits: Commit[] = [];
  /** スプリントごとの、CI/CD を終えた時点の進捗。古い順 */
  readonly progress: SprintProgress[] = [];
  /** リリース判定（§12）で勝った陣営。終わるまでは undefined */
  winner?: Team;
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

  /** ゲームを始める（§8）。ホストだけができる。準備をして第1スプリントに入る */
  start(playerId: string): Result<void> {
    if (playerId !== this.hostId) return err('ゲームを始められるのはホストだけです');
    if (this.phase !== 'LOBBY') return err('ゲームはすでに始まっています');
    if (this.players.length < MIN_PLAYERS) return err(`${MIN_PLAYERS}人以上集まると始められます`);

    // §8-2 必要工数を決め、§8-6 進捗とバグ数を0にする
    this.areas = createAreas(this.players.length, SPRINT_COUNT);
    this.#assignRoles(); // §8-3
    this.#dealHands(); // §8-4
    this.#grantMergeRights(); // §8-5
    // §8-7 第1スプリントを始める（PM選出・プランニング・管理フェーズはあとで足すので、開発フェーズから始める）
    this.sprint = 1;
    this.phase = 'DEVELOPMENT';
    return ok(undefined);
  }

  /**
   * 手札からカードを1枚出し、作業対象を決める（§9 Phase 4）。
   * 1スプリントに1回だけ出せ、出したあとは変えられない。出したカードは手札から除く。
   * 全員が出したら、CI/CD を処理してレトロスペクティブに入る
   */
  submit(playerId: string, action: Action): Result<void> {
    if (this.phase !== 'DEVELOPMENT') return err('いまはカードを出せません');
    const player = this.players.find((p) => p.id === playerId);
    if (player === undefined) return err('このゲームに参加していません');
    if (player.submission !== undefined) return err('このスプリントのカードはもう出しています');
    const cardIndex = player.hand.indexOf(action.card);
    if (cardIndex === -1) return err('そのカードは手札にありません');
    if (action.injectBug && player.role !== 'SPY') return err('意図的なバグ混入は産業スパイだけが選べます');

    player.hand.splice(cardIndex, 1);
    // クラッカー（§5.8）を足すまでは、選んだ行動がそのまま実行される
    player.submission = { chosen: action, executed: action };
    if (this.players.every((p) => p.submission !== undefined)) this.#startRetro();
    return ok(undefined);
  }

  /**
   * レトロスペクティブ（§9 Phase 6）を終えて、次に進む準備ができたことにする。すでに準備完了でもよい。
   * 全員が準備完了になったら、スプリントを終える
   */
  markReady(playerId: string): Result<void> {
    const player = this.#retroPlayer(playerId);
    if (!player.ok) return player;

    player.value.ready = true;
    if (this.players.every((p) => p.ready)) this.#endSprint();
    return ok(undefined);
  }

  /** 準備完了を取り消す（まだ話し合いたいとき）。準備完了でなくてもよい。全員がそろってスプリントを終えたあとは取り消せない */
  cancelReady(playerId: string): Result<void> {
    const player = this.#retroPlayer(playerId);
    if (!player.ok) return player;

    player.value.ready = false;
    return ok(undefined);
  }

  // レトロスペクティブのあいだだけ、準備完了を変えられる
  #retroPlayer(playerId: string): Result<Player> {
    if (this.phase !== 'RETRO') return err('いまは振り返りの時間ではありません');
    const player = this.players.find((p) => p.id === playerId);
    if (player === undefined) return err('このゲームに参加していません');
    return ok(player);
  }

  // 全員の行動がそろったら、CI/CD を処理し、その時点の進捗を残して、レトロスペクティブに入る
  #startRetro(): void {
    this.#runCiCd(); // §9 Phase 5
    this.#recordProgress();
    this.phase = 'RETRO'; // §9 Phase 6
  }

  // §9 Phase 7 スプリントを終える。最終スプリントならリリース判定をし、そうでなければ次のスプリントの開発フェーズに入る
  #endSprint(): void {
    this.#refillHands();
    this.#clearSubmissions();
    this.#clearReady();
    if (this.sprint < SPRINT_COUNT) this.#nextSprint();
    else this.#release(); // §12
  }

  #nextSprint(): void {
    this.sprint += 1;
    this.phase = 'DEVELOPMENT';
  }

  // §9 Phase 5 確定した行動を処理する。いまは実装（Phase 5-1）だけ。
  // コミットの並びから誰が先に出したかが分からないよう、出した順ではなく参加した順に処理する
  #runCiCd(): void {
    for (const player of this.players) this.#implement(player);
  }

  // 実行される行動（executed）を処理し、コミットを残す
  #implement(player: Player): void {
    const action = player.submission?.executed;
    const target = this.areas.find((a) => a.area === action?.area);
    if (action === undefined || target === undefined) return;

    const { progress, bug } = implement(target, action, this.#random);
    this.commits.push({
      id: this.commits.length + 1,
      sprint: this.sprint,
      playerId: player.id,
      card: action.card,
      area: action.area,
      progress,
      bug,
      intentional: action.injectBug,
    });
  }

  // §9 Phase 7 消費したカードを補充し、手札を HAND_SIZE 枚に戻す。未使用のカードは持ち越す
  #refillHands(): void {
    for (const player of this.players) {
      player.hand.push(...drawCards(HAND_SIZE - player.hand.length, this.#random));
    }
  }

  #recordProgress(): void {
    this.progress.push({ sprint: this.sprint, areas: this.areas.map((a) => ({ area: a.area, done: a.done })) });
  }

  #clearSubmissions(): void {
    for (const player of this.players) player.submission = undefined;
  }

  #clearReady(): void {
    for (const player of this.players) player.ready = false;
  }

  // §12 リリース判定をして、ゲームを終える
  #release(): void {
    this.winner = judgeRelease(this.areas);
    this.phase = 'FINISHED';
  }

  // §8-3 役職を割り当てる
  #assignRoles(): void {
    const roles = dealRoles(this.players.length, this.#random);
    this.players.forEach((player, i) => {
      player.role = roles[i];
    });
  }

  // §8-4 初期手札を配る
  #dealHands(): void {
    for (const player of this.players) player.hand = drawCards(HAND_SIZE, this.#random);
  }

  // §8-5 全員にマージ権限を付ける
  #grantMergeRights(): void {
    for (const player of this.players) player.canMerge = true;
  }
}
