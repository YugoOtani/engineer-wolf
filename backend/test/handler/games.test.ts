import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PubSub } from '../../src/util/pubsub.ts';
import type { SharedView } from '../../src/game/view.ts';
import { authHeaders, commandForAll, enterDevelopment, fixedApp, postJson, postStart, setupGame, type App, type Creds } from './helpers.ts';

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

function get(app: ReturnType<typeof fixedApp>, path: string, headers: Record<string, string>) {
  return app.request(path, { headers });
}

describe('POST /api/games/:gameId/actions', () => {
  function postAction(app: App, me: Creds, body: unknown) {
    return app.request('/api/games/ABC234/actions', {
      method: 'POST',
      headers: { ...authHeaders(me), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async function startedGame(required?: number) {
    const app = fixedApp();
    const players = await setupGame(app, 3);
    if (required !== undefined) {
      const settings = await app.request('/api/games/ABC234/settings', {
        method: 'PUT', headers: { ...authHeaders(players[0]!), 'Content-Type': 'application/json' },
        body: JSON.stringify({ sprintCount: 8, required: { FRONTEND: required, BACKEND: required, INFRA: required }, roles: null }),
      });
      assert.equal(settings.status, 204);
    }
    await postStart(app, 'ABC234', authHeaders(players[0]!));
    await enterDevelopment(app, players);
    return { app, players };
  }

  it('カードを出すと 204 で、本文には何も返さない。自分の個人データに選んだ行動が載る', async () => {
    const { app, players } = await startedGame();
    const me = players[0]!;
    const res = await postAction(app, me, { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false });
    assert.equal(res.status, 204);
    assert.equal(await res.text(), '');

    const view = await (await get(app, '/api/games/ABC234/private', authHeaders(me))).json();
    assert.deepEqual((view as { submission: unknown }).submission, { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false });
  });

  it('本文の形が違えば 400 とエラーの文言が返る', async () => {
    const { app, players } = await startedGame();
    const me = players[0]!;
    const cases = [
      [{ card: 'AI', area: 'BACKEND', injectBug: false }, '出すカードを選んでください'],
      [{ card: 'IMPLEMENT', area: 'DB', injectBug: false }, '作業する開発領域を選んでください'],
      [{ card: 'IMPLEMENT', area: 'BACKEND' }, 'バグを入れるかどうかを選んでください'],
      [{ card: 'TEST', injectBug: false }, '作業する開発領域を選んでください'],
    ] as const;
    for (const [body, error] of cases) {
      const res = await postAction(app, me, body);
      assert.equal(res.status, 400);
      assert.deepEqual(await res.json(), { error });
    }
  });

  it('ルール上出せなければ 400', async () => {
    const { app, players } = await startedGame();
    const me = players[0]!;
    assert.equal((await postAction(app, me, { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false })).status, 204);
    const res = await postAction(app, me, { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'このスプリントのカードはもう出しています' });
  });

  it('全員が最終スプリントまで出して振り返りを終えると、ゲームが終わり、共有データにリリース判定の結果が載る', async () => {
    const { app, players } = await startedGame(24);
    for (let sprint = 1; sprint <= 8; sprint++) {
      if (sprint > 1) await enterDevelopment(app, players);
      for (const me of players) {
        assert.equal((await postAction(app, me, { card: 'IMPLEMENT', area: 'BACKEND', injectBug: false })).status, 204);
      }
      await commandForAll(app, players, { kind: 'READY' });
      for (const me of players) assert.equal((await postReady(app, me)).status, 204);
    }
    const shared = await (await get(app, '/api/games/ABC234/shared', authHeaders(players[0]!))).json();
    const { phase, commits, result } = shared as { phase: string; commits: unknown[]; result: { winner: string } };
    assert.equal(phase, 'FINISHED');
    assert.equal(commits.length, 24);
    // バックエンドしか進めていないので、必要工数を消化できていない
    assert.equal(result.winner, 'SPIES');
  });

  it('ヘッダーがなければ 401', async () => {
    const { app } = await startedGame();
    const res = await app.request('/api/games/ABC234/actions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ card: 'IMPLEMENT', area: 'BACKEND', injectBug: false }),
    });
    assert.equal(res.status, 401);
  });
});

function postReady(app: App, me: Creds) {
  return app.request('/api/games/ABC234/ready', { method: 'POST', headers: authHeaders(me) });
}

function deleteReady(app: App, me: Creds) {
  return app.request('/api/games/ABC234/ready', { method: 'DELETE', headers: authHeaders(me) });
}

describe('POST /api/games/:gameId/ready・DELETE /api/games/:gameId/ready', () => {
  /** 3人で始め、全員がカードを出して振り返りに入ったゲーム */
  async function retroGame() {
    const app = fixedApp();
    const players = await setupGame(app, 3);
    await postStart(app, 'ABC234', authHeaders(players[0]!));
    await enterDevelopment(app, players);
    for (const me of players) {
      await app.request('/api/games/ABC234/actions', {
        method: 'POST',
        headers: { ...authHeaders(me), 'Content-Type': 'application/json' },
        body: JSON.stringify({ card: 'IMPLEMENT', area: 'BACKEND', injectBug: false }),
      });
    }
    await commandForAll(app, players, { kind: 'READY' });
    return { app, players };
  }

  async function shared(app: App, me: Creds) {
    const res = await get(app, '/api/games/ABC234/shared', authHeaders(me));
    return (await res.json()) as { phase: string; sprint: number; players: { ready: boolean }[] };
  }

  it('準備完了にすると 204 で、共有データに載る。取り消すと 204 で消える', async () => {
    const { app, players } = await retroGame();
    const me = players[0]!;
    assert.equal((await shared(app, me)).phase, 'RETRO');

    const res = await postReady(app, me);
    assert.equal(res.status, 204);
    assert.equal(await res.text(), '');
    assert.deepEqual((await shared(app, me)).players.map((p) => p.ready), [true, false, false]);

    assert.equal((await deleteReady(app, me)).status, 204);
    assert.deepEqual((await shared(app, me)).players.map((p) => p.ready), [false, false, false]);
  });

  it('全員が準備完了にすると、次のスプリントのPM選出に入る', async () => {
    const { app, players } = await retroGame();
    for (const me of players) assert.equal((await postReady(app, me)).status, 204);
    const { phase, sprint } = await shared(app, players[0]!);
    assert.equal(phase, 'ELECTION');
    assert.equal(sprint, 2);
  });

  it('振り返りでないときは 400 とエラーの文言が返る', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 3);
    for (const res of [await postReady(app, host!), await deleteReady(app, host!)]) {
      assert.equal(res.status, 400);
      assert.deepEqual(await res.json(), { error: 'いまは振り返りの時間ではありません' });
    }
  });

  it('ヘッダーがなければ 401', async () => {
    const { app } = await retroGame();
    const res = await app.request('/api/games/ABC234/ready', { method: 'POST' });
    assert.equal(res.status, 401);
  });
});

describe('DELETE /api/games/:gameId/players/me', () => {
  it('抜けると 204 が返り、ほかの人の共有データから消える', async () => {
    const app = fixedApp();
    const [host, guest] = await setupGame(app, 2);
    const res = await app.request('/api/games/ABC234/players/me', { method: 'DELETE', headers: authHeaders(guest!) });
    assert.equal(res.status, 204);

    const shared = (await (await get(app, '/api/games/ABC234/shared', authHeaders(host!))).json()) as {
      players: { name: string }[];
    };
    assert.deepEqual(shared.players.map((p) => p.name), ['P1']);
  });

  it('始まったあとは 400 とエラーの文言が返る', async () => {
    const app = fixedApp();
    const players = await setupGame(app, 3);
    await postStart(app, 'ABC234', authHeaders(players[0]!));
    const res = await app.request('/api/games/ABC234/players/me', { method: 'DELETE', headers: authHeaders(players[1]!) });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'ゲームが始まったあとは抜けられません' });
  });

  it('ヘッダーがなければ 401', async () => {
    const app = fixedApp();
    await setupGame(app, 2);
    const res = await app.request('/api/games/ABC234/players/me', { method: 'DELETE' });
    assert.equal(res.status, 401);
  });
});

describe('GET /api/games/:gameId/shared', () => {
  it('参加者なら、全員に同じ内容の状態が返る', async () => {
    const app = fixedApp();
    const [host, guest] = await setupGame(app, 2);
    const fromHost = await get(app, '/api/games/ABC234/shared', authHeaders(host!));
    const fromGuest = await get(app, '/api/games/ABC234/shared', authHeaders(guest!));

    assert.equal(fromHost.status, 200);
    const body = await fromHost.json();
    assert.deepEqual(body, {
      gameId: 'ABC234',
      phase: 'LOBBY',
      hostId: 'player-1',
      sprint: 0,
      sprintCount: 8,
      turn: 0,
      revision: 2,
      deadline: null,
      pmId: null,
      settings: {
        sprintCount: 8,
        required: [
          { area: 'FRONTEND', required: 3 },
          { area: 'BACKEND', required: 3 },
          { area: 'INFRA', required: 3 },
        ],
        customRequired: false,
        roles: [{ role: 'ENGINEER', count: 1 }, { role: 'SPY', count: 1 }],
        customRoles: false,
      },
      management: null,
      resolution: null,
      election: null,
      voteResult: null,
      mergeHistory: [],
      chat: [],
      players: [
        { id: 'player-1', name: 'P1', connected: false, canMerge: false, submitted: false, ready: false },
        { id: 'player-3', name: 'P2', connected: false, canMerge: false, submitted: false, ready: false },
      ],
      areas: [],
      commits: [],
      progress: [],
      result: null,
    });
    assert.deepEqual(await fromGuest.json(), body);
  });

  it('始まったあとも、token と役職は含まない', async () => {
    const app = fixedApp();
    const players = await setupGame(app, 3);
    await postStart(app, 'ABC234', authHeaders(players[0]!));
    const body = await (await get(app, '/api/games/ABC234/shared', authHeaders(players[1]!))).json();
    // 役職の構成（settings）は全員に公開するので除く
    const text = JSON.stringify({ ...body, settings: undefined });

    assert.match(text, /"phase":"ELECTION"/);
    for (const p of players) assert.ok(!text.includes(p.token));
    assert.ok(!text.includes('SPY') && !text.includes('ENGINEER'));
  });

  it('ヘッダーがなければ 401、token が違えば 401', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    assert.equal((await get(app, '/api/games/ABC234/shared', {})).status, 401);
    assert.equal((await get(app, '/api/games/ABC234/shared', authHeaders({ ...host!, token: 'wrong' }))).status, 401);
  });

  it('存在しないゲームなら 404', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    assert.equal((await get(app, '/api/games/NOPE99/shared', authHeaders(host!))).status, 404);
  });
});

describe('GET /api/games/:gameId/private', () => {
  it('始まる前は役職がない', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    const res = await get(app, '/api/games/ABC234/private', authHeaders(host!));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      revision: 1,
      role: null,
      specialty: null,
      notices: [],
      hand: [],
      drawn: [],
      submission: null,
      injectedCommitIds: [],
      confirmed: false,
      vote: null,
      passed: false,
      exchanged: false,
      managementTarget: null,
      crack: null,
    });
  });

  // 本人の役職が返ることは test/game/view.test.ts で確かめる。ここでは全員分を合わせて数える
  it('始まったら役職が返り、3人の役職を合わせると産業スパイは1人', async () => {
    const app = fixedApp();
    const players = await setupGame(app, 3);
    await postStart(app, 'ABC234', authHeaders(players[0]!));

    const roles: string[] = [];
    for (const me of players) {
      const view = (await (await get(app, '/api/games/ABC234/private', authHeaders(me))).json()) as { role: string };
      roles.push(view.role);
    }
    assert.deepEqual([...roles].sort(), ['ENGINEER', 'ENGINEER', 'SPY']);
  });

  it('他人の playerId に自分の token を付けても、他人の個人データは取れず 401', async () => {
    const app = fixedApp();
    const [host, guest] = await setupGame(app, 3);
    await postStart(app, 'ABC234', authHeaders(host!));
    const res = await get(app, '/api/games/ABC234/private', authHeaders({ ...host!, token: guest!.token }));
    assert.equal(res.status, 401);
  });

  it('ヘッダーがなければ 401', async () => {
    const app = fixedApp();
    await setupGame(app, 1);
    assert.equal((await get(app, '/api/games/ABC234/private', {})).status, 401);
  });

  it('存在しないゲームなら 404', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    assert.equal((await get(app, '/api/games/NOPE99/private', authHeaders(host!))).status, 404);
  });
});

describe('GET /api/games/:gameId/events', () => {
  /** SSE の本文を読む。read() で、次に届いたまとまりを文字列で返す */
  function sseReader(res: Response) {
    assert.ok(res.body);
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    return {
      async read() {
        const { value } = await reader.read();
        return value;
      },
      cancel: () => reader.cancel(),
    };
  }

  it('つなぐと text/event-stream で、すぐに changed が1回届く', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    const res = await get(app, '/api/games/ABC234/events', authHeaders(host!));
    assert.equal(res.status, 200);
    assert.match(res.headers.get('Content-Type') ?? '', /^text\/event-stream/);

    const events = sseReader(res);
    assert.equal(await events.read(), 'event: changed\ndata: \n\n');
    await events.cancel();
  });

  it('ほかの人が参加すると changed が届き、中身（名前や token）は載らない', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    const events = sseReader(await get(app, '/api/games/ABC234/events', authHeaders(host!)));
    await events.read(); // つないだ直後の分

    const joined = await postJson(app, '/api/games/ABC234/players', JSON.stringify({ name: '参加者' }));
    const { token } = (await joined.json()) as { token: string };
    const text = await events.read();
    assert.equal(text, 'event: changed\ndata: \n\n');
    assert.ok(!text?.includes('参加者') && !text?.includes(token));
    await events.cancel();
  });

  it('接続を切ると購読をやめる', async () => {
    const changes = new PubSub();
    const app = fixedApp(changes);
    const [host] = await setupGame(app, 1);
    const events = sseReader(await get(app, '/api/games/ABC234/events', authHeaders(host!)));
    await events.read();
    assert.equal(changes.size('ABC234'), 1);

    await events.cancel();
    // 切断を受け取ってから購読をやめるまでを待つ
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(changes.size('ABC234'), 0);
  });

  it('ヘッダーがなければ 401、token が違えば 401（JSON のエラーで返る）', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    assert.equal((await get(app, '/api/games/ABC234/events', {})).status, 401);
    const res = await get(app, '/api/games/ABC234/events', authHeaders({ ...host!, token: 'wrong' }));
    assert.equal(res.status, 401);
    assert.equal(typeof ((await res.json()) as { error: unknown }).error, 'string');
  });

  it('存在しないゲームなら 404', async () => {
    const app = fixedApp();
    const [host] = await setupGame(app, 1);
    assert.equal((await get(app, '/api/games/NOPE99/events', authHeaders(host!))).status, 404);
  });
});

describe('PUT /api/games/:gameId/settings', () => {
  function putSettings(app: App, me: Creds, body: unknown) {
    return app.request(`/api/games/${me.gameId}/settings`, {
      method: 'PUT', headers: { ...authHeaders(me), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
  }
  const settings = { sprintCount: 3, required: { FRONTEND: 2, BACKEND: 3, INFRA: 4 }, roles: { SPY: 1 } };

  it('ホストが決めると 204 で、共有データの設定と構成に出る', async () => {
    const app = fixedApp();
    const [host, guest] = await setupGame(app, 3);
    assert.equal((await putSettings(app, host!, settings)).status, 204);
    const shared = (await (await get(app, '/api/games/ABC234/shared', authHeaders(guest!))).json()) as SharedView;
    assert.deepEqual(shared.settings, {
      sprintCount: 3,
      required: [{ area: 'FRONTEND', required: 2 }, { area: 'BACKEND', required: 3 }, { area: 'INFRA', required: 4 }],
      customRequired: true,
      roles: [{ role: 'ENGINEER', count: 2 }, { role: 'SPY', count: 1 }],
      customRoles: true,
    });
  });

  it('ホスト以外や、形の違う本文は 400', async () => {
    const app = fixedApp();
    const [host, guest] = await setupGame(app, 3);
    const res = await putSettings(app, guest!, settings);
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: '設定を変えられるのはホストだけです' });
    assert.equal((await putSettings(app, host!, { ...settings, required: { FRONTEND: 1 } })).status, 400);
    assert.equal((await putSettings(app, host!, { ...settings, roles: { SPY: -1 } })).status, 400);
    assert.equal((await putSettings(app, host!, { ...settings, sprintCount: 0 })).status, 400);
  });
});
