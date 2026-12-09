// 役職（§4）。骨格の段階では「エンジニア」と「産業スパイ」の2種類だけ。

import type { Random } from '../types/random.ts';
import { shuffle } from '../util/shuffle.ts';

export type Role = 'ENGINEER' | 'SPY';

/** 陣営（§4）。自社陣営（COMPANY）と産業スパイ陣営（SPIES） */
export type Team = 'COMPANY' | 'SPIES';

/** 役職の所属陣営 */
export function teamOf(role: Role): Team {
  return role === 'SPY' ? 'SPIES' : 'COMPANY';
}

/** ゲームを始めるのに必要な人数（仮。§13「参加人数に応じた役職構成」が決まったら見直す） */
export const MIN_PLAYERS = 3;

/** 産業スパイの人数。参加人数の3分の1（切り捨て、最低1人）。仮の値 */
export function spyCount(playerCount: number): number {
  return Math.max(1, Math.floor(playerCount / 3));
}

/** 参加人数ぶんの役職を、ランダムな順に並べて返す。i 番目のプレイヤーに i 番目の役職を割り当てる */
export function dealRoles(playerCount: number, random: Random): Role[] {
  const spies = spyCount(playerCount);
  const roles: Role[] = Array.from({ length: playerCount }, (_, i) => (i < spies ? 'SPY' : 'ENGINEER'));
  return shuffle(roles, random);
}
