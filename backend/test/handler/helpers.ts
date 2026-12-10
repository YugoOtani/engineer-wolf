// API のテストで共通に使うもの（*.test.ts ではないので、これ自体はテストとして実行されない）

import assert from 'node:assert/strict';
import { createApp } from '../../src/handler/main.ts';
import type { Command } from '../../src/game/sprint.ts';
import { GameStore } from '../../src/repository/store.ts';
import { GameService } from '../../src/service/game-service.ts';
import { PubSub } from '../../src/util/pubsub.ts';

export type App = ReturnType<typeof createApp>;

export interface Creds {
  gameId: string;
  playerId: string;
  token: string;
}

/**
 * ゲームIDは常に ABC234、プレイヤーIDとトークンは連番、乱数は 0 に固定した app。
 * changes を渡すと、SSE の購読の数を外から確かめられる
 */
export function fixedApp(changes = new PubSub()): App {
  let n = 0;
  const ids = {
    gameId: () => 'ABC234',
    playerId: () => `player-${++n}`,
    token: () => `token-${++n}`,
  };
  return createApp(new GameService(new GameStore(), ids, () => 0, changes));
}

export function postJson(app: App, path: string, body: string) {
  return app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
}

/** ホストがゲームを作り、ほかに (count - 1) 人が参加する。全員の Credentials を返す（先頭がホスト） */
export async function setupGame(app: App, count: number): Promise<Creds[]> {
  const host = (await (await postJson(app, '/api/games', JSON.stringify({ name: 'P1' }))).json()) as Creds;
  const all = [host];
  for (let n = 2; n <= count; n++) {
    const res = await postJson(app, `/api/games/${host.gameId}/players`, JSON.stringify({ name: `P${n}` }));
    all.push((await res.json()) as Creds);
  }
  return all;
}

export function postStart(app: App, gameId: string, headers: Record<string, string>) {
  return app.request(`/api/games/${gameId}/start`, { method: 'POST', headers });
}

export function authHeaders(me: Creds): Record<string, string> {
  return { 'X-Player-Id': me.playerId, 'X-Player-Token': me.token };
}

export function postCommand(app: App, me: Creds, turn: number, command: Command) {
  return app.request(`/api/games/${me.gameId}/commands`, {
    method: 'POST', headers: { ...authHeaders(me), 'Content-Type': 'application/json' },
    body: JSON.stringify({ turn, command }),
  });
}

export async function commandForAll(app: App, players: Creds[], command: Command): Promise<void> {
  const host = players[0];
  const res = await app.request(`/api/games/${host.gameId}/shared`, { headers: authHeaders(host) });
  const { turn } = await res.json() as { turn: number };
  for (const player of players) {
    const response = await postCommand(app, player, turn, command);
    assert.equal(response.status, 204, await response.text());
  }
}

export async function enterDevelopment(app: App, players: Creds[]): Promise<void> {
  await commandForAll(app, players, { kind: 'VOTE', target: players[0].playerId });
  await commandForAll(app, players, { kind: 'READY' });
  await commandForAll(app, players, { kind: 'MANAGE' });
}
