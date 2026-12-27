// ゲームの状態とスプリントの進行。公開用のデータは view.ts で作る。
import type { Credentials } from '../types/credentials.ts';
import type { Random } from '../types/random.ts';
import { err, ok, type Result } from '../types/result.ts';
import { createAreas, type Area, type AreaState } from './areas.ts';
import { drawCards, HAND_SIZE, isImplementation, type Action, type CardKind, type Submission } from './cards.ts';
import { runPipeline, type Commit } from './cicd.ts';
import { handBeforeSubmission, recordManagement, reportMonitoring, resolveCracking, type AbilityUse } from './management.ts';
import { judgeRelease } from './release.ts';
import { dealRoles, hiddenSpecialist, MIN_PLAYERS, type Role, type Specialist, type Team } from './roles.ts';
import { checkComposition, checkSettings, defaultSettings, type GameSettings } from './settings.ts';
import { PHASE_GUIDE_MS, voteCounts, voteLeaders, type Command, type CrackOperation, type MergeChange, type Phase, type SprintPhase, type VoteResult } from './sprint.ts';

export type { Phase } from './sprint.ts';

export interface SprintProgress {
  sprint: number;
  areas: { area: Area; done: number }[];
}

/** 本人宛ての通知。sprint はどのスプリントで届いたか（0 はゲームの開始時） */
export interface Notice {
  sprint: number;
  message: string;
  /** 監視結果などの、項目ごとの中身 */
  details?: string[];
}

export interface Player {
  id: string;
  name: string;
  token: string;
  role?: Role;
  specialty?: Specialist;
  notices: Notice[];
  hand: CardKind[];
  /** 直前に手札を補充したときに引いたカード（§9 Phase 7）。次のスプリントの始めに本人に見せる */
  drawn?: CardKind[];
  canMerge: boolean;
  submission?: Submission;
  ready: boolean;
  passed?: boolean;
  exchanged?: boolean;
  managementTarget?: string;
  crack?: CrackOperation;
  cracked?: boolean;
}

export function newPlayer(id: string, name: string, token: string): Player {
  return { id, name, token, notices: [], hand: [], canMerge: false, ready: false };
}

interface Vote { by: string; target: string }
interface MergeDecision { target: string; change: MergeChange }
interface MergeEvent extends MergeDecision { sprint: number; pmId: string }
interface ChatMessage { id: number; playerId: string; message: string }
const CHAT_LIMIT = 100;
type GameSnapshot = {
  [Key in keyof Game as Game[Key] extends (...args: never[]) => unknown ? never : Key]: Game[Key];
};

export class Game {
  readonly id: string;
  hostId: string;
  readonly players: Player[];
  phase: Phase = 'LOBBY';
  sprint = 0;
  turn = 0;
  revision = 0;
  /** 画面に表示する目安時刻。保存データと API では既存の名前を使う。 */
  deadline: number | null = null;
  areas: AreaState[] = [];
  readonly commits: Commit[] = [];
  readonly submissionOrder: string[] = [];
  readonly progress: SprintProgress[] = [];
  winner?: Team;
  pmId: string | null = null;
  candidates: string[] = [];
  runoff = false;
  votes: Vote[] = [];
  /** 直前の投票の結果。次のスプリントの選挙が始まると消す */
  voteResult: VoteResult | null = null;
  mergeDecision?: MergeDecision;
  readonly mergeHistory: MergeEvent[] = [];
  readonly abilityHistory: AbilityUse[] = [];
  readonly chat: ChatMessage[] = [];
  settings: GameSettings = defaultSettings();
  #random: Random;
  #now: () => number;

  constructor(id: string, host: Player, random: Random, now: () => number = Date.now) {
    this.id = id;
    this.hostId = host.id;
    this.players = [host];
    this.#random = random;
    this.#now = now;
  }

  snapshot(): GameSnapshot {
    return structuredClone({ ...this });
  }

  static restore(state: GameSnapshot, random: Random = Math.random, now: () => number = Date.now): Game {
    const { directMessages: _directMessages, approvals: _approvals, ...saved } = state as GameSnapshot & { directMessages?: unknown; approvals?: unknown };
    const game = Object.assign(new Game(saved.id, saved.players[0], random, now), structuredClone(saved));
    for (const player of game.players) {
      if ((player.crack as { kind: string } | undefined)?.kind === 'VIEW_HAND') player.crack = undefined;
    }
    return game;
  }

  join(player: Player): Result<Credentials> {
    if (this.phase !== 'LOBBY') return err('ゲームはすでに始まっています');
    if (this.players.some((p) => p.name === player.name)) return err('同じ名前の人がすでに参加しています');
    this.players.push(player);
    return ok({ gameId: this.id, playerId: player.id, token: player.token });
  }

  leave(playerId: string): Result<void> {
    if (this.phase !== 'LOBBY') return err('ゲームが始まったあとは抜けられません');
    const index = this.players.findIndex((p) => p.id === playerId);
    if (index === -1) return err('このゲームに参加していません');
    this.players.splice(index, 1);
    const nextHost = this.players[0];
    if (playerId === this.hostId && nextHost) this.hostId = nextHost.id;
    return ok(undefined);
  }

  /** 開始前に、ホストがスプリント数・必要工数・役職の人数を決める */
  configure(playerId: string, settings: GameSettings): Result<void> {
    if (playerId !== this.hostId) return err('設定を変えられるのはホストだけです');
    if (this.phase !== 'LOBBY') return err('ゲームはすでに始まっています');
    const checked = checkSettings(settings);
    if (!checked.ok) return checked;
    this.settings = structuredClone(settings);
    return ok(undefined);
  }

  authenticate(playerId: string, token: string): Result<Player> {
    const player = this.#player(playerId);
    if (!player || player.token !== token) return err('プレイヤーを確かめられませんでした。参加し直してください');
    return ok(player);
  }

  start(playerId: string): Result<void> {
    if (playerId !== this.hostId) return err('ゲームを始められるのはホストだけです');
    if (this.phase !== 'LOBBY') return err('ゲームはすでに始まっています');
    if (this.players.length < MIN_PLAYERS) return err(`${MIN_PLAYERS}人以上集まると始められます`);
    const composition = checkComposition(this.players.length, this.settings.roles);
    if (!composition.ok) return composition;

    this.areas = createAreas(this.players.length, this.settings.sprintCount, this.settings.required);
    this.#assignRoles();
    this.#refillHands();
    for (const player of this.players) player.canMerge = true;
    this.#nextSprint();
    return ok(undefined);
  }

  isReviewTarget(commitId: number): boolean {
    return this.commits.some((commit) => commit.id === commitId && commit.sprint < this.sprint
      && isImplementation(commit.card) && commit.result?.kind !== 'NOT_MERGED');
  }

  submit(playerId: string, action: Action): Result<void> {
    if (this.phase !== 'DEVELOPMENT') return err('いまはカードを出せません');
    const player = this.#player(playerId);
    if (!player) return err('このゲームに参加していません');
    if (this.#submitted(player)) return err('このスプリントのカードはもう出しています');
    const verified = this.#checkAction(player, action);
    if (!verified.ok) return verified;
    const handIndex = player.hand.indexOf(action.card);
    player.hand.splice(handIndex, 1);
    player.submission = { chosen: action, executed: action, handIndex };
    this.submissionOrder.push(player.id);
    this.#checkDevelopment();
    return ok(undefined);
  }

  markReady(playerId: string): Result<void> {
    if (this.phase !== 'RETRO') return err('いまは振り返りの時間ではありません');
    const player = this.#player(playerId);
    return player ? this.#ready(player) : err('このゲームに参加していません');
  }

  cancelReady(playerId: string): Result<void> {
    if (this.phase !== 'RETRO') return err('いまは振り返りの時間ではありません');
    const player = this.#player(playerId);
    if (!player) return err('このゲームに参加していません');
    player.ready = false;
    return ok(undefined);
  }

  command(player: Player, command: Command): Result<void> {
    switch (command.kind) {
      case 'VOTE': return this.#vote(player, command.target);
      case 'READY': return this.#ready(player);
      case 'UNREADY': return this.cancelReady(player.id);
      case 'MANAGE': return this.#manage(player, command);
      case 'CRACK': return this.#chooseCrack(player, command.operation);
      case 'EXCHANGE': return this.#exchange(player, command.slot);
      case 'PASS': return this.#pass(player);
      case 'CHAT': return this.#postChat(player, command.message);
    }
  }

  #player(id: string): Player | undefined {
    return this.players.find((p) => p.id === id);
  }

  #checkAction(player: Player, action: Action): Result<void> {
    if (!player.hand.includes(action.card)) return err('そのカードは手札にありません');
    if (action.injectBug && player.role !== 'SPY') return err('意図的なバグ混入は産業スパイだけが選べます');
    if (action.injectBug && !isImplementation(action.card)) return err('意図的なバグ混入は実装時に選べます');
    const target = 'area' in action ? this.areas.find(({ area }) => area === action.area) : undefined;
    if (isImplementation(action.card) && target && target.done >= target.required) {
      return err('必要工数を消化した領域には実装できません');
    }
    if (action.card === 'REVIEW' && !this.isReviewTarget(action.commitId)) {
      return err('過去の反映済み実装コミットを選んでください');
    }
    return ok(undefined);
  }

  #vote(player: Player, target: string): Result<void> {
    if (this.phase !== 'ELECTION') return err('いまは投票できません');
    if (!this.candidates.includes(target)) return err('候補者を選んでください');
    if (this.votes.some((v) => v.by === player.id)) return err('すでに投票しています');
    this.votes.push({ by: player.id, target });
    if (this.votes.length === this.players.length) this.#finishVote();
    return ok(undefined);
  }

  #finishVote(): void {
    const counts = voteCounts(this.candidates, this.votes);
    const leaders = voteLeaders(counts);
    this.votes = [];
    if (leaders.length > 1 && !this.runoff) {
      this.voteResult = { runoff: false, counts, pmId: null, drawn: false };
      this.candidates = leaders;
      this.runoff = true;
      this.#enter('ELECTION');
      return;
    }
    this.pmId = leaders[Math.floor(this.#random() * leaders.length)] ?? leaders[0];
    this.voteResult = { runoff: this.runoff, counts, pmId: this.pmId, drawn: leaders.length > 1 };
    this.#enter('PLANNING');
  }

  #manage(player: Player, command: Extract<Command, { kind: 'MANAGE' }>): Result<void> {
    if (this.phase !== 'MANAGEMENT' || player.ready) return err('いまは管理操作を確定できません');
    if (command.merge && (player.id !== this.pmId || !this.#player(command.merge.target))) {
      return err('権限を変更できるのはPMだけです。変更対象も確認してください');
    }
    if (command.target && !this.#canSetTarget(player, command.target)) {
      return err('このプレイヤーを能力の対象にできません');
    }

    if (command.merge) this.mergeDecision = command.merge;
    player.managementTarget = command.target;
    player.ready = true;
    if (this.#allReady()) this.#finishManagement();
    return ok(undefined);
  }

  #canSetTarget(player: Player, target: string): boolean {
    if (!this.#player(target)) return false;
    return player.role === 'SECURITY' || ((player.role === 'IT' || player.role === 'CRACKER') && target !== player.id);
  }

  #finishManagement(): void {
    this.#applyMergeDecision();
    recordManagement(this);
    this.#enter('DEVELOPMENT');
  }

  #applyMergeDecision(): void {
    const change = this.mergeDecision;
    if (!change || !this.pmId) return;
    const target = this.#player(change.target);
    if (!target) return;
    target.canMerge = change.change === 'RESTORE';
    this.mergeHistory.push({ ...change, sprint: this.sprint, pmId: this.pmId });
  }

  #chooseCrack(player: Player, operation: CrackOperation): Result<void> {
    if (this.phase !== 'RESOLUTION' || player.ready || player.role !== 'CRACKER' || !player.managementTarget) {
      return err('いまはクラッキング操作を選べません');
    }
    if (operation.kind === 'CHANGE_COMMIT' && !this.isReviewTarget(operation.commitId)) {
      return err('過去の反映済み実装コミットを選んでください');
    }
    if (operation.kind === 'CHANGE_CARD' && operation.action) {
      const target = this.#player(player.managementTarget);
      if (target && this.players.some((p) => p.role === 'SECURITY' && p.managementTarget === target.id)) {
        return err('対象の手札を確認できません');
      }
      if (!target?.submission || handBeforeSubmission(target)[operation.slot] !== operation.action.card) {
        return err('対象の手札からカードを選んでください');
      }
      const checked = this.#checkAction({ ...target, hand: handBeforeSubmission(target) }, { ...operation.action, injectBug: false });
      if (!checked.ok) return checked;
      if (operation.action.injectBug && !isImplementation(operation.action.card)) {
        return err('意図的なバグ混入は実装時に選べます');
      }
    }
    player.crack = operation;
    return ok(undefined);
  }

  #exchange(player: Player, slot: number): Result<void> {
    if (this.phase !== 'DEVELOPMENT' || this.#submitted(player) || player.exchanged || !player.hand[slot]) {
      return err('いまは手札を交換できません');
    }
    player.hand[slot] = drawCards(1, this.#random)[0];
    player.exchanged = true;
    return ok(undefined);
  }

  #pass(player: Player): Result<void> {
    if (this.phase !== 'DEVELOPMENT' || this.#submitted(player)) return err('いまはパスできません');
    player.passed = true;
    this.#checkDevelopment();
    return ok(undefined);
  }

  #postChat(player: Player, text: string): Result<void> {
    if (this.phase === 'LOBBY' || this.phase === 'FINISHED') return err('いまはチャットを送れません');
    const message = text.trim();
    if (!message || message.length > 200) return err('200文字までのメッセージを入力してください');
    const id = (this.chat.at(-1)?.id ?? 0) + 1;
    pushLimited(this.chat, { id, playerId: player.id, message }, CHAT_LIMIT);
    return ok(undefined);
  }

  #ready(player: Player): Result<void> {
    if (this.phase !== 'PLANNING' && this.phase !== 'RESOLUTION' && this.phase !== 'RETRO') {
      return err('いまは準備完了にできません');
    }
    player.ready = true;
    if (this.#allReady()) this.#finishReadyPhase(this.phase);
    return ok(undefined);
  }

  #finishReadyPhase(phase: 'PLANNING' | 'RESOLUTION' | 'RETRO'): void {
    if (phase === 'PLANNING') this.#enter('MANAGEMENT');
    if (phase === 'RESOLUTION') this.#startRetro();
    if (phase === 'RETRO') this.#endSprint();
  }

  #allReady(): boolean {
    return this.players.every((player) => player.ready);
  }

  #submitted(player: Player): boolean {
    return player.submission !== undefined || player.passed === true;
  }

  #checkDevelopment(): void {
    if (this.players.every((player) => this.#submitted(player))) this.#finishDevelopment();
  }

  #finishDevelopment(): void {
    this.#enter('RESOLUTION');
  }

  #startRetro(): void {
    resolveCracking(this);
    runPipeline(this, this.#random);
    reportMonitoring(this);
    this.progress.push({ sprint: this.sprint, areas: this.areas.map(({ area, done }) => ({ area, done })) });
    this.#enter('RETRO');
  }

  #endSprint(): void {
    this.#refillHands();
    for (const p of this.players) this.#resetPlayer(p);
    if (this.sprint < this.settings.sprintCount) {
      this.#nextSprint();
      return;
    }
    this.pmId = null;
    this.winner = judgeRelease(this.areas);
    this.phase = 'FINISHED';
    this.turn += 1;
    this.deadline = null;
  }

  #resetPlayer(player: Player): void {
    player.submission = undefined;
    player.ready = false;
    player.passed = false;
    player.exchanged = false;
    player.managementTarget = undefined;
    player.crack = undefined;
    player.cracked = false;
  }

  #nextSprint(): void {
    this.sprint += 1;
    this.submissionOrder.length = 0;
    this.pmId = null;
    this.candidates = this.players.map((player) => player.id);
    this.runoff = false;
    this.votes = [];
    this.voteResult = null;
    this.mergeDecision = undefined;
    this.#enter('ELECTION');
  }

  #enter(phase: SprintPhase): void {
    this.phase = phase;
    this.turn += 1;
    this.deadline = this.#now() + PHASE_GUIDE_MS[phase];
    for (const player of this.players) player.ready = false;
  }

  #assignRoles(): void {
    const roles = dealRoles(this.players.length, this.settings.roles, this.#random);
    this.players.forEach((player, index) => {
      player.role = roles[index];
      if (player.role === 'INCOMPETENT' || player.role === 'INSIDER') player.specialty = hiddenSpecialist(this.#random);
    });
    const opponents = this.players.filter((p) => p.role === 'SPY' || p.role === 'CRACKER');
    for (const player of this.players) {
      if (player.role === 'INSIDER') {
        const allies = opponents.map((p) => `${p.name}（${p.role === 'SPY' ? '産業スパイ' : 'クラッカー'}）`);
        player.notices.push({ sprint: 0, message: `仲間：${allies.join('、')}` });
      }
    }
  }

  #refillHands(): void {
    for (const player of this.players) {
      player.drawn = drawCards(HAND_SIZE - player.hand.length, this.#random);
      player.hand.push(...player.drawn);
    }
  }
}

/** 古いものから捨てて、limit 件までにする */
function pushLimited<T>(list: T[], item: T, limit: number): void {
  list.push(item);
  if (list.length > limit) list.shift();
}
