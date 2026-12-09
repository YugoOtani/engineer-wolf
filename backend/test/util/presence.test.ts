import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Presence } from '../../src/util/presence.ts';

describe('Presence', () => {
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
