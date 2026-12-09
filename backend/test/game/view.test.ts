import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Game, type Player } from '../../src/game/game.ts';
import { privateView, sharedView } from '../../src/game/view.ts';

function player(n: number): Player {
  return { id: `player-${n}`, name: `プレイヤー${n}`, token: `token-${n}`, notices: [] };
}

/** ホストと、ほかに (count - 1) 人が参加したゲーム。乱数は 0 に固定する */
function gameWith(count: number): Game {
  const game = new Game('ABC234', player(1), () => 0);
  for (let n = 2; n <= count; n++) assert.ok(game.join(player(n)).ok);
  return game;
}

function startedGame(count: number): Game {
  const game = gameWith(count);
  assert.ok(game.start('player-1').ok);
  return game;
}

/** 名前を除いたところに、その文字列が出てこないことを確かめる（名前は参加者が自由に付けるので除く） */
function assertNotIncluded(view: unknown, secrets: string[]) {
  const json = JSON.stringify(view, (key, value: unknown) => (key === 'name' ? undefined : value));
  for (const secret of secrets) assert.ok(!json.includes(secret), `${secret} が含まれている: ${json}`);
}

const ROLES = ['ENGINEER', 'SPY'];

/** だれもつながっていない */
const NONE: ReadonlySet<string> = new Set();

describe('§10 情報の公開範囲', () => {
  describe('共有データ（全員に同じ内容）', () => {
    it('ゲームID、進行段階、ホスト、参加した順の参加者の名前が見える', () => {
      assert.deepEqual(sharedView(gameWith(2), NONE), {
        gameId: 'ABC234',
        phase: 'LOBBY',
        hostId: 'player-1',
        players: [
          { id: 'player-1', name: 'プレイヤー1', connected: false },
          { id: 'player-2', name: 'プレイヤー2', connected: false },
        ],
      });
    });

    it('いまつながっている人には connected が付く', () => {
      const view = sharedView(gameWith(3), new Set(['player-1', 'player-3']));
      assert.deepEqual(
        view.players.map((p) => p.connected),
        [true, false, true],
      );
    });

    it('始まったら進行段階が開発フェーズになる', () => {
      assert.equal(sharedView(startedGame(3), NONE).phase, 'DEVELOPMENT');
    });

    it('誰の token も含まない', () => {
      const game = startedGame(3);
      assertNotIncluded(sharedView(game, NONE), game.players.map((p) => p.token));
    });

    it('始まったあとも、誰の役職も含まない', () => {
      assertNotIncluded(sharedView(startedGame(6), NONE), ROLES);
    });

    it('本人宛ての通知を含まない', () => {
      const game = startedGame(3);
      game.players[1]!.notices.push({ message: '秘密の通知' });
      assertNotIncluded(sharedView(game, NONE), ['秘密の通知']);
    });
  });

  describe('個人データ（本人だけ）', () => {
    it('始まる前は役職がなく、通知もない', () => {
      const game = gameWith(3);
      assert.deepEqual(privateView(game, game.players[1]!), { role: null, notices: [] });
    });

    it('始まったら自分の役職が見える', () => {
      const game = startedGame(3);
      for (const me of game.players) {
        assert.equal(privateView(game, me).role, me.role);
      }
    });

    it('自分宛ての通知だけが見える', () => {
      const game = startedGame(3);
      game.players[0]!.notices.push({ message: 'ホスト宛て' });
      game.players[1]!.notices.push({ message: 'プレイヤー2宛て' });
      assert.deepEqual(privateView(game, game.players[1]!).notices, [{ message: 'プレイヤー2宛て' }]);
    });

    it('他人の ID、token、役職を含まない', () => {
      const game = startedGame(6);
      const me = game.players[2]!;
      const view = privateView(game, me);
      const others = game.players.filter((p) => p.id !== me.id);

      assertNotIncluded(view, others.flatMap((p) => [p.id, p.token]));
      // 役職は自分の1つだけ
      assertNotIncluded({ ...view, role: undefined }, ROLES);
    });

    it('自分の token も返さない（知っている値でも、レスポンスに載せる理由がない）', () => {
      const game = startedGame(3);
      assertNotIncluded(privateView(game, game.players[0]!), ['token-1']);
    });
  });
});
