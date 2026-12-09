import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { shuffle } from '../../src/util/shuffle.ts';

describe('shuffle', () => {
  it('要素は変えずに並びだけを変え、元の配列は変えない', () => {
    const items = [1, 2, 3, 4, 5];
    const shuffled = shuffle(items, () => 0);
    assert.deepEqual([...shuffled].sort(), [1, 2, 3, 4, 5]);
    assert.notDeepEqual(shuffled, items);
    assert.deepEqual(items, [1, 2, 3, 4, 5]);
  });
});
