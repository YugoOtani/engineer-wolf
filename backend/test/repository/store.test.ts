import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { GameStore } from '../../src/repository/store.ts';
import type { IdGenerator } from '../../src/types/ids.ts';
import type { Result } from '../../src/types/result.ts';

/** 成功していることを確かめて中身を取り出す */
function unwrap<T>(result: Result<T>): T {
  assert.ok(result.ok, result.ok ? '' : result.error);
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

describe('§8 ゲームの準備', () => {
  it('ゲームを作ると、作った人の gameId、playerId、token が返る', () => {
    const store = new GameStore(sequentialIds(['ABC234']));
    assert.deepEqual(unwrap(store.createGame('ホスト')), {
      gameId: 'ABC234',
      playerId: 'player-1',
      token: 'token-2',
    });
  });

  it('作ったゲームは store から引け、作った人がホストで唯一のプレイヤーになる', () => {
    const store = new GameStore(sequentialIds());
    const { gameId, playerId } = unwrap(store.createGame('ホスト'));
    const game = store.getGame(gameId);

    assert.ok(game);
    assert.equal(game.phase, 'LOBBY');
    assert.equal(game.hostId, playerId);
    assert.deepEqual(
      game.players.map((p) => ({ id: p.id, name: p.name })),
      [{ id: playerId, name: 'ホスト' }],
    );
  });

  it('使用中のゲームIDと重なったら作り直す', () => {
    const store = new GameStore(sequentialIds(['SAME22', 'SAME22', 'OTHER3']));
    assert.equal(unwrap(store.createGame('A')).gameId, 'SAME22');
    assert.equal(unwrap(store.createGame('B')).gameId, 'OTHER3');
    assert.equal(store.getGame('SAME22')?.players[0]?.name, 'A');
  });

  it('ゲームIDが何度作り直しても重なるときは、例外ではなく失敗を返す', () => {
    const ids = { ...sequentialIds(), gameId: () => 'SAME22' };
    const store = new GameStore(ids);
    unwrap(store.createGame('A'));

    const result = store.createGame('B');
    assert.equal(result.ok, false);
    assert.equal(store.getGame('SAME22')?.players[0]?.name, 'A');
  });

  it('存在しないゲームIDでは何も返らない', () => {
    const store = new GameStore(sequentialIds());
    assert.equal(store.getGame('NOPE99'), undefined);
  });

  it('本物のID生成では、ゲームIDは6文字で、トークンはゲームごとに違う', () => {
    const store = new GameStore();
    const a = unwrap(store.createGame('A'));
    const b = unwrap(store.createGame('B'));
    assert.match(a.gameId, /^[A-Z2-9]{6}$/);
    assert.notEqual(a.token, b.token);
    assert.notEqual(a.playerId, a.token);
  });
});
