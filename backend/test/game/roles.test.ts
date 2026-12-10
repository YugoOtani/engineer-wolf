import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dealRoles, spyCount, teamOf } from '../../src/game/roles.ts';

describe('§4 役職', () => {
  it('産業スパイ陣営は参加人数の3分の1（切り捨て、最低1人）', () => {
    assert.deepEqual(
      [3, 5, 6, 8, 9, 12].map(spyCount),
      [1, 1, 2, 2, 3, 4],
    );
  });

  it('6人では産業スパイとクラッカー、残りは自社陣営になる', () => {
    const roles = dealRoles(6, () => 0);
    assert.equal(roles.length, 6);
    assert.ok(roles.includes('SPY') && roles.includes('CRACKER'));
    assert.equal(roles.filter((r) => teamOf(r) === 'COMPANY').length, 4);
  });

  it('乱数を差し替えると、誰が産業スパイになるかが変わる', () => {
    assert.deepEqual(dealRoles(3, () => 0.999), ['SPY', 'ENGINEER', 'ENGINEER']);
    assert.deepEqual(dealRoles(3, () => 0), ['ENGINEER', 'ENGINEER', 'SPY']);
  });
});
