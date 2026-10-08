'use server';

import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/auth/session';
import { appUrl } from '@/lib/env';
import { rateLimit } from '@/lib/ratelimit';
import { ensureCustomer, priceFor, stripe, stripeConfigured } from '@/lib/services/billing';

export async function checkoutAction(form: FormData) {
  const viewer = await getViewer();
  if (!viewer) redirect('/signup');
  if (!stripeConfigured()) redirect('/pricing?error=stripe');
  if (viewer.plan.source === 'stripe') redirect('/account');
  if (form.get('accept') !== '1') redirect('/pricing?error=accept');
  if (!(await rateLimit(`checkout:${viewer.user.id}`, 10, 3600))) redirect('/pricing?error=rate');
  const interval = form.get('interval') === 'year' ? 'year' : 'month';
  const s = await stripe();
  const customer = await ensureCustomer(viewer.user);
  const session = await s.checkout.sessions.create({
    mode: 'subscription',
    customer,
    client_reference_id: viewer.user.id,
    line_items: [{ price: priceFor(interval), quantity: 1 }],
    allow_promotion_codes: true,
    subscription_data: { metadata: { userId: viewer.user.id } },
    locale: viewer.user.lang === 'fr' ? 'fr' : 'en',
    success_url: `${appUrl()}/account?checkout=success`,
    cancel_url: `${appUrl()}/pricing`,
  });
  redirect(session.url!);
}

export async function portalAction() {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  if (!viewer.user.stripeCustomerId || !stripeConfigured()) redirect('/account');
  const s = await stripe();
  const portal = await s.billingPortal.sessions.create({
    customer: viewer.user.stripeCustomerId,
    return_url: `${appUrl()}/account`,
  });
  redirect(portal.url);
}
