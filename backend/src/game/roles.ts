// 陣営、役職と専門領域（§4〜5）。
import type { Area } from './areas.ts';
import type { Random } from '../types/random.ts';
import { shuffle } from '../util/shuffle.ts';

const SPECIALISTS = ['FRONTEND_ENGINEER', 'BACKEND_ENGINEER', 'INFRA_ENGINEER'] as const;
export type Specialist = (typeof SPECIALISTS)[number];
export type Role = Specialist | 'ENGINEER' | 'FULLSTACK' | 'INCOMPETENT' | 'IT' | 'QA' | 'SECURITY' | 'SPY' | 'CRACKER' | 'INSIDER';
export type Team = 'COMPANY' | 'SPIES';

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

export function dealRoles(playerCount: number, random: Random): Role[] {
  const opponents = spyCount(playerCount);
  const roles: Role[] = Array.from({ length: opponents }, () => 'SPY');
  if (playerCount >= 6) roles[opponents - 1] = 'CRACKER';
  if (playerCount >= 11) roles[opponents - 2] = 'INSIDER';
  const specialists = shuffle([...SPECIALISTS], random);
  const company: Role[] = playerCount < 6 ? [] : ['SECURITY', 'QA', 'IT', ...specialists, 'FULLSTACK', 'INCOMPETENT'];
  while (roles.length < playerCount) {
    const index = roles.length - opponents;
    roles.push(company[index] ?? (playerCount < 6 ? 'ENGINEER' : specialists[index % specialists.length]));
  }
  return shuffle(roles, random);
}

export function hiddenSpecialist(random: Random): Specialist {
  return SPECIALISTS[Math.floor(random() * SPECIALISTS.length)] ?? SPECIALISTS[0];
}

export function progressBonus(role: Role | undefined, specialty: Specialist | undefined, area: Area): number {
  if (role === 'FULLSTACK') return 1;
  if (specialty !== undefined) return SPECIALTIES[specialty] === area ? 1 : 0;
  return SPECIALISTS.some((specialist) => specialist === role && SPECIALTIES[specialist] === area) ? 1 : 0;
}
