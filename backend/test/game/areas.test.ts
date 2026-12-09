import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createAreas, totalRequiredWork } from '../../src/game/areas.ts';

describe('§3 開発領域', () => {
  it('必要工数は floor(参加人数 × スプリント数 × 0.6)', () => {
    assert.deepEqual(
      [3, 5, 6, 10].map((n) => totalRequiredWork(n, 8)),
      [14, 24, 28, 48],
    );
  });

  it('必要工数を3つの領域へ均等に近く分け、余りはフロントエンドから順に足す。進捗とバグは0', () => {
    assert.deepEqual(createAreas(3, 8), [
      { area: 'FRONTEND', required: 5, done: 0, bugs: 0 },
      { area: 'BACKEND', required: 5, done: 0, bugs: 0 },
      { area: 'INFRA', required: 4, done: 0, bugs: 0 },
    ]);
    assert.deepEqual(
      createAreas(6, 8).map((a) => a.required),
      [10, 9, 9],
    );
  });
});
