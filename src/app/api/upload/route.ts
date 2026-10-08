import { NextResponse, type NextRequest } from 'next/server';
import { getViewer } from '@/lib/auth/session';
import { UPLOAD_QUOTA } from '@/lib/plan';
import { rateLimit } from '@/lib/ratelimit';
import { AppError } from '@/lib/services/errors';
import { MAX_UPLOAD_BYTES, storeImage } from '@/lib/services/uploads';

export async function POST(req: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  // same-origin only (the session cookie is SameSite=Lax, this closes the gap for POST from other sites)
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 64 * 1024) return NextResponse.json({ error: 'tooLarge' }, { status: 413 });
  if (!(await rateLimit(`upload:${viewer.user.id}`, 40, 3600))) return NextResponse.json({ error: 'rate' }, { status: 429 });

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'noFile' }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: 'tooLarge' }, { status: 413 });

  try {
    const photo = await storeImage(
      viewer.user.id,
      Buffer.from(await file.arrayBuffer()),
      viewer.plan.plus ? UPLOAD_QUOTA.plus : UPLOAD_QUOTA.free,
    );
    return NextResponse.json({ photo });
  } catch (e) {
    if (e instanceof AppError) return NextResponse.json({ error: e.code }, { status: 400 });
    console.error(e);
    return NextResponse.json({ error: 'generic' }, { status: 500 });
  }
}
