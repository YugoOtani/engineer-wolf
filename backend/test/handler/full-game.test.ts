import assert from 'node:assert/strict';
import { it } from 'node:test';

import { DEFAULT_SPRINT_COUNT as SPRINT_COUNT } from '../../src/game/settings.ts';
import type { SharedView, PrivateView } from '../../src/game/view.ts';
import { authHeaders, commandForAll, enterDevelopment, fixedApp, postCommand, postStart, setupGame, type App, type Creds } from './helpers.ts';

async function view<T>(app: App, me: Creds, kind: 'shared' | 'private'): Promise<T> {
  const response = await app.request(`/api/games/${me.gameId}/${kind}`, { headers: authHeaders(me) });
  assert.equal(response.status, 200);
  return await response.json() as T;
}

it('開始後に名前で既存プレイヤーに復帰できる', async () => {
  const app = fixedApp();
  const [host, guest] = await setupGame(app, 3);
  assert.equal((await postStart(app, host.gameId, authHeaders(host))).status, 204);
  const before = await view<PrivateView>(app, guest, 'private');
  const path = `/api/games/${host.gameId}`;
  const resume = (name: string) => app.request(`${path}/players`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }),
  });
  const resumed = await resume('P2');
  assert.equal(resumed.status, 200);
  const credentials = await resumed.json() as Creds;
  assert.equal(credentials.playerId, guest.playerId);
  assert.notEqual(credentials.token, guest.token);
  assert.equal((await app.request(`${path}/private`, { headers: authHeaders(guest) })).status, 401);
  const after = await view<PrivateView>(app, credentials, 'private');
  assert.equal(after.role, before.role);
  assert.deepEqual(after.hand, before.hand);
  assert.equal((await resume('P2')).status, 400);
  assert.equal((await resume('未参加')).status, 400);
});

it('17人が API から8スプリント遊べ、終了前の公開データに役職や手札を含まない', async () => {
  const app = fixedApp();
  const players = await setupGame(app, 17);
  const [host] = players;
  const settings = await app.request(`/api/games/${host.gameId}/settings`, {
    method: 'PUT', headers: { ...authHeaders(host), 'Content-Type': 'application/json' },
    body: JSON.stringify({ sprintCount: SPRINT_COUNT, required: { FRONTEND: 20, BACKEND: 200, INFRA: 20 }, roles: null }),
  });
  assert.equal(settings.status, 204);
  assert.equal((await postStart(app, host.gameId, authHeaders(host))).status, 204);

  const initial = await view<SharedView>(app, host, 'shared');
  const personal = await Promise.all(players.map((me) => view<PrivateView>(app, me, 'private')));
  assert.equal(initial.players.length, 17);
  assert.equal(personal.every((data) => data.hand.length === 3), true);
  assert.equal(initial.players.some((player) => 'role' in player || 'hand' in player || 'token' in player), false);

  for (let sprint = 1; sprint <= SPRINT_COUNT; sprint++) {
    await enterDevelopment(app, players);
    const current = await view<SharedView>(app, host, 'shared');
    if (sprint === 1) {
      const stale = await postCommand(app, host, initial.turn, { kind: 'PASS' });
      assert.equal(stale.status, 400);
      for (const command of [{ kind: 'CHAT', message: '内緒の話', to: players[1].playerId }, { kind: 'APPROVE', target: players[1].playerId }]) {
        const removed = await app.request(`/api/games/${host.gameId}/commands`, {
          method: 'POST', headers: { ...authHeaders(host), 'Content-Type': 'application/json' },
          body: JSON.stringify({ turn: current.turn, command }),
        });
        assert.equal(removed.status, 400);
      }
      assert.equal((await postCommand(app, host, current.turn, { kind: 'CHAT', message: 'バックエンドを進めます' })).status, 204);
      assert.equal((await view<SharedView>(app, players[16], 'shared')).chat.at(-1)?.message, 'バックエンドを進めます');
    }

    // 17人が同時にカードを出す。
    const submitted = await Promise.all(players.map((me) => app.request(`/api/games/${me.gameId}/actions`, {
      method: 'POST', headers: { ...authHeaders(me), 'Content-Type': 'application/json' },
      body: JSON.stringify({ turn: current.turn, card: 'IMPLEMENT', area: 'BACKEND', injectBug: false }),
    })));
    assert.deepEqual(submitted.map((response) => response.status), players.map(() => 204));
    await commandForAll(app, players, { kind: 'READY' });
    const retro = await view<SharedView>(app, host, 'shared');
    assert.equal(retro.phase, 'RETRO');
    assert.equal(retro.result, null);
    assert.equal(retro.commits.length, sprint * players.length);
    await commandForAll(app, players, { kind: 'READY' });
  }

  const final = await view<SharedView>(app, host, 'shared');
  assert.equal(final.phase, 'FINISHED');
  assert.equal(final.result?.players.length, 17);
  assert.equal(new Set(final.result?.players.map((player) => player.role)).size, 11);
});

it('すべてのフェーズで目安時刻を過ぎても、必要な操作がそろうまで進まない', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000 });
  const app = fixedApp();
  const players = await setupGame(app, 3);
  const [host] = players;
  assert.equal((await postStart(app, host.gameId, authHeaders(host))).status, 204);

  async function passGuideTime(phase: SharedView['phase']) {
    const before = await view<SharedView>(app, host, 'shared');
    assert.equal(before.phase, phase);
    assert.notEqual(before.deadline, null);
    t.mock.timers.setTime(before.deadline! + 60_000);
    const after = await view<SharedView>(app, host, 'shared');
    assert.equal(after.phase, phase);
    assert.equal(after.turn, before.turn);
  }

  await passGuideTime('ELECTION');
  await commandForAll(app, players, { kind: 'VOTE', target: host.playerId });
  await passGuideTime('PLANNING');
  await commandForAll(app, players, { kind: 'READY' });
  await passGuideTime('MANAGEMENT');
  await commandForAll(app, players, { kind: 'MANAGE' });
  await passGuideTime('DEVELOPMENT');
  await commandForAll(app, players, { kind: 'PASS' });
  await passGuideTime('RESOLUTION');
  await commandForAll(app, players, { kind: 'READY' });
  await passGuideTime('RETRO');
  await commandForAll(app, players, { kind: 'READY' });

  const next = await view<SharedView>(app, host, 'shared');
  assert.equal(next.phase, 'ELECTION');
  assert.equal(next.sprint, 2);
});
