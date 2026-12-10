// 選挙、フェーズの目安時間と、スプリント中の操作。
import type { Area } from './areas.ts';

export const PHASE_GUIDE_MS = {
  ELECTION: 30_000, PLANNING: 60_000, MANAGEMENT: 30_000,
  DEVELOPMENT: 70_000, RESOLUTION: 25_000, RETRO: 60_000,
} as const;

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

export function voteLeaders(candidates: readonly string[], votes: readonly { target: string }[]): string[] {
  const scores = candidates.map((id) => ({ id, count: votes.filter((v) => v.target === id).length }));
  const highest = Math.max(...scores.map((score) => score.count));
  return scores.filter((score) => score.count === highest).map((score) => score.id);
}
