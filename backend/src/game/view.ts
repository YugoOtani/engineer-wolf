// 情報の公開範囲（§10、§12）。ゲームの内部状態を直接 API へ出さない。
import type { Area } from './areas.ts';
import type { Action, CardKind } from './cards.ts';
import type { Commit, CommitResult } from './cicd.ts';
import { SPRINT_COUNT, type Game, type Phase, type Player, type SprintProgress } from './game.ts';
import { teamOf, type Role, type Specialist, type Team } from './roles.ts';
import type { CrackOperation, MergeChange } from './sprint.ts';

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
export type SharedCommitView = Pick<Commit, 'id' | 'sprint' | 'playerId' | 'card' | 'area' | 'progress'> & {
  result?: CommitResult;
};

export interface ResultView {
  winner: Team;
  players: { id: string; role: Role; team: Team; specialty?: Specialist }[];
  areas: { area: Area; bugs: number }[];
  bugs: { commitId: number; intentional: boolean }[];
  abilities: { sprint: number; actorId: string; targetId: string; detail: string }[];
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
  election: { candidates: string[]; runoff: boolean; voteCount: number } | null;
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
  notices: { message: string }[];
  hand: CardKind[];
  submission: Action | null;
  injectedCommitIds: number[];
  confirmed: boolean;
  vote: string | null;
  passed: boolean;
  exchanged: boolean;
  managementTarget: string | null;
  crack: CrackOperation | null;
  approved: string[];
}

export function sharedView(game: Game, connected: ReadonlySet<string>): SharedView {
  const openReady = game.phase === 'PLANNING' || game.phase === 'RETRO';
  return {
    gameId: game.id,
    phase: game.phase,
    hostId: game.hostId,
    sprint: game.sprint,
    sprintCount: SPRINT_COUNT,
    turn: game.turn,
    revision: game.revision,
    deadline: game.deadline,
    pmId: game.pmId,
    election: electionView(game),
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

function electionView(game: Game): SharedView['election'] {
  if (game.phase !== 'ELECTION') return null;
  return { candidates: [...game.candidates], runoff: game.runoff, voteCount: game.votes.length };
}

function commitView(commit: Commit): SharedCommitView {
  const { id, sprint, playerId, card, area, progress } = commit;
  return { id, sprint, playerId, card, area, progress, ...(commit.result && { result: commitResultView(commit.result) }) };
}

function commitResultView(result: CommitResult): CommitResult {
  switch (result.kind) {
    case 'NOT_MERGED': return { kind: 'NOT_MERGED' };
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
  return {
    revision: game.revision,
    role: me.role === 'INCOMPETENT' ? (me.specialty ?? 'ENGINEER') : (me.role ?? null),
    specialty: me.role === 'INSIDER' ? (me.specialty ?? null) : null,
    notices: me.notices.map(({ message }) => ({ message })),
    hand: [...me.hand],
    submission: me.submission ? actionView(me.submission.chosen) : null,
    injectedCommitIds: me.role === 'SPY' ? game.commits.filter((c) =>
      c.playerId === me.id && c.intentional && !c.crackerId).map((c) => c.id) : [],
    confirmed: me.ready,
    vote: game.votes.find((v) => v.by === me.id)?.target ?? null,
    passed: me.passed === true,
    exchanged: me.exchanged === true,
    managementTarget: me.managementTarget ?? null,
    crack: me.crack ? { ...me.crack } : null,
    approved: game.approvals.filter((approval) => approval.by === me.id).map((approval) => approval.target),
  };
}

function actionView(action: Action): Action {
  if (action.card === 'REVIEW') return { card: action.card, commitId: action.commitId, injectBug: false };
  return { card: action.card, area: action.area, injectBug: action.injectBug };
}
