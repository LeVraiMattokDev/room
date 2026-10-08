import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { uploadDir } from '@/lib/services/uploads';

const USER_RE = /^[0-9a-f-]{36}$/;
const FILE_RE = /^[0-9a-f-]{36}(-t)?\.webp$/;

/** Serve uploaded images from the data volume. File names are UUIDs, so they are cached forever. */
export async function GET(_: Request, { params }: { params: Promise<{ userId: string; file: string }> }) {
  const { userId, file } = await params;
  if (!USER_RE.test(userId) || !FILE_RE.test(file)) return new Response('Not found', { status: 404 });
  const p = path.join(/*turbopackIgnore: true*/ uploadDir(), userId, file);
  try {
    const s = await stat(p);
    const stream = Readable.toWeb(createReadStream(p)) as ReadableStream;
    return new Response(stream, {
      headers: {
        'Content-Type': 'image/webp',
        'Content-Length': String(s.size),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
