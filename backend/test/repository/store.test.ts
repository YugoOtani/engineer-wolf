import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Game } from '../../src/game/game.ts';
import { GameStore } from '../../src/repository/store.ts';

function newGame(id: string): Game {
  return new Game(id, { id: 'player-1', name: 'ホスト', token: 'token-1', notices: [] }, () => 0);
}

describe('GameStore', () => {
  it('保存したゲームを ID で取り出せる', () => {
    const store = new GameStore();
    const game = newGame('ABC234');
    store.save(game);
    assert.equal(store.get('ABC234'), game);
    assert.equal(store.has('ABC234'), true);
  });

  it('消したゲームは取り出せない', () => {
    const store = new GameStore();
    store.save(newGame('ABC234'));
    store.delete('ABC234');
    assert.equal(store.get('ABC234'), undefined);
    assert.equal(store.has('ABC234'), false);
  });

  it('保存していない ID では何も返らない', () => {
    const store = new GameStore();
    assert.equal(store.get('NOPE99'), undefined);
    assert.equal(store.has('NOPE99'), false);
  });

  it('同じ ID で保存し直すと置き換わる', () => {
    const store = new GameStore();
    store.save(newGame('ABC234'));
    const replaced = newGame('ABC234');
    store.save(replaced);
    assert.equal(store.get('ABC234'), replaced);
  });
});
