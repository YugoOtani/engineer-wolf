// ゲームの操作に使う JSON を検証し、hc へ入力の型を渡す。
import type { Context } from 'hono';

import type { ErrorResponse } from '../../../shared/api.ts';
import { AREAS, type RequiredWork } from '../game/areas.ts';
import { CARD_KINDS, TEST_TIMINGS, type Action } from '../game/cards.ts';
import { ROLES, type RoleCounts } from '../game/roles.ts';
import type { GameSettings } from '../game/settings.ts';
import { CRACK_OPERATIONS, type Command, type CrackOperation } from '../game/sprint.ts';

export function validateAction(value: unknown, c: Context) {
  if (!isRecord(value) || !isOneOf(value.card, CARD_KINDS)) return invalid(c, '出すカードを選んでください');
  if (typeof value.injectBug !== 'boolean') return invalid(c, 'バグを入れるかどうかを選んでください');
  if (value.turn !== undefined && !isId(value.turn)) return invalid(c, '画面を更新してください');
  if (value.card === 'TEST' && !isOneOf(value.timing, TEST_TIMINGS)) return invalid(c, 'テストのタイミングを選んでください');
  const action = readAction(value, value.card, value.injectBug);
  if (!action) return invalid(c, value.card === 'REVIEW' ? '調査するコミットを選んでください' : '作業する開発領域を選んでください');
  return { ...action, turn: value.turn };
}

function readAction(value: Record<string, unknown>, card: Action['card'], injectBug: boolean): Action | undefined {
  if (card === 'REVIEW') return isId(value.commitId) ? { card, commitId: value.commitId, injectBug } : undefined;
  if (!isOneOf(value.area, AREAS)) return undefined;
  if (card === 'TEST') return isOneOf(value.timing, TEST_TIMINGS) ? { card, area: value.area, injectBug, timing: value.timing } : undefined;
  return { card, area: value.area, injectBug };
}

export function validateCommand(value: unknown, c: Context) {
  if (!isRecord(value) || !isId(value.turn)) return invalid(c, '画面を更新してください');
  const command = isRecord(value.command) ? readCommand(value.command) : undefined;
  if (!command) return invalid(c, '操作内容を確認してください');
  return { turn: value.turn, command };
}

function readCommand(value: Record<string, unknown>): Command | undefined {
  switch (value.kind) {
    case 'VOTE':
    case 'APPROVE':
      return typeof value.target === 'string' && value.target ? { kind: value.kind, target: value.target } : undefined;
    case 'READY':
    case 'UNREADY':
    case 'PASS':
      return { kind: value.kind };
    case 'MANAGE':
      return readManagement(value);
    case 'CRACK': {
      const operation = readCrack(value.operation);
      return operation && { kind: 'CRACK', operation };
    }
    case 'EXCHANGE':
      return isSlot(value.slot) ? { kind: 'EXCHANGE', slot: value.slot } : undefined;
    case 'CHAT':
      return readChat(value);
  }
}

function readChat(value: Record<string, unknown>): Command | undefined {
  const { message, to } = value;
  if (typeof message !== 'string') return undefined;
  if (to === undefined) return { kind: 'CHAT', message };
  return typeof to === 'string' && to ? { kind: 'CHAT', message, to } : undefined;
}

/** 開始前の設定。数の範囲は game/settings.ts で確かめる */
export function validateSettings(value: unknown, c: Context) {
  if (!isRecord(value) || !isCount(value.sprintCount)) return invalid(c, 'スプリント数を入力してください');
  const required = value.required === null ? null : readRequired(value.required);
  if (required === undefined) return invalid(c, '必要工数を入力してください');
  const roles = value.roles === null ? null : readRoles(value.roles);
  if (roles === undefined) return invalid(c, '役職の人数を入力してください');
  return { sprintCount: value.sprintCount, required, roles } satisfies GameSettings;
}

function readRequired(value: unknown): RequiredWork | undefined {
  if (!isRecord(value) || !AREAS.every((area) => isCount(value[area]))) return undefined;
  return { FRONTEND: value.FRONTEND as number, BACKEND: value.BACKEND as number, INFRA: value.INFRA as number };
}

function readRoles(value: unknown): RoleCounts | undefined {
  if (!isRecord(value)) return undefined;
  const roles: RoleCounts = {};
  for (const role of ROLES) {
    if (role === 'ENGINEER' || value[role] === undefined) continue;
    const count = value[role];
    if (!isCount(count)) return undefined;
    roles[role] = count;
  }
  return roles;
}

function readManagement(value: Record<string, unknown>): Command | undefined {
  const { target, merge } = value;
  if (target !== undefined && (typeof target !== 'string' || !target)) return undefined;
  if (merge === undefined) return { kind: 'MANAGE', target };
  if (!isRecord(merge) || typeof merge.target !== 'string' || !merge.target || !isOneOf(merge.change, ['REVOKE', 'RESTORE'] as const)) {
    return undefined;
  }
  return { kind: 'MANAGE', target, merge: { target: merge.target, change: merge.change } };
}

function readCrack(value: unknown): CrackOperation | undefined {
  if (!isRecord(value) || !isOneOf(value.kind, CRACK_OPERATIONS)) return undefined;
  if (value.kind === 'CHANGE_CARD') return isSlot(value.slot) ? { kind: value.kind, slot: value.slot } : undefined;
  if (value.kind === 'CHANGE_AREA') return isOneOf(value.area, AREAS) ? { kind: value.kind, area: value.area } : undefined;
  if (value.kind === 'CHANGE_COMMIT') return isId(value.commitId) ? { kind: value.kind, commitId: value.commitId } : undefined;
  return { kind: value.kind };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSlot(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 3;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isOneOf<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return choices.some((choice) => choice === value);
}

function invalid(c: Context, error: string) {
  return c.json({ error } satisfies ErrorResponse, 400);
}
