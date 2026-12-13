// 管理フェーズで選んだ対象と、開発中の架空のPC操作（§5.4、§5.6、§5.8）。
import type { Area } from './areas.ts';
import { CARD_NAMES, TIMING_NAMES, isImplementation, type Action, type CardKind } from './cards.ts';
import type { Commit } from './cicd.ts';
import type { Player } from './game.ts';
import type { CrackKind, CrackOperation } from './sprint.ts';

export const AREA_NAMES: Record<Area, string> = { FRONTEND: 'フロントエンド', BACKEND: 'バックエンド', INFRA: 'インフラ' };
const OPERATIONS: Record<CrackKind, string> = {
  VIEW_HAND: '手札閲覧', CHANGE_CARD: 'カード変更', CHANGE_AREA: '作業領域変更',
  CHANGE_COMMIT: 'レビュー先変更', INJECT: 'バグ混入', INTERRUPT: '作業中断',
};

export interface AbilityUse {
  sprint: number;
  actorId: string;
  targetId: string;
  detail: string;
}

interface ManagedSprint {
  sprint: number;
  players: readonly Player[];
  commits: readonly Commit[];
  abilityHistory: AbilityUse[];
  isReviewTarget: (commitId: number) => boolean;
}

export function resolveCracking(game: ManagedSprint): void {
  for (const attacker of game.players) {
    if (attacker.role !== 'CRACKER' || !attacker.crack) continue;
    resolveAttack(game, attacker, attacker.crack);
  }
}

function resolveAttack(game: ManagedSprint, attacker: Player, operation: CrackOperation): void {
  const target = game.players.find((player) => player.id === attacker.managementTarget);
  if (!target) return;
  const protector = game.players.find((player) => player.role === 'SECURITY' && player.managementTarget === target.id);
  if (protector) {
    notify(game, attacker, `${target.name}への操作は保護により失敗しました`);
    notify(game, protector, `${target.name}へのクラッキングを防ぎました`);
    notify(game, target, 'あなたへのクラッキングが防がれました');
    recordAbility(game, attacker, target, `クラッキング：${OPERATIONS[operation.kind]}（保護により失敗）`);
    return;
  }
  const success = applyAttack(game, attacker, target, operation);
  recordAbility(game, attacker, target, `クラッキング：${OPERATIONS[operation.kind]}${success ? '' : '（対象なし）'}`);
  if (success && operation.kind !== 'VIEW_HAND') {
    target.cracked = true;
    notify(game, target, `あなたの行動が変更されました：${describe(target.submission?.executed)}`);
  }
  if (success && operation.kind === 'INJECT' && target.submission && !target.submission.chosen.injectBug) {
    target.submission.crackerId = attacker.id;
  }
  if (success && operation.kind === 'VIEW_HAND') target.cracked = true;
  if (!success) notify(game, attacker, `${target.name}への操作に該当する対象がありませんでした`);
}

function applyAttack(game: ManagedSprint, attacker: Player, target: Player, operation: CrackOperation): boolean {
  const submission = target.submission;
  const hand = handBeforeSubmission(target);
  if (operation.kind === 'VIEW_HAND') {
    notify(game, attacker, `${target.name}の手札：${hand.map((card) => CARD_NAMES[card]).join('、')}`);
    return true;
  }
  if (!submission?.executed) return false;

  const changed = changeAction(game, submission.executed, hand, operation);
  if (changed === undefined) return false;
  if (operation.kind === 'CHANGE_CARD' && changed !== null) {
    hand.splice(operation.slot, 1);
    target.hand = hand;
  }
  submission.executed = changed;
  return true;
}

function handBeforeSubmission(target: Player): CardKind[] {
  const hand = [...target.hand];
  const submission = target.submission;
  if (submission) hand.splice(submission.handIndex, 0, submission.chosen.card);
  return hand;
}

function changeAction(
  game: ManagedSprint, action: Action, hand: CardKind[], operation: Exclude<CrackOperation, { kind: 'VIEW_HAND' }>,
): Action | null | undefined {
  switch (operation.kind) {
    case 'CHANGE_CARD': return replaceCard(game, action, hand[operation.slot]);
    case 'CHANGE_AREA':
      return action.card === 'REVIEW' || action.area === operation.area ? undefined : { ...action, area: operation.area };
    case 'CHANGE_COMMIT':
      return action.card === 'REVIEW' && action.commitId !== operation.commitId && game.isReviewTarget(operation.commitId)
        ? { ...action, commitId: operation.commitId }
        : undefined;
    case 'INJECT': return isImplementation(action.card) ? { ...action, injectBug: true } : undefined;
    case 'INTERRUPT': return null;
  }
}

function replaceCard(game: ManagedSprint, action: Action, card: CardKind | undefined): Action | undefined {
  if (!card || card === action.card) return undefined;
  const previous = game.commits.findLast((commit) => isImplementation(commit.card) && commit.result?.kind !== 'NOT_MERGED');
  if (card === 'REVIEW') return previous && { card, commitId: previous.id, injectBug: false };
  const area = action.card === 'REVIEW' ? game.commits.find((commit) => commit.id === action.commitId)?.area : action.area;
  if (area === undefined) return undefined;
  // カードを変えられてテストになったときは、元の決まりどおり実装・修正の後に行う
  if (card === 'TEST') return { card, area, injectBug: false, timing: 'AFTER' };
  return { card, area, injectBug: isImplementation(card) && action.injectBug };
}

export function reportMonitoring(game: ManagedSprint): void {
  for (const monitor of game.players) {
    if (monitor.role !== 'IT') continue;
    const target = game.players.find((player) => player.id === monitor.managementTarget);
    if (!target) continue;
    const { chosen, executed } = target.submission ?? {};
    notify(game, monitor, `${target.name}の監視結果`, [
      `選択：${describe(chosen)}`,
      `実行：${describe(executed)}`,
      `意図的なバグ混入操作：${chosen?.injectBug || executed?.injectBug ? 'あり' : 'なし'}`,
      `クラッキング被害：${target.cracked ? 'あり' : 'なし'}`,
    ]);
  }
}

export function recordManagement(game: ManagedSprint): void {
  for (const actor of game.players) {
    const target = game.players.find((player) => player.id === actor.managementTarget);
    if (!target) continue;
    if (actor.role === 'IT') recordAbility(game, actor, target, 'PC監視');
    if (actor.role === 'SECURITY') recordAbility(game, actor, target, 'PC保護');
    if (actor.role === 'CRACKER') recordAbility(game, actor, target, 'クラッキング対象の指定');
  }
}

function notify(game: ManagedSprint, player: Player, message: string, details?: string[]): void {
  player.notices.push({ sprint: game.sprint, message, ...(details && { details }) });
}

function recordAbility(game: ManagedSprint, actor: Player, target: Player, detail: string): void {
  game.abilityHistory.push({ sprint: game.sprint, actorId: actor.id, targetId: target.id, detail });
}

function describe(action: Action | null | undefined): string {
  if (!action) return 'なし';
  const target = action.card === 'REVIEW' ? `コミット #${action.commitId}` : AREA_NAMES[action.area];
  const timing = action.card === 'TEST' ? `、${TIMING_NAMES[action.timing]}` : '';
  return `${CARD_NAMES[action.card]}（${target}${timing}）`;
}
