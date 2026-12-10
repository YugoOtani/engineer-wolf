import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Presence } from '../../src/util/presence.ts';

describe('Presence', () => {
  it('定期取得を繰り返すと接続は1本のまま延長され、最後の取得から時間が経つと切れる', () => {
    const presence = new Presence();
    assert.equal(presence.refreshPoll('G', 'a', 2_000), true);
    assert.equal(presence.refreshPoll('G', 'a', 3_000), false);
    assert.deepEqual(presence.expirePolls(2_000), new Set());
    assert.deepEqual(presence.members('G'), new Set(['a']));
    assert.deepEqual(presence.expirePolls(3_000), new Set(['G']));
    assert.deepEqual(presence.members('G'), new Set());
  });

  it('SSE が残っていれば定期取得の期限後もオンラインのまま', () => {
    const presence = new Presence();
    assert.equal(presence.connect('G', 'a'), true);
    assert.equal(presence.refreshPoll('G', 'a', 2_000), false);
    assert.deepEqual(presence.expirePolls(2_000), new Set());
    assert.deepEqual(presence.members('G'), new Set(['a']));
    assert.equal(presence.disconnect('G', 'a'), true);
  });
  it('つながった人が members に入り、切れると外れる', () => {
    const presence = new Presence();
    assert.equal(presence.connect('G', 'a'), true);
    assert.deepEqual([...presence.members('G')], ['a']);
    assert.equal(presence.disconnect('G', 'a'), true);
    assert.deepEqual([...presence.members('G')], []);
  });

  it('同じ人が2本つないだら、2本とも切れるまでつながっている', () => {
    const presence = new Presence();
    assert.equal(presence.connect('G', 'a'), true);
    assert.equal(presence.connect('G', 'a'), false);
    assert.equal(presence.disconnect('G', 'a'), false);
    assert.deepEqual([...presence.members('G')], ['a']);
    assert.equal(presence.disconnect('G', 'a'), true);
    assert.deepEqual([...presence.members('G')], []);
  });

  it('グループごとに分かれる', () => {
    const presence = new Presence();
    presence.connect('G', 'a');
    presence.connect('H', 'b');
    assert.deepEqual([...presence.members('G')], ['a']);
    assert.deepEqual([...presence.members('H')], ['b']);
  });

  it('つながっていない人を切っても何も起きない', () => {
    const presence = new Presence();
    assert.equal(presence.disconnect('G', 'a'), false);
    assert.deepEqual([...presence.members('G')], []);
  });
});
