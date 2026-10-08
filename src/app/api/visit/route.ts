import { eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { SESSION_COOKIE } from '@/lib/auth/session';
import { sha256 } from '@/lib/crypto';
import { db } from '@/lib/db';
import { sessions, users } from '@/lib/db/schema';
import { rateLimit } from '@/lib/ratelimit';
import { getObjectDef } from '@/lib/room/registry';
import { ipFromHeaders } from '@/lib/request';
import { isBot, recordClick, recordView } from '@/lib/services/visits';

const body = z.object({ username: z.string().max(40), object: z.string().max(40).optional() });

export async function POST(req: NextRequest) {
  const ua = req.headers.get('user-agent');
  if (isBot(ua)) return new NextResponse(null, { status: 204 });
  const ip = ipFromHeaders(req.headers);
  if (!(await rateLimit(`visit:${ip}`, 60, 60))) return new NextResponse(null, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const [owner] = await db().select({ id: users.id }).from(users).where(eq(users.username, parsed.data.username.toLowerCase()));
  if (!owner) return new NextResponse(null, { status: 204 });

  // don't count owners looking at their own room
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const [s] = await db().select({ userId: sessions.userId }).from(sessions).where(eq(sessions.id, sha256(token)));
    if (s?.userId === owner.id) return new NextResponse(null, { status: 204 });
  }

  if (parsed.data.object) {
    if (getObjectDef(parsed.data.object)) await recordClick(owner.id, parsed.data.object);
  } else {
    await recordView(owner.id, ip, ua ?? '');
  }
  return new NextResponse(null, { status: 204 });
}
