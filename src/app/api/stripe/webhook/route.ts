import { NextResponse, type NextRequest } from 'next/server';
import { AppError } from '@/lib/services/errors';
import { verifyAndHandle } from '@/lib/services/billing';

export async function POST(req: NextRequest) {
  const payload = await req.text();
  try {
    const result = await verifyAndHandle(payload, req.headers.get('stripe-signature'));
    return NextResponse.json({ received: true, result });
  } catch (e) {
    if (e instanceof AppError && e.code === 'badSignature') return NextResponse.json({ error: 'bad signature' }, { status: 400 });
    if (e instanceof AppError && e.code === 'stripeNotConfigured') return NextResponse.json({ error: 'not configured' }, { status: 503 });
    console.error('[stripe webhook]', e);
    // 500 → Stripe retries later
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
