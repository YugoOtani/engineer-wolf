// 陣営、役職と専門領域（§4〜5）。
import type { Area } from './areas.ts';
import type { Random } from '../types/random.ts';
import { shuffle } from '../util/shuffle.ts';

const SPECIALISTS = ['FRONTEND_ENGINEER', 'BACKEND_ENGINEER', 'INFRA_ENGINEER'] as const;
export type Specialist = (typeof SPECIALISTS)[number];
export type Role = Specialist | 'ENGINEER' | 'FULLSTACK' | 'INCOMPETENT' | 'IT' | 'QA' | 'SECURITY' | 'SPY' | 'CRACKER' | 'INSIDER';
export type Team = 'COMPANY' | 'SPIES';

/** 役職の並び。構成の一覧はこの順に出す */
export const ROLES: readonly Role[] = [
  'ENGINEER', 'FRONTEND_ENGINEER', 'BACKEND_ENGINEER', 'INFRA_ENGINEER', 'FULLSTACK', 'INCOMPETENT',
  'IT', 'QA', 'SECURITY', 'SPY', 'CRACKER', 'INSIDER',
];

/**
 * 構成の1枠。SPECIALIST は、自動で決める構成のうち、どの専門エンジニアになるかを開始時の抽選で決める枠
 */
export type RoleSlot = Role | 'SPECIALIST';

/** ホストが決める、役職ごとの人数。通常のエンジニアは書かず、参加人数の残りで埋める */
export type RoleCounts = Partial<Record<Exclude<Role, 'ENGINEER'>, number>>;

export interface RoleCount {
  role: RoleSlot;
  count: number;
}

const SLOT_ORDER: readonly RoleSlot[] = ['ENGINEER', 'SPECIALIST', ...ROLES.slice(1)];

const SPECIALTIES: Record<Specialist, Area> = {
  FRONTEND_ENGINEER: 'FRONTEND', BACKEND_ENGINEER: 'BACKEND', INFRA_ENGINEER: 'INFRA',
};

export function teamOf(role: Role): Team {
  return role === 'SPY' || role === 'CRACKER' || role === 'INSIDER' ? 'SPIES' : 'COMPANY';
}

export const MIN_PLAYERS = 3;

export function spyCount(playerCount: number): number {
  return Math.max(1, Math.floor(playerCount / 3));
}

/**
 * 役職ごとの人数（公開する構成）。custom があればその人数にし、残りを通常のエンジニアで埋める。
 * なければ参加人数から自動で決める
 */
export function roleComposition(playerCount: number, custom: RoleCounts | null): RoleCount[] {
  return countSlots(plannedSlots(playerCount, custom));
}

/** 構成に合わせて役職を配る。専門エンジニアの枠は、領域を抽選で決める */
export function dealRoles(playerCount: number, custom: RoleCounts | null, random: Random): Role[] {
  const specialists = shuffle([...SPECIALISTS], random);
  let next = 0;
  const roles = plannedSlots(playerCount, custom)
    .map((slot): Role => (slot === 'SPECIALIST' ? specialists[next++ % specialists.length]! : slot));
  return shuffle(roles, random);
}

/** custom の人数の合計（通常のエンジニアを除く） */
export function customTotal(custom: RoleCounts): number {
  return Object.values(custom).reduce((sum, count) => sum + count, 0);
}

function plannedSlots(playerCount: number, custom: RoleCounts | null): RoleSlot[] {
  const slots = custom === null ? automaticSlots(playerCount) : customSlots(custom);
  while (slots.length < playerCount) slots.push('ENGINEER');
  return slots.slice(0, playerCount);
}

function customSlots(custom: RoleCounts): RoleSlot[] {
  return ROLES.flatMap((role) => {
    const count = role === 'ENGINEER' ? 0 : (custom[role] ?? 0);
    return Array.from({ length: count }, () => role);
  });
}

/**
 * 参加人数から決める構成（README の暫定仕様）。敵陣営は3分の1（最低1人）。
 * 6人からは1枠をクラッカー、11人からさらに1枠を内通者にし、自社陣営にセキュリティから順に配る
 */
function automaticSlots(playerCount: number): RoleSlot[] {
  const opponents = spyCount(playerCount);
  const slots: RoleSlot[] = Array.from({ length: opponents }, () => 'SPY');
  if (playerCount >= 6) slots[opponents - 1] = 'CRACKER';
  if (playerCount >= 11) slots[opponents - 2] = 'INSIDER';
  if (playerCount < 6) return slots;
  const company: RoleSlot[] = ['SECURITY', 'QA', 'IT', 'SPECIALIST', 'SPECIALIST', 'SPECIALIST', 'FULLSTACK', 'INCOMPETENT'];
  for (let index = 0; slots.length < playerCount; index++) slots.push(company[index] ?? 'SPECIALIST');
  return slots;
}

function countSlots(slots: readonly RoleSlot[]): RoleCount[] {
  return SLOT_ORDER
    .map((role) => ({ role, count: slots.filter((slot) => slot === role).length }))
    .filter(({ count }) => count > 0);
}

export function hiddenSpecialist(random: Random): Specialist {
  return SPECIALISTS[Math.floor(random() * SPECIALISTS.length)] ?? SPECIALISTS[0];
}

export function progressBonus(role: Role | undefined, specialty: Specialist | undefined, area: Area): number {
  if (role === 'FULLSTACK') return 1;
  if (specialty !== undefined) return SPECIALTIES[specialty] === area ? 1 : 0;
  return SPECIALISTS.some((specialist) => specialist === role && SPECIALTIES[specialist] === area) ? 1 : 0;
}
