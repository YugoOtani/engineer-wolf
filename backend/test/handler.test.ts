import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GameStore } from '../src/repository/store.ts';
import { createApp } from '../src/handler.ts';

function fixedStore(): GameStore {
  let n = 0;
  return new GameStore({
    gameId: () => 'ABC234',
    playerId: () => `player-${++n}`,
    token: () => `token-${++n}`,
  });
}

function postJson(app: ReturnType<typeof createApp>, path: string, body: string) {
  return app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
}

describe('POST /api/games', () => {
  it('名前を送ると、作った人の gameId、playerId、token が返る', async () => {
    const res = await postJson(createApp(fixedStore()), '/api/games', JSON.stringify({ name: 'ホスト' }));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { gameId: 'ABC234', playerId: 'player-1', token: 'token-2' });
  });

  it('名前が空なら 400 とエラーの文言が返る', async () => {
    const res = await postJson(createApp(fixedStore()), '/api/games', JSON.stringify({ name: '' }));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: '名前を入力してください' });
  });

  it('JSON が壊れていたら 400 が ErrorResponse の形で返る', async () => {
    const res = await postJson(createApp(fixedStore()), '/api/games', '{');
    assert.equal(res.status, 400);
    assert.equal(typeof ((await res.json()) as { error: unknown }).error, 'string');
  });

  it('ゲームIDが作れないときは 500 とエラーの文言が返る', async () => {
    const app = createApp(fixedStore());
    await postJson(app, '/api/games', JSON.stringify({ name: 'A' }));
    const res = await postJson(app, '/api/games', JSON.stringify({ name: 'B' }));
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { error: 'ゲームを作れませんでした。しばらくしてからやり直してください' });
  });
});

describe('存在しない API', () => {
  it('404 が ErrorResponse の形で返る', async () => {
    const res = await createApp(fixedStore()).request('/api/nope');
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'Not Found' });
  });
});
