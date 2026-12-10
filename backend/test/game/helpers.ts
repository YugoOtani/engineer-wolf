import assert from 'node:assert/strict';

import type { Game } from '../../src/game/game.ts';

/** 開発以降を調べるテストで、投票、計画、管理を通常の操作で終える。 */
export function enterDevelopment(game: Game): void {
  assert.equal(game.phase, 'ELECTION');
  for (const player of game.players) assert.ok(game.command(player, { kind: 'VOTE', target: game.hostId }).ok);
  for (const player of game.players) assert.ok(game.command(player, { kind: 'READY' }).ok);
  for (const player of game.players) assert.ok(game.command(player, { kind: 'MANAGE' }).ok);
  assert.equal(game.phase, 'DEVELOPMENT');
}

export function enterRetro(game: Game): void {
  assert.equal(game.phase, 'RESOLUTION');
  for (const player of game.players) assert.ok(game.command(player, { kind: 'READY' }).ok);
  assert.equal(game.phase, 'RETRO');
}
