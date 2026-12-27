// 情報の公開範囲（§10、§12）。ゲームの内部状態を直接 API へ出さない。
import { createAreas, type Area } from './areas.ts';
import { handBeforeSubmission } from './management.ts';
import type { Action, CardKind } from './cards.ts';
import type { Commit, CommitResult } from './cicd.ts';
import type { Game, Notice, Phase, Player, SprintProgress } from './game.ts';
import { roleComposition, teamOf, type Role, type RoleCount, type Specialist, type Team } from './roles.ts';
import type { CrackOperation, MergeChange, VoteResult } from './sprint.ts';

export interface SharedPlayerView {
  id: string;
  name: string;
  connected: boolean;
  canMerge: boolean;
  submitted: boolean;
  ready: boolean;
}

export interface SharedAreaView {
  area: Area;
  required: number;
  done: number;
}

export type SprintProgressView = SprintProgress;
export type SharedCommitView = Pick<Commit, 'id' | 'sprint' | 'playerId' | 'card' | 'area'> & {
  card: Exclude<CardKind, 'AI_IMPLEMENT'>;
  result?: CommitResult;
};

export interface ResultView {
  winner: Team;
  players: { id: string; role: Role; team: Team; specialty?: Specialist }[];
  areas: { area: Area; bugs: number }[];
  bugs: { commitId: number; intentional: boolean }[];
  abilities: { sprint: number; actorId: string; targetId: string; detail: string }[];
}

/** ゲームの設定と、それで決まる必要工数と役職の構成。構成は全員に公開する */
export interface SettingsView {
  sprintCount: number;
  required: { area: Area; required: number }[];
  /** 必要工数をホストが決めたか（false なら参加人数から自動） */
  customRequired: boolean;
  roles: RoleCount[];
  /** 役職の人数をホストが決めたか（false なら参加人数から自動） */
  customRoles: boolean;
}

export interface SharedView {
  gameId: string;
  phase: Phase;
  hostId: string;
  sprint: number;
  sprintCount: number;
  turn: number;
  revision: number;
  /** そのフェーズの表示用の目安時刻。 */
  deadline: number | null;
  pmId: string | null;
  settings: SettingsView;
  /** 管理フェーズで確定した人数。誰が確定したかは出さない */
  management: { confirmedCount: number } | null;
  /** 開発の確定フェーズで確定した人数。誰が確定したかは出さない */
  resolution: { confirmedCount: number } | null;
  election: { candidates: string[]; runoff: boolean; voteCount: number } | null;
  /** 直前の投票の結果（候補者ごとの得票数）。誰が誰に入れたかは出さない */
  voteResult: VoteResult | null;
  mergeHistory: { sprint: number; pmId: string; target: string; change: MergeChange }[];
  chat: { id: number; playerId: string; message: string }[];
  players: SharedPlayerView[];
  areas: SharedAreaView[];
  commits: SharedCommitView[];
  progress: SprintProgressView[];
  result: ResultView | null;
}

export interface PrivateView {
  revision: number;
  role: Role | null;
  specialty: Specialist | null;
  notices: Notice[];
  hand: CardKind[];
  /** 直前に手札を補充したときに引いたカード */
  drawn: CardKind[];
  submission: Action | null;
  injectedCommitIds: number[];
  confirmed: boolean;
  vote: string | null;
  passed: boolean;
  exchanged: boolean;
  managementTarget: string | null;
  crack: CrackOperation | null;
  crackTarget?: { hand: CardKind[]; submission: Action | null };
}

export function sharedView(game: Game, connected: ReadonlySet<string>): SharedView {
  const openReady = game.phase === 'PLANNING' || game.phase === 'RETRO';
  const confirmedCount = game.players.filter((p) => p.ready).length;
  return {
    gameId: game.id,
    phase: game.phase,
    hostId: game.hostId,
    sprint: game.sprint,
    sprintCount: game.settings.sprintCount,
    turn: game.turn,
    revision: game.revision,
    deadline: game.deadline,
    pmId: game.pmId,
    settings: settingsView(game),
    management: game.phase === 'MANAGEMENT' ? { confirmedCount } : null,
    resolution: game.phase === 'RESOLUTION' ? { confirmedCount } : null,
    election: electionView(game),
    voteResult: game.voteResult && voteResultView(game.voteResult),
    mergeHistory: game.mergeHistory.map(({ sprint, pmId, target, change }) => ({ sprint, pmId, target, change })),
    chat: game.chat.map(({ id, playerId, message }) => ({ id, playerId, message })),
    players: game.players.map((p) => ({
      id: p.id, name: p.name, connected: connected.has(p.id), canMerge: p.canMerge,
      submitted: p.submission !== undefined || p.passed === true,
      ready: openReady && p.ready,
    })),
    areas: game.areas.map(({ area, required, done }) => ({ area, required, done })),
    commits: game.commits.map(commitView),
    progress: game.progress.map(({ sprint, areas }) => ({ sprint, areas: areas.map(({ area, done }) => ({ area, done })) })),
    result: game.phase === 'FINISHED' ? resultView(game) : null,
  };
}

function settingsView(game: Game): SettingsView {
  const { sprintCount, required, roles } = game.settings;
  const playerCount = game.players.length;
  return {
    sprintCount,
    required: createAreas(playerCount, sprintCount, required).map((a) => ({ area: a.area, required: a.required })),
    customRequired: required !== null,
    roles: roleComposition(playerCount, roles),
    customRoles: roles !== null,
  };
}

function electionView(game: Game): SharedView['election'] {
  if (game.phase !== 'ELECTION') return null;
  return { candidates: [...game.candidates], runoff: game.runoff, voteCount: game.votes.length };
}

function voteResultView({ runoff, counts, pmId, drawn }: VoteResult): VoteResult {
  return { runoff, counts: counts.map(({ playerId, votes }) => ({ playerId, votes })), pmId, drawn };
}

function commitView(commit: Commit): SharedCommitView {
  const { id, sprint, playerId, area } = commit;
  const card = commit.card === 'AI_IMPLEMENT' ? 'IMPLEMENT' : commit.card;
  return { id, sprint, playerId, card, area, ...(commit.result && { result: commitResultView(commit.result) }) };
}

function commitResultView(result: CommitResult): CommitResult {
  switch (result.kind) {
    case 'NOT_MERGED': return { kind: 'NOT_MERGED', ...(result.reason && { reason: result.reason }) };
    case 'FIX': return { kind: 'FIX', fixed: result.fixed };
    case 'TEST': return { kind: 'TEST', counts: result.counts.map(({ area, bugs }) => ({ area, bugs })) };
    case 'REVIEW': return { kind: 'REVIEW', commitId: result.commitId, bug: result.bug };
  }
}

function resultView(game: Game): ResultView | null {
  if (game.winner === undefined) return null;
  return {
    winner: game.winner,
    players: game.players.flatMap(({ id, role, specialty }) =>
      role === undefined ? [] : [{ id, role, team: teamOf(role), ...(specialty && { specialty }) }]),
    areas: game.areas.map(({ area, bugs }) => ({ area, bugs })),
    bugs: game.commits.filter((c) => c.bug).map(({ id, intentional }) => ({ commitId: id, intentional })),
    abilities: game.abilityHistory.map(({ sprint, actorId, targetId, detail }) => ({ sprint, actorId, targetId, detail })),
  };
}

export function privateView(game: Game, me: Player): PrivateView {
  const target = game.phase === 'RESOLUTION' && me.role === 'CRACKER'
    ? game.players.find((player) => player.id === me.managementTarget)
    : undefined;
  const protectedTarget = target && game.players.some((player) => player.role === 'SECURITY' && player.managementTarget === target.id);
  return {
    ...(target && !protectedTarget && { crackTarget: {
      hand: handBeforeSubmission(target),
      submission: target.submission ? actionView({ ...target.submission.chosen, injectBug: false }) : null,
    } }),
    revision: game.revision,
    role: me.role === 'INCOMPETENT' ? (me.specialty ?? 'ENGINEER') : (me.role ?? null),
    specialty: me.role === 'INSIDER' ? (me.specialty ?? null) : null,
    notices: me.notices.map(noticeView),
    hand: [...me.hand],
    drawn: [...(me.drawn ?? [])],
    submission: me.submission ? actionView(me.submission.chosen) : null,
    injectedCommitIds: me.role === 'SPY' ? game.commits.filter((c) =>
      c.playerId === me.id && c.intentional && !c.crackerId).map((c) => c.id) : [],
    confirmed: me.ready,
    vote: game.votes.find((v) => v.by === me.id)?.target ?? null,
    passed: me.passed === true,
    exchanged: me.exchanged === true,
    managementTarget: me.managementTarget ?? null,
    crack: me.crack?.kind === 'CHANGE_CARD' && me.crack.action
      ? { ...me.crack, action: actionView(me.crack.action) }
      : me.crack ? { ...me.crack } : null,
  };
}

function noticeView({ sprint, message, details }: Notice): Notice {
  // 古い保存データの通知には sprint がない
  return { sprint: sprint ?? 0, message, ...(details && { details: [...details] }) };
}

function actionView(action: Action): Action {
  if (action.card === 'REVIEW') return { card: action.card, commitId: action.commitId, injectBug: false };
  if (action.card === 'TEST') return { card: action.card, area: action.area, injectBug: false };
  return { card: action.card, area: action.area, injectBug: action.injectBug };
}
