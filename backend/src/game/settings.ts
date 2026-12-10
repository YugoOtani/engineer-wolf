// ホストが開始前に決める設定（スプリント数、必要工数、役職の人数）。決めなかった項目は参加人数から自動で決める。
import { err, ok, type Result } from '../types/result.ts';
import { AREAS, type RequiredWork } from './areas.ts';
import { customTotal, ROLES, type RoleCounts } from './roles.ts';

export interface GameSettings {
  sprintCount: number;
  /** 領域ごとの必要工数。null なら参加人数とスプリント数から計算する（§3） */
  required: RequiredWork | null;
  /** 役職ごとの人数。残りは通常のエンジニアで埋める。null なら参加人数から決める */
  roles: RoleCounts | null;
}

export const DEFAULT_SPRINT_COUNT = 8;
export const MAX_SPRINT_COUNT = 20;
export const MAX_REQUIRED_WORK = 200;
export const MAX_ROLE_COUNT = 20;

export function defaultSettings(): GameSettings {
  return { sprintCount: DEFAULT_SPRINT_COUNT, required: null, roles: null };
}

/** 設定の値が範囲に入っているか。参加人数に合うかは、開始するときに checkComposition で確かめる */
export function checkSettings(settings: GameSettings): Result<void> {
  if (!inRange(settings.sprintCount, 1, MAX_SPRINT_COUNT)) {
    return err(`スプリント数は1〜${MAX_SPRINT_COUNT}にしてください`);
  }
  const required = settings.required;
  if (required !== null && !AREAS.every((area) => inRange(required[area], 1, MAX_REQUIRED_WORK))) {
    return err(`必要工数は各領域1〜${MAX_REQUIRED_WORK}にしてください`);
  }
  const roles = settings.roles;
  if (roles !== null && !ROLES.every((role) => role === 'ENGINEER' || inRange(roles[role] ?? 0, 0, MAX_ROLE_COUNT))) {
    return err(`役職ごとの人数は0〜${MAX_ROLE_COUNT}にしてください`);
  }
  return ok(undefined);
}

/** 役職の人数を決めたときに、その人数で始められるか。敵陣営で実際に妨害できる人が1人は要る */
export function checkComposition(playerCount: number, roles: RoleCounts | null): Result<void> {
  if (roles === null) return ok(undefined);
  if (customTotal(roles) > playerCount) return err('役職の人数の合計が参加人数を超えています');
  if ((roles.SPY ?? 0) + (roles.CRACKER ?? 0) === 0) return err('産業スパイかクラッカーを1人以上入れてください');
  return ok(undefined);
}

function inRange(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}
