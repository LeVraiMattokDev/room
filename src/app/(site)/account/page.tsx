import type { Metadata } from 'next';
import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';
import { portalAction } from '@/app/actions/billing';
import { DeleteForm, PasswordForm, UsernameForm } from '@/components/account/AccountForms';
import { StatsChart } from '@/components/account/StatsChart';
import { LangToggle } from '@/components/site/LangToggle';
import { requireViewer } from '@/lib/auth/session';
import { appDomain } from '@/lib/env';
import { fmt } from '@/lib/i18n/dict';
import { getDict } from '@/lib/i18n/server';
import { OBJECTS } from '@/lib/room/registry';
import { stripeConfigured } from '@/lib/services/billing';
import { getStats } from '@/lib/services/visits';

export const metadata: Metadata = { title: 'Account', robots: { index: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const viewer = await requireViewer();
  const { lang, t } = await getDict();
  const { checkout } = await searchParams;
  const { plan, user } = viewer;
  const date = (d: Date | null) => (d ? d.toLocaleDateString(lang === 'fr' ? 'fr-CH' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
  const stats = plan.plus ? await getStats(user.id) : null;
  const objectName = (type: string) => OBJECTS.find((o) => o.type === type)?.name[lang] ?? type;
  const T = { auth: t.auth, account: t.account };

  return (
    <main className="container account">
      <h1>{t.account.title}</h1>

      {checkout === 'success' && <p className="ok notice">{t.account.checkoutSuccess}</p>}

      {viewer.isAdmin && (
        <section className="px-panel account-card admin-card">
          <h2>{t.account.adminTitle}</h2>
          <p className="muted">{t.account.adminText}</p>
          <Link href="/admin" className="btn btn-sm">{t.account.adminCta}</Link>
        </section>
      )}

      <section className="px-panel account-card">
        <h2>{t.account.plan}</h2>
        <p className="plan-line">
          <span className={`plan-name ${plan.plus ? 'is-plus' : ''}`}>{plan.plus ? t.account.plus : t.account.free}</span>
          {plan.source === 'gift' && <span className="muted">{fmt(t.account.gift, { date: date(plan.until) })}</span>}
          {plan.source === 'stripe' && (
            <span className="muted">{fmt(plan.cancelAtPeriodEnd ? t.account.cancels : t.account.renews, { date: date(plan.until) })}</span>
          )}
        </p>
        {plan.pastDue && <p className="error">{t.account.pastDue}</p>}
        <div className="row">
          {plan.source !== 'stripe' && (
            <Link href="/pricing" className="btn btn-sm">{t.account.upgrade}</Link>
          )}
          {user.stripeCustomerId && stripeConfigured() && (
            <form action={portalAction}>
              <button type="submit" className="btn btn-ghost btn-sm">{t.account.manage}</button>
            </form>
          )}
        </div>
        <p className="muted">
          {t.account.yourLink}: <Link className="mono" href={`/${user.username}`}>{appDomain()}/{user.username}</Link>
        </p>
      </section>

      <section className="px-panel account-card">
        <h2>{t.account.stats}</h2>
        {!stats ? (
          <p className="muted">{t.account.statsLocked}</p>
        ) : stats.totals.views === 0 ? (
          <p className="muted">{t.account.noStats}</p>
        ) : (
          <>
            <p className="muted">{t.account.last30}</p>
            <dl className="totals">
              <div><dt>{t.account.views}</dt><dd>{stats.totals.views}</dd></div>
              <div><dt>{t.account.visitors}</dt><dd>{stats.totals.uniques}</dd></div>
              <div><dt>{t.account.clicks}</dt><dd>{stats.clicks.reduce((a, c) => a + c.count, 0)}</dd></div>
            </dl>
            <StatsChart stats={stats} labels={{ views: t.account.views, visitors: t.account.visitors }} />
            {stats.clicks.length > 0 && (
              <ul className="clicks">
                {stats.clicks.map((c) => (
                  <li key={c.objectType}>
                    <span>{objectName(c.objectType)}</span>
                    <span className="mono">{c.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <div className="account-grid">
        <section className="px-panel account-card">
          <h2>{t.account.username}</h2>
          <UsernameForm t={T} username={user.username} domain={appDomain()} />
        </section>
        <section className="px-panel account-card">
          <h2>{t.account.changePassword}</h2>
          <PasswordForm t={T} />
        </section>
      </div>

      <section className="px-panel account-card">
        <h2>{t.account.language}</h2>
        <LangToggle lang={lang} label={t.common.lang} />
        <p className="muted mono">{user.email}</p>
        <form action={logoutAction}>
          <button type="submit" className="btn btn-ghost btn-sm">{t.nav.logout}</button>
        </form>
      </section>

      <section className="px-panel account-card danger-zone">
        <h2>{t.account.deleteTitle}</h2>
        <DeleteForm t={T} />
      </section>
    </main>
  );
}
