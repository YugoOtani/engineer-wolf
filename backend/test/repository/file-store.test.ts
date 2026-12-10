import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';

import { Game, newPlayer } from '../../src/game/game.ts';
import { FileGameStore } from '../../src/repository/file-store.ts';

it('保存したゲームをトークン・役職・目安時刻とともに復元し、保存前の変更は他の読み取りに出さない', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'engineer-wolf-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const store = new FileGameStore(directory);
  const game = new Game('ABC234', newPlayer('p1', 'P1', 'secret'), () => 0);
  assert.ok(game.join(newPlayer('p2', 'P2', 'secret2')).ok);
  assert.ok(game.join(newPlayer('p3', 'P3', 'secret3')).ok);
  assert.ok(game.start('p1').ok);
  store.save(game);
  const copy = store.get(game.id)!;
  assert.ok(copy.command(copy.players[0], { kind: 'VOTE', target: 'p2' }).ok);
  assert.deepEqual(store.get(game.id)?.votes, []);
  store.save(copy);

  const reopened = new FileGameStore(directory);
  const restored = reopened.get(game.id)!;
  assert.ok(restored.authenticate('p1', 'secret').ok);
  assert.deepEqual(restored.snapshot(), copy.snapshot());
  reopened.delete(game.id);
  assert.equal(new FileGameStore(directory).get(game.id), undefined);
});
