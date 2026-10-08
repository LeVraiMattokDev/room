import { and, eq, gt, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { checkUsername } from '../auth/username';
import { PASSWORD_MAX, PASSWORD_MIN, fakeVerify, hashPassword, verifyPassword } from '../auth/password';
import { randomToken, sha256 } from '../crypto';
import { db } from '../db';
import { passwordResets, rooms, users, type User } from '../db/schema';
import { starterRoom } from './rooms';
import { AppError, isUniqueViolation } from './errors';

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const passwordSchema = z.string().min(PASSWORD_MIN).max(PASSWORD_MAX);

/** Create the user and their starter room. Username uniqueness is case-insensitive. */
export async function createAccount(input: { email: string; password: string; username: string; lang?: string }): Promise<User> {
  const email = emailSchema.safeParse(input.email);
  if (!email.success) throw new AppError('email');
  if (!passwordSchema.safeParse(input.password).success) throw new AppError('password');
  const u = checkUsername(input.username);
  if (!u.ok) throw new AppError(u.reason === 'reserved' ? 'reserved' : 'username');

  const passwordHash = await hashPassword(input.password);
  try {
    return await db().transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ email: email.data, passwordHash, username: u.value, lang: input.lang === 'fr' ? 'fr' : 'en' })
        .returning();
      const room = starterRoom(u.value);
      await tx.insert(rooms).values({ userId: user.id, theme: room.theme, objects: room.objects });
      return user;
    });
  } catch (e) {
    if (isUniqueViolation(e, 'username')) throw new AppError('taken');
    if (isUniqueViolation(e, 'email')) throw new AppError('emailTaken');
    throw e;
  }
}

export async function authenticate(emailRaw: string, password: string): Promise<User | null> {
  const email = emailSchema.safeParse(emailRaw);
  if (!email.success || password.length > PASSWORD_MAX) return fakeVerify(password).then(() => null);
  const [user] = await db().select().from(users).where(eq(users.email, email.data));
  if (!user) return fakeVerify(password).then(() => null);
  return (await verifyPassword(user.passwordHash, password)) ? user : null;
}

export async function isUsernameAvailable(raw: string): Promise<'ok' | 'format' | 'reserved' | 'taken'> {
  const u = checkUsername(raw);
  if (!u.ok) return u.reason;
  const [hit] = await db().select({ id: users.id }).from(users).where(eq(users.username, u.value));
  return hit ? 'taken' : 'ok';
}

export async function changeUsername(userId: string, raw: string): Promise<string> {
  const u = checkUsername(raw);
  if (!u.ok) throw new AppError(u.reason === 'reserved' ? 'reserved' : 'username');
  try {
    await db().update(users).set({ username: u.value }).where(eq(users.id, userId));
  } catch (e) {
    if (isUniqueViolation(e, 'username')) throw new AppError('taken');
    throw e;
  }
  return u.value;
}

export async function changePassword(userId: string, current: string, next: string) {
  const [user] = await db().select().from(users).where(eq(users.id, userId));
  if (!user || !(await verifyPassword(user.passwordHash, current))) throw new AppError('invalid');
  if (!passwordSchema.safeParse(next).success) throw new AppError('password');
  await db().update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, userId));
}

/** Admin-issued reset link (there is no email sending). Valid 48 hours, single use. */
export async function createResetToken(userId: string): Promise<string> {
  const token = randomToken();
  await db().insert(passwordResets).values({ id: sha256(token), userId, expiresAt: new Date(Date.now() + 48 * 3600e3) });
  return token;
}

export async function consumeResetToken(token: string, newPassword: string): Promise<string> {
  if (!passwordSchema.safeParse(newPassword).success) throw new AppError('password');
  const id = sha256(token);
  const hash = await hashPassword(newPassword);
  return db().transaction(async (tx) => {
    const [row] = await tx
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResets.id, id), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
      .returning();
    if (!row) throw new AppError('resetInvalid');
    await tx.update(users).set({ passwordHash: hash }).where(eq(users.id, row.userId));
    return row.userId;
  });
}

export async function deleteAccount(userId: string) {
  // rows cascade; uploaded files are removed by the caller
  await db().delete(users).where(eq(users.id, userId));
}
