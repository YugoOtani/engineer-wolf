// ゲーム1つ分の状態と、状態を変える操作（ルールの本体）。
// - HTTP や認証のことは知らない（それは server.ts の仕事）
// - 誰に何を見せるかも知らない（それは view.ts の仕事）
// - 乱数は外から渡す（テストで結果を固定するため）

import type {
  AreaKey,
  Card,
  CardType,
  CommitSecret,
  DevActionRequest,
  GameResult,
  Phase,
  PublicResult,
  RoleKey,
} from '../../../shared/api.ts';
import {
  AREAS,
  CARDS,
  CI_ORDER,
  HAND_SIZE,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_SPRINT_COUNT,
  MIN_PLAYERS,
  ROLES,
  SPECIALTY_BONUS,
  buildRoleList,
  calcRequiredEffort,
  drawCardType,
  type Rng,
} from './rules.ts';

/** ルール違反の操作。status は HTTP のステータスコードにそのまま使う */
export class GameError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ───────────── サーバー内部だけで使う型（クライアントには view.ts で変換して渡す） ─────────────

export interface Player {
  id: string;
  name: string;
  /** ゲーム開始までは null */
  role: RoleKey | null;
  hand: Card[];
}

export interface AreaState {
  required: number;
  done: number;
  /** 残存バグ数。非公開 */
  bugs: number;
  lastTest: { sprint: number; bugCount: number } | null;
}

/** 検証済みの、開発フェーズの行動 */
export interface DevAction {
  /** null ならパス */
  cardId: string | null;
  area: AreaKey | null;
  targetCommitId: number | null;
  sabotage: boolean;
}

/** CI/CD で処理された行動の記録（パスも含む） */
export interface Commit {
  id: number;
  sprint: number;
  playerId: string;
  cardType: CardType | null;
  area: AreaKey | null;
  targetCommitId: number | null;
  /** 全員に公開する結果 */
  publicResult: PublicResult;
  /** 非公開の事実 */
  secret: CommitSecret;
}

type Listener = (version: number) => void;

export class Game {
  readonly id: string;
  private readonly rng: Rng;

  phase: Phase = 'LOBBY';
  sprint = 0;
  sprintCount = 0;

  /** 配列の順番がそのまま席順（CI/CD の処理順にも使う） */
  players: Player[] = [];
  hostId: string | null = null;

  areas = {} as Record<AreaKey, AreaState>;
  commits: Commit[] = [];

  /** 今のスプリントで提出された行動 */
  devActions = new Map<string, DevAction>();

  /** PLANNING / RETRO で「準備完了」を押した人 */
  readyPlayerIds = new Set<string>();

  result: GameResult | null = null;

  /** 状態が変わるたびに増える番号と、変化を知らせる先（server.ts が SSE で使う） */
  version = 0;
  private listeners = new Set<Listener>();

  private nextCardNumber = 1;

  constructor(options: { id: string; rng?: Rng }) {
    this.id = options.id;
    this.rng = options.rng ?? Math.random;
  }

  // ───────────── 参照用 ─────────────

  getPlayer(playerId: string): Player | null {
    return this.players.find((p) => p.id === playerId) ?? null;
  }

  /** 状態の変化を受け取る関数を登録する。戻り値を呼ぶと登録を解除する */
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // ───────────── ロビー ─────────────

  /** プレイヤーを追加する。最初に入った人がホストになる */
  addPlayer(rawName: unknown): Player {
    this.assertPhase('LOBBY');
    const name = String(rawName ?? '').trim();
    if (name === '' || name.length > MAX_NAME_LENGTH) {
      throw new GameError(400, `名前は1〜${MAX_NAME_LENGTH}文字で入力してください`);
    }
    if (this.players.length >= MAX_PLAYERS) {
      throw new GameError(409, `参加できるのは${MAX_PLAYERS}人までです`);
    }

    const player: Player = { id: `p${this.players.length + 1}`, name, role: null, hand: [] };
    this.players.push(player);
    this.hostId ??= player.id;
    this.notifyChange();
    return player;
  }

  /** ゲームを開始する（RULE.md §8 ゲームの準備）。ホストだけが実行できる */
  start(byPlayerId: string, { sprintCount }: { sprintCount: number }): void {
    this.assertPhase('LOBBY');
    if (byPlayerId !== this.hostId) {
      throw new GameError(403, 'ゲームを開始できるのはホストだけです');
    }
    if (this.players.length < MIN_PLAYERS) {
      throw new GameError(409, `${MIN_PLAYERS}人以上で開始してください`);
    }
    if (!Number.isInteger(sprintCount) || sprintCount < 1 || sprintCount > MAX_SPRINT_COUNT) {
      throw new GameError(400, `スプリント数は1〜${MAX_SPRINT_COUNT}の整数にしてください`);
    }

    // 役職を配る（シャッフルしてから席順に割り当てる）
    const roles = this.shuffle(buildRoleList(this.players.length));
    this.players.forEach((player, index) => {
      player.role = roles[index];
    });

    // 開発領域を初期化する
    const required = calcRequiredEffort(this.players.length, sprintCount);
    for (const area of AREAS) {
      this.areas[area] = { required: required[area], done: 0, bugs: 0, lastTest: null };
    }

    // 初期手札を配る
    for (const player of this.players) {
      this.refillHand(player);
    }

    this.sprintCount = sprintCount;
    this.sprint = 1;
    this.phase = 'PLANNING';
    this.notifyChange();
  }

  // ───────────── PLANNING / RETRO ─────────────

  /** 「準備完了」を記録する。全員そろったら次のフェーズへ進む */
  markReady(playerId: string): void {
    this.assertPhase('PLANNING', 'RETRO');
    this.assertPlayer(playerId);

    this.readyPlayerIds.add(playerId);
    if (this.readyPlayerIds.size === this.players.length) {
      this.readyPlayerIds.clear();
      if (this.phase === 'PLANNING') {
        this.phase = 'DEVELOPMENT';
      } else {
        this.endSprint();
      }
    }
    this.notifyChange();
  }

  // ───────────── DEVELOPMENT ─────────────

  /**
   * 開発フェーズの行動を提出する。全員が提出するまでは何度でも出し直せる。
   * 全員そろった時点で CI/CD を実行し、RETRO へ進む。
   */
  submitDevAction(playerId: string, input: Partial<DevActionRequest> | undefined): void {
    this.assertPhase('DEVELOPMENT');
    const player = this.assertPlayer(playerId);

    this.devActions.set(playerId, this.validateDevAction(player, input ?? {}));

    if (this.devActions.size === this.players.length) {
      this.runCiCd();
      this.phase = 'RETRO';
    }
    this.notifyChange();
  }

  /** 提出内容を検証し、正規化した DevAction を返す（クライアントからの値は信用しない） */
  private validateDevAction(player: Player, input: Partial<DevActionRequest>): DevAction {
    const cardId = input.cardId ?? null;
    const sabotage = input.sabotage === true;

    // パス（RULE.md §13 で可否が未確定。雛形では許可している）
    if (cardId === null) {
      return { cardId: null, area: null, targetCommitId: null, sabotage: false };
    }

    const card = player.hand.find((c) => c.id === cardId);
    if (!card) {
      throw new GameError(400, 'そのカードは手札にありません');
    }
    const { kind } = CARDS[card.type];

    if (sabotage && !(kind === 'implement' && this.roleOf(player).canSabotage)) {
      throw new GameError(400, '意図的なバグ混入はできません');
    }

    if (kind === 'review') {
      const targetCommitId = Number(input.targetCommitId);
      const target = this.commits.find((c) => c.id === targetCommitId);
      if (!target || target.cardType === null || CARDS[target.cardType].kind !== 'implement') {
        throw new GameError(400, 'レビューする実装コミットを指定してください');
      }
      return { cardId, area: null, targetCommitId, sabotage: false };
    }

    const area = input.area;
    if (!area || !AREAS.includes(area)) {
      throw new GameError(400, '開発領域を指定してください');
    }
    return { cardId, area, targetCommitId: null, sabotage };
  }

  // ───────────── CI/CD（Phase 5） ─────────────

  /** 提出された行動を CI_ORDER の順（実装 → バグ修正 → テスト → レビュー）に処理する */
  private runCiCd(): void {
    const queue = this.players.map((player) => ({ player, action: this.devActions.get(player.id)! }));

    // パスは先頭（-1）。それ以外は CI_ORDER の位置で並べる。安定ソートなので同じ種類は席順のまま
    const orderOf = ({ player, action }: { player: Player; action: DevAction }) =>
      action.cardId === null ? -1 : CI_ORDER.indexOf(CARDS[this.cardOf(player, action).type].kind);
    queue.sort((a, b) => orderOf(a) - orderOf(b));

    for (const { player, action } of queue) {
      this.commits.push(this.execute(player, action));
    }
    this.devActions.clear();
  }

  /** 行動を1つ実行し、コミットとして記録する内容を返す */
  private execute(player: Player, action: DevAction): Commit {
    const commit: Commit = {
      id: this.commits.length + 1,
      sprint: this.sprint,
      playerId: player.id,
      cardType: null,
      area: action.area,
      targetCommitId: action.targetCommitId,
      publicResult: {},
      secret: { causedBug: false, intentional: false },
    };
    if (action.cardId === null) return commit; // パス

    const card = this.cardOf(player, action);
    player.hand = player.hand.filter((c) => c.id !== card.id); // 使ったカードを捨てる
    commit.cardType = card.type;

    switch (CARDS[card.type].kind) {
      case 'implement':
        this.implement(player, card, action, commit);
        break;
      case 'fix':
        this.fixBug(action, commit);
        break;
      case 'test':
        this.test(action, commit);
        break;
      case 'review':
        this.review(action, commit);
        break;
    }
    return commit;
  }

  /** 実装（RULE.md §7.1〜7.3）。進捗を足し、確率でバグを1件発生させる */
  private implement(player: Player, card: Card, action: DevAction, commit: Commit): void {
    const cardDef = CARDS[card.type];
    const area = this.areas[action.area!];

    const isSpecialty = this.roleOf(player).specialties.includes(action.area!);
    const progress = cardDef.progress! + (isSpecialty ? SPECIALTY_BONUS : 0);
    const before = area.done;
    area.done = Math.min(area.required, area.done + progress); // 必要工数が上限

    // 意図的な混入を選んだ場合は100%。通常の確率によるバグとは重複しない（最大1件）
    const intentional = action.sabotage;
    const causedBug = intentional || this.rng() < cardDef.bugRate!;
    if (causedBug) area.bugs += 1;

    commit.publicResult = { progress: area.done - before };
    commit.secret = { causedBug, intentional };
  }

  /** バグ修正（RULE.md §7.5）。バグがあれば1件減らす。成否は公開 */
  private fixBug(action: DevAction, commit: Commit): void {
    const area = this.areas[action.area!];
    const fixed = area.bugs > 0;
    if (fixed) area.bugs -= 1;
    commit.publicResult = { fixed };
  }

  /** テスト（RULE.md §7.4）。その時点の残存バグ数を公開する */
  private test(action: DevAction, commit: Commit): void {
    const area = this.areas[action.area!];
    area.lastTest = { sprint: this.sprint, bugCount: area.bugs };
    commit.publicResult = { bugCount: area.bugs };
  }

  /** コードレビュー（RULE.md §7.6）。対象コミットがバグを生んだかを公開する（意図的かどうかは出さない） */
  private review(action: DevAction, commit: Commit): void {
    const target = this.commits.find((c) => c.id === action.targetCommitId)!;
    commit.publicResult = { foundBug: target.secret.causedBug };
  }

  // ───────────── スプリント終了・リリース判定 ─────────────

  /** Phase 7。手札を補充し、最終スプリントならリリース判定をする */
  private endSprint(): void {
    for (const player of this.players) {
      this.refillHand(player);
    }

    if (this.sprint >= this.sprintCount) {
      this.judgeRelease();
      return;
    }
    this.sprint += 1;
    this.phase = 'PLANNING';
  }

  /** リリース判定（RULE.md §12） */
  private judgeRelease(): void {
    const allDone = AREAS.every((key) => this.areas[key].done >= this.areas[key].required);
    const remainingBugs = AREAS.reduce((sum, key) => sum + this.areas[key].bugs, 0);

    this.result = {
      winner: allDone && remainingBugs === 0 ? 'company' : 'spy',
      allDone,
      remainingBugs,
    };
    this.phase = 'FINISHED';
  }

  // ───────────── 小さな部品 ─────────────

  private refillHand(player: Player): void {
    while (player.hand.length < HAND_SIZE) {
      player.hand.push({ id: `c${this.nextCardNumber++}`, type: drawCardType(this.rng) });
    }
  }

  /** 提出された行動で使うカード（提出時に手札にあることを検証済み） */
  private cardOf(player: Player, action: DevAction): Card {
    const card = player.hand.find((c) => c.id === action.cardId);
    if (!card) throw new Error(`card not found: ${action.cardId}`); // 検証済みなので起きないはず
    return card;
  }

  /** ゲーム開始後のプレイヤーの役職定義 */
  private roleOf(player: Player) {
    if (player.role === null) throw new Error(`role not assigned: ${player.id}`);
    return ROLES[player.role];
  }

  /** Fisher–Yates シャッフル（元の配列は変えない） */
  private shuffle<T>(items: T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  private assertPhase(...allowed: Phase[]): void {
    if (!allowed.includes(this.phase)) {
      throw new GameError(409, `今のフェーズ（${this.phase}）ではできない操作です`);
    }
  }

  private assertPlayer(playerId: string): Player {
    const player = this.getPlayer(playerId);
    if (!player) throw new GameError(403, 'このゲームの参加者ではありません');
    return player;
  }

  private notifyChange(): void {
    this.version += 1;
    for (const listener of this.listeners) listener(this.version);
  }
}
