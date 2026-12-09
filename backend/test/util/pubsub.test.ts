import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PubSub } from '../../src/util/pubsub.ts';

describe('PubSub', () => {
  it('publish すると、そのキーの購読者だけが呼ばれる', () => {
    const pubsub = new PubSub();
    const calls: string[] = [];
    pubsub.subscribe('A', () => calls.push('A-1'));
    pubsub.subscribe('A', () => calls.push('A-2'));
    pubsub.subscribe('B', () => calls.push('B-1'));

    pubsub.publish('A');
    assert.deepEqual(calls, ['A-1', 'A-2']);
  });

  it('購読をやめると呼ばれなくなり、数からも消える', () => {
    const pubsub = new PubSub();
    let count = 0;
    const unsubscribe = pubsub.subscribe('A', () => count++);
    assert.equal(pubsub.size('A'), 1);

    unsubscribe();
    unsubscribe(); // 2回呼んでも困らない
    pubsub.publish('A');
    assert.equal(count, 0);
    assert.equal(pubsub.size('A'), 0);
  });

  it('呼ばれている途中でほかの購読者がやめても、その回は全員に1回ずつ届く', () => {
    const pubsub = new PubSub();
    const calls: string[] = [];
    let unsubscribeSecond = () => {};
    pubsub.subscribe('A', () => {
      calls.push('first');
      unsubscribeSecond();
    });
    unsubscribeSecond = pubsub.subscribe('A', () => calls.push('second'));

    pubsub.publish('A');
    assert.deepEqual(calls, ['first', 'second']);
    pubsub.publish('A');
    assert.deepEqual(calls, ['first', 'second', 'first']);
  });

  it('購読者がいないキーに publish しても何も起きない', () => {
    assert.doesNotThrow(() => new PubSub().publish('NONE'));
  });
});
