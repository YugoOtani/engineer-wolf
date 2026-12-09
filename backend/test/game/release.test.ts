import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { AreaState } from '../../src/game/areas.ts';
import { judgeRelease } from '../../src/game/release.ts';

function areas(...states: [done: number, bugs: number][]): AreaState[] {
  return states.map(([done, bugs]) => ({ area: 'FRONTEND', required: 5, done, bugs }));
}

describe('§12 リリース判定', () => {
  it('すべての領域の必要工数を消化し、残存バグが0件なら自社陣営の勝ち', () => {
    assert.equal(judgeRelease(areas([5, 0], [5, 0], [5, 0])), 'COMPANY');
  });

  it('消化していない領域が1つでもあれば産業スパイ陣営の勝ち', () => {
    assert.equal(judgeRelease(areas([5, 0], [4, 0], [5, 0])), 'SPIES');
  });

  it('バグが1件でも残っていれば産業スパイ陣営の勝ち', () => {
    assert.equal(judgeRelease(areas([5, 0], [5, 1], [5, 0])), 'SPIES');
  });
});
