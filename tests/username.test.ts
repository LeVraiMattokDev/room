import { describe, expect, it } from 'vitest';
import { checkUsername } from '../src/lib/auth/username';
import { changeUsername, createAccount, isUsernameAvailable } from '../src/lib/services/accounts';
import { AppError } from '../src/lib/services/errors';
import { makeUser } from './helpers';

describe('username rules', () => {
  it('accepts simple handles and normalises case', () => {
    expect(checkUsername('Mila')).toEqual({ ok: true, value: 'mila' });
    expect(checkUsername('night.owl_42')).toEqual({ ok: true, value: 'night.owl_42' });
  });

  it('rejects bad formats', () => {
    for (const bad of ['ab', '-mila', 'mila-', 'mi la', 'mila!', 'a'.repeat(25), 'mi..la', 'émile']) {
      expect(checkUsername(bad).ok, bad).toBe(false);
    }
  });

  it('rejects names that collide with app routes', () => {
    for (const r of ['admin', 'login', 'api', 'pricing', 'demo', 'edit', 'Account']) {
      expect(checkUsername(r)).toEqual({ ok: false, reason: 'reserved' });
    }
  });
});

describe('username uniqueness', () => {
  it('refuses a username already taken, whatever the case', async () => {
    await makeUser('mila');
    await expect(createAccount({ email: 'other@example.test', password: 'correct horse battery', username: 'MILA' }))
      .rejects.toMatchObject({ code: 'taken' });
    expect(await isUsernameAvailable('Mila')).toBe('taken');
    expect(await isUsernameAvailable('mila2')).toBe('ok');
  });

  it('refuses a second account with the same email', async () => {
    await makeUser('first');
    await expect(createAccount({ email: 'FIRST@example.test', password: 'correct horse battery', username: 'second' }))
      .rejects.toMatchObject({ code: 'emailTaken' });
  });

  it('refuses renaming to an existing username', async () => {
    await makeUser('alice');
    const bob = await makeUser('bob');
    await expect(changeUsername(bob.id, 'Alice')).rejects.toBeInstanceOf(AppError);
    await expect(changeUsername(bob.id, 'Alice')).rejects.toMatchObject({ code: 'taken' });
    expect(await changeUsername(bob.id, 'Bobby')).toBe('bobby');
  });

  it('still guarantees uniqueness under concurrent signups', async () => {
    const results = await Promise.allSettled(
      [1, 2, 3].map((i) => createAccount({ email: `race${i}@example.test`, password: 'correct horse battery', username: 'racer' })),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });
});
