// Dev seed: creates the demo account "mila" with the demo room content.
// Usage: npm run db:seed   (reads SEED_PASSWORD from .env, see .env.example)
import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db';
import { rooms, users } from '../src/lib/db/schema';
import { DEMO_ROOM } from '../src/lib/room/sample';
import { createAccount } from '../src/lib/services/accounts';

const password = process.env.SEED_PASSWORD;
if (!password || password.length < 10) {
  console.error('Set SEED_PASSWORD (10+ chars) in .env');
  process.exit(1);
}

const [existing] = await db().select().from(users).where(eq(users.username, 'mila'));
const user = existing ?? (await createAccount({ email: 'mila@example.test', password, username: 'mila' }));
await db().update(rooms).set({ theme: DEMO_ROOM.theme, objects: DEMO_ROOM.objects }).where(eq(rooms.userId, user.id));
console.log(`seeded @mila (mila@example.test) — log in with SEED_PASSWORD`);
process.exit(0);
