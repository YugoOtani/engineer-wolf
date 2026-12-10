// ホストが設定を変えている途中の値。共有データの設定から作り、保存するときに API の形に戻す

import type { SharedView } from '../../api.ts';

type Settings = SharedView['settings'];
type Area = Settings['required'][number]['area'];

/** ホストが人数を決められる役職。通常のエンジニアは残りで埋めるので入れない */
export const CUSTOM_ROLES = [
  'SPY', 'CRACKER', 'INSIDER', 'FRONTEND_ENGINEER', 'BACKEND_ENGINEER', 'INFRA_ENGINEER',
  'FULLSTACK', 'INCOMPETENT', 'IT', 'QA', 'SECURITY',
] as const;
export type CustomRole = (typeof CUSTOM_ROLES)[number];

export interface SettingsDraft {
  sprintCount: number;
  customRequired: boolean;
  required: Record<Area, number>;
  customRoles: boolean;
  roles: Record<CustomRole, number>;
}

export function draftFrom(settings: Settings): SettingsDraft {
  return {
    sprintCount: settings.sprintCount,
    customRequired: settings.customRequired,
    required: Object.fromEntries(settings.required.map((r) => [r.area, r.required])) as Record<Area, number>,
    customRoles: settings.customRoles,
    roles: rolesFrom(settings.roles),
  };
}

/** 自動の構成の「専門エンジニア（領域は抽選）」は、フロントエンド・バックエンド・インフラの順に1人ずつ振り分ける */
function rolesFrom(composition: Settings['roles']): Record<CustomRole, number> {
  const roles = Object.fromEntries(CUSTOM_ROLES.map((role) => [role, 0])) as Record<CustomRole, number>;
  const specialists = ['FRONTEND_ENGINEER', 'BACKEND_ENGINEER', 'INFRA_ENGINEER'] as const;
  for (const { role, count } of composition) {
    if (role === 'SPECIALIST') {
      for (let i = 0; i < count; i++) roles[specialists[i % specialists.length]!] += 1;
    } else if (role !== 'ENGINEER') {
      roles[role] += count;
    }
  }
  return roles;
}

/** 決めた役職の人数の合計（通常のエンジニアを除く） */
export function customRoleTotal(draft: SettingsDraft): number {
  return CUSTOM_ROLES.reduce((sum, role) => sum + draft.roles[role], 0);
}

/** PUT /settings の本文 */
export function settingsBody(draft: SettingsDraft) {
  return {
    sprintCount: draft.sprintCount,
    required: draft.customRequired ? draft.required : null,
    roles: draft.customRoles ? draft.roles : null,
  };
}
