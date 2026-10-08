import type { Metadata } from 'next';
import Link from 'next/link';
import { checkoutAction } from '@/app/actions/billing';
import { withLegalLinks } from '@/components/LegalLinks';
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
      {error === 'accept' && <p className="error notice">{t.pricing.mustAccept}</p>}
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
            <form action={checkoutAction} className="form-stack">
              <label className="check accept">
                <input type="checkbox" name="accept" value="1" required />
                <span>{withLegalLinks(t.pricing.acceptSales, { sales: t.legal.sales })}</span>
              </label>
              <div className="row">
                <button type="submit" name="interval" value="month" className="btn" disabled={!canPay}>
                  {t.pricing.monthly} · {PRICE_MONTH}
                </button>
                <button type="submit" name="interval" value="year" className="btn btn-ghost" disabled={!canPay}>
                  {t.pricing.yearly} · {PRICE_YEAR}
                </button>
              </div>
            </form>
          )}
          <p className="hint">{t.pricing.promo}</p>
        </section>
      </div>
    </main>
  );
}
