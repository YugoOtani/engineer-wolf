import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Game, type Player } from '../../src/game/game.ts';

function player(n: number): Player {
  return { id: `player-${n}`, name: `プレイヤー${n}`, token: `token-${n}`, notices: [] };
}

/** ホストと、ほかに (count - 1) 人が参加したゲーム。乱数は 0 に固定する */
function gameWith(count: number): Game {
  const game = new Game('ABC234', player(1), () => 0);
  for (let n = 2; n <= count; n++) assert.ok(game.join(player(n)).ok);
  return game;
}

describe('§8 ゲームの準備', () => {
  describe('参加（§8-1）', () => {
    it('参加すると、参加した人の gameId、playerId、token が返り、プレイヤーに加わる', () => {
      const game = gameWith(1);
      assert.deepEqual(game.join(player(2)), {
        ok: true,
        value: { gameId: 'ABC234', playerId: 'player-2', token: 'token-2' },
      });
      assert.deepEqual(game.players.map((p) => p.id), ['player-1', 'player-2']);
    });

    it('同じ名前の人がいると参加できない', () => {
      const game = gameWith(1);
      const result = game.join({ ...player(2), name: 'プレイヤー1' });
      assert.deepEqual(result, { ok: false, error: '同じ名前の人がすでに参加しています' });
      assert.equal(game.players.length, 1);
    });

    it('始まったゲームには参加できない', () => {
      const game = gameWith(3);
      assert.ok(game.start('player-1').ok);
      assert.deepEqual(game.join(player(4)), { ok: false, error: 'ゲームはすでに始まっています' });
      assert.equal(game.players.length, 3);
    });
  });

  describe('退出', () => {
    it('開始前なら抜けられ、参加者から外れる', () => {
      const game = gameWith(3);
      assert.deepEqual(game.leave('player-2'), { ok: true, value: undefined });
      assert.deepEqual(game.players.map((p) => p.id), ['player-1', 'player-3']);
      assert.equal(game.hostId, 'player-1');
    });

    it('ホストが抜けると、残った人のうち最も早く参加した人がホストになる', () => {
      const game = gameWith(3);
      assert.ok(game.leave('player-1').ok);
      assert.equal(game.hostId, 'player-2');
    });

    it('最後の1人が抜けると、参加者は0人になる', () => {
      const game = gameWith(1);
      assert.ok(game.leave('player-1').ok);
      assert.equal(game.players.length, 0);
    });

    it('抜けた人は、同じ名前でまた参加できる', () => {
      const game = gameWith(2);
      assert.ok(game.leave('player-2').ok);
      assert.ok(game.join({ ...player(4), name: 'プレイヤー2' }).ok);
    });

    it('始まったあとは抜けられない', () => {
      const game = gameWith(3);
      assert.ok(game.start('player-1').ok);
      assert.deepEqual(game.leave('player-2'), { ok: false, error: 'ゲームが始まったあとは抜けられません' });
      assert.equal(game.players.length, 3);
    });

    it('参加していない人は抜けられない', () => {
      const game = gameWith(2);
      assert.deepEqual(game.leave('player-9'), { ok: false, error: 'このゲームに参加していません' });
      assert.equal(game.players.length, 2);
    });
  });

  describe('本人の確認', () => {
    it('playerId と token が合えば、そのプレイヤーが返る', () => {
      const result = gameWith(2).authenticate('player-2', 'token-2');
      assert.ok(result.ok);
      assert.equal(result.value.id, 'player-2');
    });

    it('token が違う、または他人の token なら失敗する', () => {
      const game = gameWith(2);
      assert.equal(game.authenticate('player-2', 'wrong').ok, false);
      assert.equal(game.authenticate('player-2', 'token-1').ok, false);
    });

    it('このゲームにいない playerId なら失敗する', () => {
      assert.equal(gameWith(2).authenticate('player-9', 'token-9').ok, false);
    });
  });

  describe('開始', () => {
    it('ホストが始めると、全員に役職が割り当てられ、開発フェーズに入る（§8-3、§8-7）', () => {
      const game = gameWith(3);
      assert.deepEqual(game.start('player-1'), { ok: true, value: undefined });
      assert.equal(game.phase, 'DEVELOPMENT');
      // 乱数 0 のとき、3人目が産業スパイになる（roles.test.ts）
      assert.deepEqual(game.players.map((p) => p.role), ['ENGINEER', 'ENGINEER', 'SPY']);
    });

    it('ホスト以外は始められない', () => {
      const game = gameWith(3);
      assert.deepEqual(game.start('player-2'), { ok: false, error: 'ゲームを始められるのはホストだけです' });
      assert.equal(game.phase, 'LOBBY');
      assert.ok(game.players.every((p) => p.role === undefined));
    });

    it('人数が足りないと始められない', () => {
      const game = gameWith(2);
      assert.deepEqual(game.start('player-1'), { ok: false, error: '3人以上集まると始められます' });
      assert.equal(game.phase, 'LOBBY');
    });

    it('2回は始められない', () => {
      const game = gameWith(3);
      assert.ok(game.start('player-1').ok);
      assert.deepEqual(game.start('player-1'), { ok: false, error: 'ゲームはすでに始まっています' });
    });
  });
});
