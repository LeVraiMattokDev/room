import { describe, expect, it } from 'vitest';
import { rateLimit } from '../src/lib/ratelimit';

describe('rate limiting', () => {
  it('allows up to the limit, then blocks', async () => {
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await rateLimit('test:key', 3, 60));
    expect(results).toEqual([true, true, true, false, false]);
  });

  it('keys are independent', async () => {
    await rateLimit('a', 1, 60);
    expect(await rateLimit('a', 1, 60)).toBe(false);
    expect(await rateLimit('b', 1, 60)).toBe(true);
  });
});
