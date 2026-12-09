import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { authHeaders, fixedApp, postJson, postStart, setupGame } from './helpers.ts';

describe('POST /api/games', () => {
  it('名前を送ると、作った人の gameId、playerId、token が返る', async () => {
    const res = await postJson(fixedApp(), '/api/games', JSON.stringify({ name: 'ホスト' }));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { gameId: 'ABC234', playerId: 'player-1', token: 'token-2' });
  });

  it('名前が空なら 400 とエラーの文言が返る', async () => {
    const res = await postJson(fixedApp(), '/api/games', JSON.stringify({ name: '' }));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: '名前を入力してください' });
  });

  it('JSON が壊れていたら 400 が ErrorResponse の形で返る', async () => {
    const res = await postJson(fixedApp(), '/api/games', '{');
    assert.equal(res.status, 400);
    assert.equal(typeof ((await res.json()) as { error: unknown }).error, 'string');
  });

  it('ゲームIDが作れないときは 500 とエラーの文言が返る', async () => {
    const app = fixedApp();
    await postJson(app, '/api/games', JSON.stringify({ name: 'A' }));
    const res = await postJson(app, '/api/games', JSON.stringify({ name: 'B' }));
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { error: 'ゲームを作れませんでした。しばらくしてからやり直してください' });
  });
});

describe('POST /api/games/:gameId/players', () => {
  it('名前を送ると、参加した人の gameId、playerId、token が返る', async () => {
    const app = fixedApp();
    await setupGame(app, 1);
    const res = await postJson(app, '/api/games/ABC234/players', JSON.stringify({ name: '参加者' }));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { gameId: 'ABC234', playerId: 'player-3', token: 'token-4' });
  });

  it('存在しないゲームなら 404', async () => {
    const res = await postJson(fixedApp(), '/api/games/NOPE99/players', JSON.stringify({ name: 'A' }));
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'ゲームが見つかりません。ゲームIDを確かめてください' });
  });

  it('名前が空なら 400', async () => {
    const app = fixedApp();
    await setupGame(app, 1);
    const res = await postJson(app, '/api/games/ABC234/players', JSON.stringify({ name: '' }));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: '名前を入力してください' });
  });

  it('始まったゲームには参加できず 400', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 3);
    await postStart(app, 'ABC234', authHeaders(host!));
    const res = await postJson(app, '/api/games/ABC234/players', JSON.stringify({ name: '遅刻' }));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'ゲームはすでに始まっています' });
  });
});

describe('POST /api/games/:gameId/start', () => {
  it('ホストが始めると 204 で、本文には何も返さない（役職を漏らさない）', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 3);
    const res = await postStart(app, 'ABC234', authHeaders(host!));
    assert.equal(res.status, 204);
    assert.equal(await res.text(), '');
  });

  it('ヘッダーがなければ 401', async () => {
    const app = fixedApp();
    await setupGame(app, 3);
    const res = await postStart(app, 'ABC234', {});
    assert.equal(res.status, 401);
    assert.equal(typeof ((await res.json()) as { error: unknown }).error, 'string');
  });

  it('token が違えば 401', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 3);
    const res = await postStart(app, 'ABC234', authHeaders({ ...host!, token: 'wrong' }));
    assert.equal(res.status, 401);
  });

  it('ホスト以外が始めようとすると 400', async () => {
    const app = fixedApp();
    const [, guest] = await setupGame(app, 3);
    const res = await postStart(app, 'ABC234', authHeaders(guest!));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'ゲームを始められるのはホストだけです' });
  });

  it('人数が足りなければ 400', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 2);
    const res = await postStart(app, 'ABC234', authHeaders(host!));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: '3人以上集まると始められます' });
  });

  it('存在しないゲームなら 404', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 3);
    const res = await postStart(app, 'NOPE99', authHeaders(host!));
    assert.equal(res.status, 404);
  });
});
