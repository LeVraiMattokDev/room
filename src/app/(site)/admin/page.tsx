import { desc, ilike, inArray, or } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { revokeAction } from '@/app/actions/admin';
import { GrantForm, ResetLinkForm } from '@/components/admin/AdminForms';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { subscriptions, users } from '@/lib/db/schema';
import { getDict } from '@/lib/i18n/server';
import { planState } from '@/lib/plan';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { t: all } = await getDict();
  const t = all.admin;
  const { q = '' } = await searchParams;
  const term = q.trim().toLowerCase().replace(/[%_]/g, '');
  const rows = await db()
    .select()
    .from(users)
    .where(term ? or(ilike(users.username, `%${term}%`), ilike(users.email, `%${term}%`)) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(50);
  const subs = rows.length ? await db().select().from(subscriptions).where(inArray(subscriptions.userId, rows.map((r) => r.id))) : [];
  const inMonth = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);

  return (
    <main className="container admin">
      <h1>Admin</h1>
      <p className="muted">{t.intro}</p>
      <form className="admin-search">
        <input name="q" defaultValue={q} placeholder={t.searchPlaceholder} className="input" aria-label={t.search} />
        <button type="submit" className="btn btn-ghost btn-sm">{t.search}</button>
      </form>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t.user}</th>
              <th>{t.plan}</th>
              <th>{t.gift}</th>
              <th>{t.password}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const p = planState(u, subs.filter((s) => s.userId === u.id));
              return (
                <tr key={u.id}>
                  <td>
                    <Link href={`/${u.username}`} className="mono">@{u.username}</Link>
                    <div className="muted mono small">{u.email}</div>
                    <div className="muted small">{u.createdAt.toISOString().slice(0, 10)}</div>
                  </td>
                  <td>
                    {p.plus ? <strong className="accent">Room+</strong> : t.free}
                    <div className="muted small">
                      {p.source === 'stripe' && `Stripe · ${p.until?.toISOString().slice(0, 10) ?? ''}${p.pastDue ? ` · ${t.pastDue}` : ''}`}
                      {p.source === 'gift' && `gift → ${p.until?.toISOString().slice(0, 10)}`}
                    </div>
                  </td>
                  <td>
                    <GrantForm userId={u.id} defaultDate={inMonth} label={t.give} />
                    {u.plusUntil && (
                      <form action={revokeAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <button type="submit" className="link-btn small">{t.revoke}</button>
                      </form>
                    )}
                  </td>
                  <td>
                    <ResetLinkForm userId={u.id} label={t.resetLink} linkLabel={t.resetLinkLabel} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
