import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { authHeaders, fixedApp, postJson, setupGame, type Creds } from './helpers.ts';

describe('存在しない API', () => {
  it('404 が ErrorResponse の形で返る', async () => {
    const res = await fixedApp().request('/api/nope');
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'Not Found' });
  });
});

describe('キャッシュさせない', () => {
  it('成功の応答にも、エラーの応答にも Cache-Control: no-store が付く', async () => {
    const app = fixedApp();
    const created = await postJson(app, '/api/games', JSON.stringify({ name: 'P1' }));
    assert.equal(created.status, 200);
    assert.equal(created.headers.get('Cache-Control'), 'no-store');
    const host = (await created.json()) as Creds;
    const own = await app.request('/api/games/ABC234/private', { headers: authHeaders(host) });
    assert.equal(own.status, 200);
    assert.equal(own.headers.get('Cache-Control'), 'no-store');
    const missing = await app.request('/api/games/NOPE99/shared', { headers: authHeaders(host) });
    assert.equal(missing.status, 404);
    assert.equal(missing.headers.get('Cache-Control'), 'no-store');
  });

  it('SSE（GET /events）にも no-store が付く（streamSSE が付ける no-cache を上書きする）', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    const res = await app.request('/api/games/ABC234/events', { headers: authHeaders(host!) });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Cache-Control'), 'no-store');
    await res.body?.cancel();
  });
});
