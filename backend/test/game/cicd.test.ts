import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { AreaState } from '../../src/game/areas.ts';
import { implement } from '../../src/game/cicd.ts';

function area(done: number, required = 5): AreaState {
  return { area: 'FRONTEND', required, done, bugs: 0 };
}

const IMPLEMENT = { card: 'IMPLEMENT', area: 'FRONTEND', injectBug: false } as const;

describe('§7.2 AI実装', () => {
  it('基本進捗は+2で、専門領域の補正があれば+3になる', () => {
    const action = { ...IMPLEMENT, card: 'AI_IMPLEMENT' } as const;
    assert.equal(implement(area(0), action, () => 0.99).progress, 2);
    assert.equal(implement(area(0), action, () => 0.99, 1).progress, 3);
  });
});

describe('§7.1 通常実装', () => {
  it('進捗を+1し、進んだ工数を返す', () => {
    const target = area(2);
    assert.equal(implement(target, IMPLEMENT, () => 0.99).progress, 1);
    assert.equal(target.done, 3);
  });

  it('消化済み工数は必要工数を超えない（§3）。そのとき進んだ工数は0になる', () => {
    const target = area(5);
    assert.equal(implement(target, IMPLEMENT, () => 0.99).progress, 0);
    assert.equal(target.done, 5);
  });

  it('バグ発生率は1/6。乱数が1/6未満ならバグが1件増える', () => {
    const buggy = area(0);
    assert.equal(implement(buggy, IMPLEMENT, () => 0.16).bug, true);
    assert.equal(buggy.bugs, 1);

    const clean = area(0);
    assert.equal(implement(clean, IMPLEMENT, () => 1 / 6).bug, false);
    assert.equal(clean.bugs, 0);
  });

  it('必要工数を消化し終わった領域では意図的なバグも混入しない', () => {
    const target = area(5);
    assert.deepEqual(implement(target, { ...IMPLEMENT, injectBug: true }, () => 0), { progress: 0, bug: false });
    assert.equal(target.bugs, 0);
  });
});

describe('§5.7 意図的なバグ混入', () => {
  it('乱数によらず必ずバグが入り、進捗は通常どおり進む', () => {
    const target = area(0);
    assert.deepEqual(implement(target, { ...IMPLEMENT, injectBug: true }, () => 0.99), { progress: 1, bug: true });
    assert.deepEqual([target.done, target.bugs], [1, 1]);
  });

  it('通常の確率による発生とは重ならず、1回の実装で入るバグは1件まで（§7.3）', () => {
    const target = area(0);
    implement(target, { ...IMPLEMENT, injectBug: true }, () => 0);
    assert.equal(target.bugs, 1);
  });
});
