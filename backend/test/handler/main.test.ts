import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fixedApp } from './helpers.ts';

describe('存在しない API', () => {
  it('404 が ErrorResponse の形で返る', async () => {
    const res = await fixedApp().request('/api/nope');
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'Not Found' });
  });
});
