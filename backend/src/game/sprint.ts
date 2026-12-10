// 選挙、フェーズの目安時間と、スプリント中の操作。
import type { Area } from './areas.ts';

export const PHASE_GUIDE_MS = {
  ELECTION: 30_000, PLANNING: 60_000, MANAGEMENT: 30_000,
  DEVELOPMENT: 70_000, RESOLUTION: 25_000, RETRO: 60_000,
} as const;

export interface VoteCount { playerId: string; votes: number }

/**
 * 直前の投票の結果（§6）。誰が誰に入れたかは持たず、候補者ごとの得票数だけを持つ。
 * pmId が null なら、同票のため再投票になった。drawn は再投票でも同票で、抽選で決めたか
 */
export interface VoteResult { runoff: boolean; counts: VoteCount[]; pmId: string | null; drawn: boolean }

export type SprintPhase = keyof typeof PHASE_GUIDE_MS;
export type Phase = 'LOBBY' | SprintPhase | 'FINISHED';
export type MergeChange = 'REVOKE' | 'RESTORE';
export const CRACK_OPERATIONS = ['VIEW_HAND', 'CHANGE_CARD', 'CHANGE_AREA', 'CHANGE_COMMIT', 'INJECT', 'INTERRUPT'] as const;
export type CrackKind = (typeof CRACK_OPERATIONS)[number];

export type CrackOperation =
  | { kind: 'CHANGE_CARD'; slot: number }
  | { kind: 'CHANGE_AREA'; area: Area }
  | { kind: 'CHANGE_COMMIT'; commitId: number }
  | { kind: Exclude<CrackKind, 'CHANGE_CARD' | 'CHANGE_AREA' | 'CHANGE_COMMIT'> };

export type Command =
  | { kind: 'VOTE'; target: string }
  | { kind: 'READY' }
  | { kind: 'UNREADY' }
  | { kind: 'MANAGE'; target?: string; merge?: { target: string; change: MergeChange } }
  | { kind: 'APPROVE'; target: string }
  | { kind: 'CRACK'; operation: CrackOperation }
  | { kind: 'EXCHANGE'; slot: number }
  | { kind: 'PASS' }
  | { kind: 'CHAT'; message: string; to?: string };

/** 候補者ごとの得票数。候補者の順に並べる */
export function voteCounts(candidates: readonly string[], votes: readonly { target: string }[]): VoteCount[] {
  return candidates.map((playerId) => ({ playerId, votes: votes.filter((v) => v.target === playerId).length }));
}

export function voteLeaders(counts: readonly VoteCount[]): string[] {
  const highest = Math.max(...counts.map((count) => count.votes));
  return counts.filter((count) => count.votes === highest).map((count) => count.playerId);
}
