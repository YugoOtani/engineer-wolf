import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GameStore } from '../../src/repository/store.ts';
import { GameService } from '../../src/service/game-service.ts';
import type { IdGenerator } from '../../src/types/ids.ts';
import type { Result } from '../../src/types/result.ts';
import { PubSub } from '../../src/util/pubsub.ts';
import { enterDevelopment, enterRetro } from '../game/helpers.ts';

/** 成功していることを確かめて中身を取り出す */
function unwrap<T, E>(result: Result<T, E>): T {
  assert.ok(result.ok, result.ok ? '' : JSON.stringify(result.error));
  return result.value;
}

/** 呼ばれた順に連番を返す。gameIds を渡すと、ゲームIDはその順に返す */
function sequentialIds(gameIds: string[] = []): IdGenerator {
  let n = 0;
  let g = 0;
  return {
    gameId: () => gameIds[g++] ?? `GAME${g}`,
    playerId: () => `player-${++n}`,
    token: () => `token-${++n}`,
  };
}

/** ID は連番、乱数は 0 に固定した service と、その store */
function setup(gameIds: string[] = []) {
  const store = new GameStore();
  return { store, service: new GameService(store, sequentialIds(gameIds), () => 0) };
}

describe('§8 ゲームの準備', () => {
  describe('作成', () => {
    it('ゲームを作ると、作った人の gameId、playerId、token が返る', () => {
      const { service } = setup(['ABC234']);
      assert.deepEqual(unwrap(service.createGame('ホスト')), {
        gameId: 'ABC234',
        playerId: 'player-1',
        token: 'token-2',
      });
    });

    it('作ったゲームは store に保存され、作った人がホストで唯一のプレイヤーになる', () => {
      const { store, service } = setup();
      const { gameId, playerId } = unwrap(service.createGame('ホスト'));
      const game = store.get(gameId);

      assert.ok(game);
      assert.equal(game.phase, 'LOBBY');
      assert.equal(game.hostId, playerId);
      assert.deepEqual(
        game.players.map((p) => ({ id: p.id, name: p.name })),
        [{ id: playerId, name: 'ホスト' }],
      );
    });

    it('使用中のゲームIDと重なったら作り直す', () => {
      const { store, service } = setup(['SAME22', 'SAME22', 'OTHER3']);
      assert.equal(unwrap(service.createGame('A')).gameId, 'SAME22');
      assert.equal(unwrap(service.createGame('B')).gameId, 'OTHER3');
      assert.equal(store.get('SAME22')?.players[0]?.name, 'A');
    });

    it('ゲームIDが何度作り直しても重なるときは、例外ではなく UNAVAILABLE を返す', () => {
      const store = new GameStore();
      const service = new GameService(store, { ...sequentialIds(), gameId: () => 'SAME22' }, () => 0);
      unwrap(service.createGame('A'));

      const result = service.createGame('B');
      assert.equal(result.ok ? undefined : result.error.kind, 'UNAVAILABLE');
      assert.equal(store.get('SAME22')?.players[0]?.name, 'A');
    });

    it('本物のID生成では、ゲームIDは6文字で、トークンはゲームごとに違う', () => {
      const service = new GameService(new GameStore());
      const a = unwrap(service.createGame('A'));
      const b = unwrap(service.createGame('B'));
      assert.match(a.gameId, /^[A-Z2-9]{6}$/);
      assert.notEqual(a.token, b.token);
      assert.notEqual(a.playerId, a.token);
    });
  });

  describe('参加', () => {
    it('参加すると、新しい playerId と token が作られ、そのゲームのプレイヤーに加わる', () => {
      const { store, service } = setup(['ABC234']);
      unwrap(service.createGame('ホスト'));

      assert.deepEqual(unwrap(service.joinGame('ABC234', '参加者')), {
        gameId: 'ABC234',
        playerId: 'player-3',
        token: 'token-4',
      });
      assert.deepEqual(store.get('ABC234')?.players.map((p) => p.name), ['ホスト', '参加者']);
    });

    it('存在しないゲームには参加できず NOT_FOUND を返す', () => {
      const { service } = setup();
      const result = service.joinGame('NOPE99', 'A');
      assert.equal(result.ok ? undefined : result.error.kind, 'NOT_FOUND');
    });

    it('接続中の同名プレイヤーとしては復帰できない', () => {
      const { service } = setup(['ABC234']);
      const host = unwrap(service.createGame('ホスト'));
      const disconnect = unwrap(service.subscribe('ABC234', host.playerId, host.token, () => {}));
      assert.deepEqual(service.joinGame('ABC234', 'ホスト'), {
        ok: false,
        error: { kind: 'REJECTED', message: 'この名前のプレイヤーは接続中です。元の画面を閉じ、オフラインになってからお試しください' },
      });
      disconnect();
      assert.equal(unwrap(service.joinGame('ABC234', 'ホスト')).playerId, host.playerId);
    });
  });

  describe('開始', () => {
    /** ホストと、ほかに2人が参加したゲーム。全員の Credentials を返す（先頭がホスト） */
    function gameWithThree() {
      const { store, service } = setup(['ABC234']);
      const host = unwrap(service.createGame('P1'));
      const others = ['P2', 'P3'].map((name) => unwrap(service.joinGame('ABC234', name)));
      return { store, service, players: [host, ...others] };
    }

    it('ホストが始めると、保存されたゲームがPM選出に入り、全員に役職が付く', () => {
      const { store, service, players } = gameWithThree();
      const [host] = players;
      assert.ok(service.startGame('ABC234', host!.playerId, host!.token).ok);

      const game = store.get('ABC234');
      assert.equal(game?.phase, 'ELECTION');
      assert.ok(game?.players.every((p) => p.role !== undefined));
    });

    it('存在しないゲームは NOT_FOUND', () => {
      const { service, players } = gameWithThree();
      const result = service.startGame('NOPE99', players[0]!.playerId, players[0]!.token);
      assert.equal(result.ok ? undefined : result.error.kind, 'NOT_FOUND');
    });

    it('token が合わなければ UNAUTHORIZED で、ゲームは始まらない', () => {
      const { store, service, players } = gameWithThree();
      const result = service.startGame('ABC234', players[0]!.playerId, players[1]!.token);
      assert.equal(result.ok ? undefined : result.error.kind, 'UNAUTHORIZED');
      assert.equal(store.get('ABC234')?.phase, 'LOBBY');
    });

    it('ホスト以外が始めようとすると REJECTED', () => {
      const { service, players } = gameWithThree();
      const guest = players[1]!;
      assert.deepEqual(service.startGame('ABC234', guest.playerId, guest.token), {
        ok: false,
        error: { kind: 'REJECTED', message: 'ゲームを始められるのはホストだけです' },
      });
    });
  });
});

describe('§9 Phase 4 カードを出す', () => {
  const IMPLEMENT_FRONTEND = { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false } as const;

  function startedGame() {
    const { store, service } = setup(['ABC234']);
    const host = unwrap(service.createGame('P1'));
    const others = ['P2', 'P3'].map((name) => unwrap(service.joinGame('ABC234', name)));
    unwrap(service.startGame('ABC234', host.playerId, host.token));
    enterDevelopment(store.get('ABC234')!);
    return { store, service, players: [host, ...others] };
  }

  it('出すと、保存されたゲームに記録され、購読している人に通知が届く', () => {
    const { store, service, players } = startedGame();
    const me = players[0]!;
    let count = 0;
    unwrap(service.subscribe('ABC234', me.playerId, me.token, () => count++));
    count = 0;

    unwrap(service.submitAction('ABC234', me.playerId, me.token, IMPLEMENT_FRONTEND));
    assert.deepEqual(store.get('ABC234')?.players[0]?.submission?.chosen, IMPLEMENT_FRONTEND);
    assert.equal(count, 1);
  });

  it('ルール上出せないときは REJECTED で、通知も届かない', () => {
    const { service, players } = startedGame();
    const me = players[0]!;
    let count = 0;
    unwrap(service.subscribe('ABC234', me.playerId, me.token, () => count++));
    count = 0;

    // 乱数 0 のとき、ホストはエンジニア
    const result = service.submitAction('ABC234', me.playerId, me.token, { ...IMPLEMENT_FRONTEND, injectBug: true });
    assert.deepEqual(result, {
      ok: false,
      error: { kind: 'REJECTED', message: '意図的なバグ混入は産業スパイだけが選べます' },
    });
    assert.equal(count, 0);
  });

  it('token が合わなければ UNAUTHORIZED', () => {
    const { service, players } = startedGame();
    const result = service.submitAction('ABC234', players[0]!.playerId, 'wrong', IMPLEMENT_FRONTEND);
    assert.equal(result.ok ? undefined : result.error.kind, 'UNAUTHORIZED');
  });
});

// §10 情報の公開範囲：変化の通知には中身を載せない（購読者には何も渡さない）
describe('§9 Phase 6 振り返りの準備完了', () => {
  function retroGame() {
    const { store, service } = setup(['ABC234']);
    const host = unwrap(service.createGame('P1'));
    const others = ['P2', 'P3'].map((name) => unwrap(service.joinGame('ABC234', name)));
    const players = [host, ...others];
    unwrap(service.startGame('ABC234', host.playerId, host.token));
    const game = store.get('ABC234')!;
    enterDevelopment(game);
    for (const p of players) {
      unwrap(service.submitAction('ABC234', p.playerId, p.token, { card: 'IMPLEMENT', area: 'INFRA', injectBug: false }));
    }
    enterRetro(game);
    return { store, service, players };
  }

  it('準備完了にすると保存され、購読している人に通知が届く。取り消しも同じ', () => {
    const { store, service, players } = retroGame();
    const me = players[0]!;
    let count = 0;
    unwrap(service.subscribe('ABC234', me.playerId, me.token, () => count++));
    count = 0;

    unwrap(service.markReady('ABC234', me.playerId, me.token));
    assert.equal(store.get('ABC234')?.players[0]?.ready, true);
    unwrap(service.cancelReady('ABC234', me.playerId, me.token));
    assert.equal(store.get('ABC234')?.players[0]?.ready, false);
    assert.equal(count, 2);
  });

  it('振り返りでないときは REJECTED', () => {
    const { service } = setup(['ABC234']);
    const host = unwrap(service.createGame('P1'));
    const result = service.markReady('ABC234', host.playerId, host.token);
    assert.deepEqual(result, { ok: false, error: { kind: 'REJECTED', message: 'いまは振り返りの時間ではありません' } });
  });

  it('token が合わなければ UNAUTHORIZED', () => {
    const { service, players } = retroGame();
    const result = service.markReady('ABC234', players[0]!.playerId, 'wrong');
    assert.equal(result.ok ? undefined : result.error.kind, 'UNAUTHORIZED');
  });
});

describe('§10 ゲームの変化の通知', () => {
  /** ホストがゲームを作った直後の service と、その changes */
  function setupWithHost() {
    const changes = new PubSub();
    const service = new GameService(new GameStore(), sequentialIds(['ABC234']), () => 0, changes);
    const host = unwrap(service.createGame('P1'));
    return { service, changes, host };
  }

  it('参加者が購読すると、参加と開始のたびに呼ばれる', () => {
    const { service, host } = setupWithHost();
    let count = 0;
    unwrap(service.subscribe('ABC234', host.playerId, host.token, () => count++));
    count = 0; // つながったことの通知は数えない（下の「つながっている人」で確かめる）

    unwrap(service.joinGame('ABC234', 'P2'));
    unwrap(service.joinGame('ABC234', 'P3'));
    assert.equal(count, 2);
    unwrap(service.startGame('ABC234', host.playerId, host.token));
    assert.equal(count, 3);
  });

  it('失敗した操作では呼ばれない', () => {
    const { service, host } = setupWithHost();
    let count = 0;
    unwrap(service.subscribe('ABC234', host.playerId, host.token, () => count++));
    count = 0; // つながったことの通知は数えない

    assert.ok(!service.joinGame('ABC234', 'P1').ok); // 同じ名前
    assert.ok(!service.startGame('ABC234', host.playerId, host.token).ok); // 人数不足
    assert.equal(count, 0);
  });

  it('ほかのゲームの変化では呼ばれない', () => {
    const changes = new PubSub();
    const service = new GameService(new GameStore(), sequentialIds(['ABC234', 'XYZ567']), () => 0, changes);
    const host = unwrap(service.createGame('P1'));
    unwrap(service.createGame('別のホスト'));
    let count = 0;
    unwrap(service.subscribe('ABC234', host.playerId, host.token, () => count++));
    count = 0; // つながったことの通知は数えない

    unwrap(service.joinGame('XYZ567', 'P2'));
    assert.equal(count, 0);
  });

  it('返された関数で購読をやめると、呼ばれなくなる', () => {
    const { service, changes, host } = setupWithHost();
    let count = 0;
    const unsubscribe = unwrap(service.subscribe('ABC234', host.playerId, host.token, () => count++));
    count = 0; // つながったことの通知は数えない

    unsubscribe();
    unwrap(service.joinGame('ABC234', 'P2'));
    assert.equal(count, 0);
    assert.equal(changes.size('ABC234'), 0);
  });

  it('token が合わなければ UNAUTHORIZED で、購読されない', () => {
    const { service, changes, host } = setupWithHost();
    const result = service.subscribe('ABC234', host.playerId, 'wrong', () => {});
    assert.equal(result.ok ? undefined : result.error.kind, 'UNAUTHORIZED');
    assert.equal(changes.size('ABC234'), 0);
  });

  it('存在しないゲームは NOT_FOUND', () => {
    const { service, host } = setupWithHost();
    const result = service.subscribe('NOPE99', host.playerId, host.token, () => {});
    assert.equal(result.ok ? undefined : result.error.kind, 'NOT_FOUND');
  });
});

describe('つながっている人', () => {
  function setupWithTwo() {
    const service = new GameService(new GameStore(), sequentialIds(['ABC234']), () => 0);
    const host = unwrap(service.createGame('P1'));
    const guest = unwrap(service.joinGame('ABC234', 'P2'));
    return { service, host, guest };
  }

  function connectedNames(service: GameService, me: { playerId: string; token: string }) {
    const shared = unwrap(service.getShared('ABC234', me.playerId, me.token));
    return shared.players.filter((p) => p.connected).map((p) => p.name);
  }

  it('購読しているあいだだけ、共有データでつながっていることになる', () => {
    const { service, host, guest } = setupWithTwo();
    assert.deepEqual(connectedNames(service, host), []);
    const stop = unwrap(service.subscribe('ABC234', guest.playerId, guest.token, () => {}));
    assert.deepEqual(connectedNames(service, host), ['P2']);
    stop();
    assert.deepEqual(connectedNames(service, host), []);
  });

  it('ほかの人がつながったときと切れたときに、通知が届く', () => {
    const { service, host, guest } = setupWithTwo();
    let count = 0;
    unwrap(service.subscribe('ABC234', host.playerId, host.token, () => count++));
    count = 0;

    const stop = unwrap(service.subscribe('ABC234', guest.playerId, guest.token, () => {}));
    assert.equal(count, 1);
    stop();
    assert.equal(count, 2);
  });

  it('同じ人が2本つないでいるときは、2本とも切れるまでつながっている（通知も最初と最後だけ）', () => {
    const { service, host, guest } = setupWithTwo();
    let count = 0;
    unwrap(service.subscribe('ABC234', host.playerId, host.token, () => count++));
    count = 0;

    const first = unwrap(service.subscribe('ABC234', guest.playerId, guest.token, () => {}));
    const second = unwrap(service.subscribe('ABC234', guest.playerId, guest.token, () => {}));
    first();
    assert.deepEqual(connectedNames(service, host), ['P1', 'P2']);
    assert.equal(count, 1);
    second();
    assert.deepEqual(connectedNames(service, host), ['P1']);
    assert.equal(count, 2);
  });

  it('購読をやめる関数を2回呼んでも、1回分しか数えない', () => {
    const { service, host, guest } = setupWithTwo();
    const first = unwrap(service.subscribe('ABC234', guest.playerId, guest.token, () => {}));
    unwrap(service.subscribe('ABC234', guest.playerId, guest.token, () => {}));
    first();
    first();
    assert.deepEqual(connectedNames(service, host), ['P2']);
  });
});

describe('退出', () => {
  it('抜けると参加者から外れ、ほかの人に通知が届く', () => {
    const { store, service } = setup(['ABC234']);
    const host = unwrap(service.createGame('P1'));
    const guest = unwrap(service.joinGame('ABC234', 'P2'));
    let count = 0;
    unwrap(service.subscribe('ABC234', host.playerId, host.token, () => count++));
    count = 0;

    assert.ok(service.leaveGame('ABC234', guest.playerId, guest.token).ok);
    assert.deepEqual(store.get('ABC234')?.players.map((p) => p.name), ['P1']);
    assert.equal(count, 1);
  });

  it('抜けた人は、もう本人として確かめられない', () => {
    const { service } = setup(['ABC234']);
    unwrap(service.createGame('P1'));
    const guest = unwrap(service.joinGame('ABC234', 'P2'));
    unwrap(service.leaveGame('ABC234', guest.playerId, guest.token));
    const result = service.getShared('ABC234', guest.playerId, guest.token);
    assert.equal(result.ok ? undefined : result.error.kind, 'UNAUTHORIZED');
  });

  it('最後の1人が抜けると、ゲームが消える', () => {
    const { store, service } = setup(['ABC234']);
    const host = unwrap(service.createGame('P1'));
    assert.ok(service.leaveGame('ABC234', host.playerId, host.token).ok);
    assert.equal(store.has('ABC234'), false);
  });

  it('始まったあとは REJECTED', () => {
    const { service } = setup(['ABC234']);
    const host = unwrap(service.createGame('P1'));
    const guest = unwrap(service.joinGame('ABC234', 'P2'));
    unwrap(service.joinGame('ABC234', 'P3'));
    unwrap(service.startGame('ABC234', host.playerId, host.token));
    assert.deepEqual(service.leaveGame('ABC234', guest.playerId, guest.token), {
      ok: false,
      error: { kind: 'REJECTED', message: 'ゲームが始まったあとは抜けられません' },
    });
  });

  it('token が合わなければ UNAUTHORIZED で、参加者から外れない', () => {
    const { store, service } = setup(['ABC234']);
    const host = unwrap(service.createGame('P1'));
    const guest = unwrap(service.joinGame('ABC234', 'P2'));
    const result = service.leaveGame('ABC234', guest.playerId, host.token);
    assert.equal(result.ok ? undefined : result.error.kind, 'UNAUTHORIZED');
    assert.equal(store.get('ABC234')?.players.length, 2);
  });
});
