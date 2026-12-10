import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dealRoles, roleComposition, spyCount, teamOf } from '../../src/game/roles.ts';

describe('§4 役職', () => {
  it('産業スパイ陣営は参加人数の3分の1（切り捨て、最低1人）', () => {
    assert.deepEqual(
      [3, 5, 6, 8, 9, 12].map(spyCount),
      [1, 1, 2, 2, 3, 4],
    );
  });

  it('6人では産業スパイとクラッカー、残りは自社陣営になる', () => {
    const roles = dealRoles(6, null, () => 0);
    assert.equal(roles.length, 6);
    assert.ok(roles.includes('SPY') && roles.includes('CRACKER'));
    assert.equal(roles.filter((r) => teamOf(r) === 'COMPANY').length, 4);
  });

  it('乱数を差し替えると、誰が産業スパイになるかが変わる', () => {
    assert.deepEqual(dealRoles(3, null, () => 0.999), ['SPY', 'ENGINEER', 'ENGINEER']);
    assert.deepEqual(dealRoles(3, null, () => 0), ['ENGINEER', 'ENGINEER', 'SPY']);
  });

  it('自動の構成では、専門エンジニアの領域を伏せて人数だけを出す', () => {
    assert.deepEqual(roleComposition(6, null), [
      { role: 'SPECIALIST', count: 1 }, { role: 'IT', count: 1 }, { role: 'QA', count: 1 },
      { role: 'SECURITY', count: 1 }, { role: 'SPY', count: 1 }, { role: 'CRACKER', count: 1 },
    ]);
  });

  it('人数を決めたときは、その人数にして残りを通常のエンジニアで埋める', () => {
    assert.deepEqual(roleComposition(5, { SPY: 1, QA: 1 }), [
      { role: 'ENGINEER', count: 3 }, { role: 'QA', count: 1 }, { role: 'SPY', count: 1 },
    ]);
    assert.deepEqual(dealRoles(5, { SPY: 1, QA: 1 }, () => 0).sort(), ['ENGINEER', 'ENGINEER', 'ENGINEER', 'QA', 'SPY']);
  });

  it('自動の構成の専門エンジニアの枠には、フロントエンド・バックエンド・インフラのどれかを配る', () => {
    const roles = dealRoles(8, null, () => 0);
    assert.equal(roles.filter((r) => r === 'FRONTEND_ENGINEER' || r === 'BACKEND_ENGINEER' || r === 'INFRA_ENGINEER').length, 3);
  });
});
