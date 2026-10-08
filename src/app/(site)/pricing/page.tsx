import type { Metadata } from 'next';
import Link from 'next/link';
import { checkoutAction } from '@/app/actions/billing';
import { getViewer } from '@/lib/auth/session';
import { getDict } from '@/lib/i18n/server';
import { stripeConfigured } from '@/lib/services/billing';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.pricing.title, description: t.pricing.lead, alternates: { canonical: '/pricing' } };
}

const PRICE_MONTH = process.env.DISPLAY_PRICE_MONTHLY ?? '2 €';
const PRICE_YEAR = process.env.DISPLAY_PRICE_YEARLY ?? '20 €';

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ t }, viewer] = await Promise.all([getDict(), getViewer()]);
  const { error } = await searchParams;
  const isPlus = viewer?.plan.plus;
  const canPay = stripeConfigured();
  return (
    <main className="container pricing">
      <header className="page-head">
        <h1>{t.pricing.title}</h1>
        <p className="lead">{t.pricing.lead}</p>
      </header>
      {error === 'stripe' && <p className="error notice">{t.account.stripeMissing}</p>}
      <div className="plans">
        <section className="px-panel plan">
          <h2>{t.pricing.free}</h2>
          <p className="price">{t.pricing.freePrice}</p>
          <ul className="ticks">
            {t.pricing.freeItems.map((i) => <li key={i}>{i}</li>)}
          </ul>
          {!viewer ? (
            <Link href="/signup" className="btn btn-ghost">{t.pricing.ctaFree}</Link>
          ) : !isPlus ? (
            <p className="muted">{t.pricing.current}</p>
          ) : null}
        </section>

        <section className="px-panel plan plan-plus">
          <h2>{t.pricing.plus}</h2>
          <p className="price">
            {PRICE_MONTH} <span className="muted">{t.pricing.perMonth}</span>
          </p>
          <p className="muted">
            {t.pricing.yearly} : {PRICE_YEAR} {t.pricing.perYear} · <span className="accent">{t.pricing.yearlyNote}</span>
          </p>
          <ul className="ticks">
            {t.pricing.plusItems.map((i) => <li key={i}>{i}</li>)}
          </ul>
          {isPlus ? (
            <p className="accent">{t.pricing.current}</p>
          ) : !viewer ? (
            <Link href="/signup" className="btn">{t.pricing.cta}</Link>
          ) : (
            <div className="row">
              <form action={checkoutAction}>
                <input type="hidden" name="interval" value="month" />
                <button type="submit" className="btn" disabled={!canPay}>{t.pricing.monthly} · {PRICE_MONTH}</button>
              </form>
              <form action={checkoutAction}>
                <input type="hidden" name="interval" value="year" />
                <button type="submit" className="btn btn-ghost" disabled={!canPay}>{t.pricing.yearly} · {PRICE_YEAR}</button>
              </form>
            </div>
          )}
          <p className="hint">{t.pricing.promo}</p>
        </section>
      </div>
    </main>
  );
}
