import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkComposition, checkSettings, defaultSettings } from '../../src/game/settings.ts';

describe('開始前の設定（README 暫定仕様）', () => {
  it('既定はスプリント数8で、必要工数と役職の人数は自動', () => {
    assert.deepEqual(defaultSettings(), { sprintCount: 8, required: null, roles: null });
  });

  it('スプリント数・必要工数・役職の人数が範囲外なら受け付けない', () => {
    assert.ok(checkSettings({ sprintCount: 20, required: { FRONTEND: 1, BACKEND: 200, INFRA: 5 }, roles: { SPY: 0 } }).ok);
    assert.ok(!checkSettings({ sprintCount: 0, required: null, roles: null }).ok);
    assert.ok(!checkSettings({ sprintCount: 21, required: null, roles: null }).ok);
    assert.ok(!checkSettings({ sprintCount: 8, required: { FRONTEND: 0, BACKEND: 1, INFRA: 1 }, roles: null }).ok);
    assert.ok(!checkSettings({ sprintCount: 8, required: null, roles: { SPY: 21 } }).ok);
  });

  it('役職の人数の合計が参加人数を超えるか、産業スパイもクラッカーもいなければ始められない', () => {
    assert.ok(checkComposition(4, null).ok);
    assert.ok(checkComposition(4, { SPY: 1, QA: 3 }).ok);
    assert.deepEqual(checkComposition(4, { SPY: 2, QA: 3 }), { ok: false, error: '役職の人数の合計が参加人数を超えています' });
    assert.deepEqual(checkComposition(4, { INSIDER: 1 }), { ok: false, error: '産業スパイかクラッカーを1人以上入れてください' });
  });
});
