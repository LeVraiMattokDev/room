import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { db } from '../src/lib/db';
import { users } from '../src/lib/db/schema';
import { planState } from '../src/lib/plan';
import { grantPlus, revokePlus } from '../src/lib/services/billing';
import { makeUser } from './helpers';

const admin = { isAdmin: true };
const day = 864e5;

async function userRow(id: string) {
  const [u] = await db().select().from(users).where(eq(users.id, id));
  return u;
}

describe('manual Room+ (admin gift)', () => {
  it('gives Room+ until the chosen date, then expires on its own', async () => {
    const u = await makeUser();
    const until = new Date(Date.now() + 90 * day);
    await grantPlus(admin, u.id, until);
    const row = await userRow(u.id);
    expect(planState(row, [])).toMatchObject({ plus: true, source: 'gift' });
    expect(planState(row, [], new Date(until.getTime() + 1000)).plus).toBe(false);
  });

  it('only admins can grant or revoke', async () => {
    const u = await makeUser();
    await expect(grantPlus({ isAdmin: false }, u.id, new Date(Date.now() + day))).rejects.toMatchObject({ code: 'forbidden' });
    await expect(grantPlus(null, u.id, new Date(Date.now() + day))).rejects.toMatchObject({ code: 'forbidden' });
    await expect(revokePlus({ isAdmin: false }, u.id)).rejects.toMatchObject({ code: 'forbidden' });
    expect((await userRow(u.id)).plusUntil).toBeNull();
  });

  it('refuses dates in the past or absurdly far away', async () => {
    const u = await makeUser();
    await expect(grantPlus(admin, u.id, new Date(Date.now() - day))).rejects.toMatchObject({ code: 'invalidDate' });
    await expect(grantPlus(admin, u.id, new Date('invalid'))).rejects.toMatchObject({ code: 'invalidDate' });
    await expect(grantPlus(admin, u.id, new Date(Date.now() + 20 * 365 * day))).rejects.toMatchObject({ code: 'invalidDate' });
  });

  it('can be revoked', async () => {
    const u = await makeUser();
    await grantPlus(admin, u.id, new Date(Date.now() + 30 * day));
    await revokePlus(admin, u.id);
    expect(planState(await userRow(u.id), []).plus).toBe(false);
  });

  it('a Stripe subscription takes precedence while active', async () => {
    const u = await makeUser();
    await grantPlus(admin, u.id, new Date(Date.now() + 30 * day));
    const sub = { status: 'active', currentPeriodEnd: new Date(Date.now() + 10 * day), cancelAtPeriodEnd: false };
    expect(planState(await userRow(u.id), [sub]).source).toBe('stripe');
  });

  it('unknown user', async () => {
    await expect(grantPlus(admin, '00000000-0000-0000-0000-000000000000', new Date(Date.now() + day))).rejects.toMatchObject({ code: 'notFound' });
  });
});
