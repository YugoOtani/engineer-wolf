// 確定した行動を、（前に行う）テスト → 実装 → バグ修正 →（後に行う）テスト → コードレビューの順で処理する（§7、§9 Phase 5）。
import type { Area, AreaState } from './areas.ts';
import { isImplementation, type Action, type CardKind } from './cards.ts';
import type { Player } from './game.ts';
import type { AbilityUse } from './management.ts';
import { progressBonus } from './roles.ts';
import type { Random } from '../types/random.ts';

export type CommitResult =
  | { kind: 'NOT_MERGED' }
  | { kind: 'FIX'; fixed: boolean }
  | { kind: 'TEST'; counts: { area: Area; bugs: number }[] }
  | { kind: 'REVIEW'; commitId: number; bug: boolean };

export interface Commit {
  id: number;
  sprint: number;
  playerId: string;
  card: CardKind;
  area: Area;
  progress: number;
  bug: boolean;
  intentional: boolean;
  crackerId?: string;
  result?: CommitResult;
}

export function implement(
  target: AreaState,
  action: Pick<Action, 'card' | 'injectBug'>,
  random: Random,
  bonus = 0,
  bugMultiplier = 1,
): { progress: number; bug: boolean } {
  const ai = action.card === 'AI_IMPLEMENT';
  const before = target.done;
  target.done = Math.min(target.required, target.done + (ai ? 3 : 1) + bonus);
  const rate = Math.min(1, (ai ? 2 / 3 : 1 / 6) * bugMultiplier);
  const bug = action.injectBug || random() < rate;
  if (bug) target.bugs += 1;
  return { progress: target.done - before, bug };
}

interface Pipeline {
  sprint: number;
  players: readonly Player[];
  areas: AreaState[];
  commits: Commit[];
  approvals: { by: string; target: string }[];
  abilityHistory: AbilityUse[];
}

/** 処理する順。同じ段の行動は参加順に処理する */
const PIPELINE: readonly ((action: Action) => boolean)[] = [
  (action) => action.card === 'TEST' && action.timing === 'BEFORE',
  (action) => isImplementation(action.card),
  (action) => action.card === 'FIX',
  (action) => action.card === 'TEST' && action.timing === 'AFTER',
  (action) => action.card === 'REVIEW',
];

export function runPipeline(game: Pipeline, random: Random): void {
  for (const inStage of PIPELINE) {
    for (const player of game.players) {
      const action = player.submission?.executed;
      if (action && inStage(action)) recordCommit(game, player, action, random);
    }
  }
}

function recordCommit(game: Pipeline, player: Player, action: Action, random: Random): void {
  const reviewed = action.card === 'REVIEW' ? game.commits.find((c) => c.id === action.commitId) : undefined;
  const area = action.card === 'REVIEW' ? reviewed?.area : action.area;
  const target = game.areas.find((state) => state.area === area);
  if (target === undefined) return;

  const commit: Commit = {
    id: game.commits.length + 1, sprint: game.sprint, playerId: player.id,
    card: action.card, area: target.area, progress: 0, bug: false, intentional: false,
  };
  applyCommit(game, player, action, commit, target, reviewed, random);
  game.commits.push(commit);
}

function applyCommit(
  game: Pipeline, player: Player, action: Action, commit: Commit, target: AreaState,
  reviewed: Commit | undefined, random: Random,
): void {
  if ((isImplementation(action.card) || action.card === 'FIX') && !mayMerge(game, player)) {
    commit.result = { kind: 'NOT_MERGED' };
    return;
  }
  if (isImplementation(action.card)) {
    const bonus = progressBonus(player.role, player.specialty, target.area);
    const outcome = implement(target, action, random, bonus, player.role === 'INCOMPETENT' ? 3 : 1);
    Object.assign(commit, outcome, { intentional: action.injectBug });
    if (action.injectBug && player.submission?.crackerId) commit.crackerId = player.submission.crackerId;
    if (bonus > 0) recordAbility(game, player, '専門領域の進捗補正');
    if (player.role === 'INCOMPETENT') recordAbility(game, player, 'バグ発生率の補正');
    if (action.injectBug && !commit.crackerId) recordAbility(game, player, '意図的なバグ混入');
  } else if (action.card === 'FIX') {
    commit.result = { kind: 'FIX', fixed: target.bugs > 0 };
    target.bugs = Math.max(0, target.bugs - 1);
  } else if (action.card === 'TEST') {
    const areas = player.role === 'QA' ? game.areas : [target];
    commit.result = { kind: 'TEST', counts: areas.map(({ area, bugs }) => ({ area, bugs })) };
    if (player.role === 'QA') recordAbility(game, player, '全領域のテスト');
  } else if (reviewed) {
    commit.result = { kind: 'REVIEW', commitId: reviewed.id, bug: reviewed.bug };
  }
}

function recordAbility(game: Pipeline, player: Player, detail: string): void {
  game.abilityHistory.push({ sprint: game.sprint, actorId: player.id, targetId: player.id, detail });
}

function mayMerge(game: Pipeline, player: Player): boolean {
  return player.canMerge || game.approvals.some(({ by, target }) =>
    target === player.id && by !== target && game.players.some((p) => p.id === by && p.canMerge));
}
