// 確定した行動を提出順に処理する。テストはそのコミット位置までに反映された状態を調べる（§7、§9 Phase 5）。
import type { Area, AreaState } from './areas.ts';
import { isImplementation, type Action, type CardKind } from './cards.ts';
import type { Player } from './game.ts';
import type { AbilityUse } from './management.ts';
import { progressBonus } from './roles.ts';
import type { Random } from '../types/random.ts';

export type CommitResult =
  | { kind: 'NOT_MERGED'; reason?: 'AREA_COMPLETE' }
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
  if (target.done >= target.required) return { progress: 0, bug: false };
  const ai = action.card === 'AI_IMPLEMENT';
  const before = target.done;
  target.done = Math.min(target.required, target.done + (ai ? 2 : 1) + bonus);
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
  submissionOrder: readonly string[];
  abilityHistory: AbilityUse[];
}

export function runPipeline(game: Pipeline, random: Random): void {
  const order = new Map(game.submissionOrder.map((id, index) => [id, index]));
  const submitted = game.players.filter((player) => player.submission?.executed)
    .sort((a, b) => (order.get(a.id) ?? -1) - (order.get(b.id) ?? -1));
  const firstId = (game.commits.at(-1)?.id ?? 0) + 1;
  const commits: Commit[] = [];
  for (const [index, player] of submitted.entries()) {
    const action = player.submission?.executed;
    if (!action) continue;
    const commit = recordCommit(game, player, action, random, firstId + index);
    if (commit) commits.push(commit);
  }
  game.commits.push(...commits);
}

function recordCommit(game: Pipeline, player: Player, action: Action, random: Random, id: number): Commit | undefined {
  const reviewed = action.card === 'REVIEW' ? game.commits.find((c) => c.id === action.commitId) : undefined;
  const area = action.card === 'REVIEW' ? reviewed?.area : action.area;
  const target = game.areas.find((state) => state.area === area);
  if (target === undefined) return;

  const commit: Commit = {
    id, sprint: game.sprint, playerId: player.id,
    card: action.card, area: target.area, progress: 0, bug: false, intentional: false,
  };
  applyCommit(game, player, action, commit, target, reviewed, random);
  return commit;
}

function applyCommit(
  game: Pipeline, player: Player, action: Action, commit: Commit, target: AreaState,
  reviewed: Commit | undefined, random: Random,
): void {
  if ((isImplementation(action.card) || action.card === 'FIX') && !player.canMerge) {
    commit.result = { kind: 'NOT_MERGED' };
    return;
  }
  if (isImplementation(action.card)) {
    if (target.done >= target.required) {
      commit.result = { kind: 'NOT_MERGED', reason: 'AREA_COMPLETE' };
      return;
    }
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
