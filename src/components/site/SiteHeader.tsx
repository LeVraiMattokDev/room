import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';
import { getViewer } from '@/lib/auth/session';
import { getDict } from '@/lib/i18n/server';
import { LangToggle } from './LangToggle';
import { Logo } from './Logo';
import { MobileMenu, type MenuItem } from './MobileMenu';

export async function SiteHeader() {
  const [{ lang, t }, viewer] = await Promise.all([getDict(), getViewer()]);
  const items: MenuItem[] = [
    { href: '/demo', label: t.nav.demo },
    { href: '/pricing', label: t.nav.pricing },
    ...(viewer
      ? [
          ...(viewer.isAdmin ? [{ href: '/admin', label: t.nav.admin }] : []),
          { href: `/${viewer.user.username}`, label: t.nav.myRoom },
          { href: '/account', label: t.nav.account },
        ]
      : [{ href: '/login', label: t.nav.login }]),
  ];
  const logout = viewer && (
    <form action={logoutAction}>
      <button type="submit" className="lang-toggle">{t.nav.logout}</button>
    </form>
  );
  return (
    <header className="site-header">
      <Link href="/" className="logo" aria-label="Room">
        <Logo />
      </Link>
      <nav aria-label="Main" className="dnav">
        {items.map((i) => (
          <Link key={i.href} href={i.href}>{i.label}</Link>
        ))}
        <Link href={viewer ? '/edit' : '/signup'} className="btn btn-sm">
          {viewer ? t.nav.editor : t.nav.signup}
        </Link>
        {logout}
        <LangToggle lang={lang} label={t.common.lang} />
      </nav>
      <div className="mbar">
        <Link href={viewer ? '/edit' : '/signup'} className="btn btn-sm">
          {viewer ? t.nav.editor : t.nav.signup}
        </Link>
        <MobileMenu
          items={items}
          label={t.nav.menu}
          closeLabel={t.room.close}
          extra={
            <div className="mnav-extra">
              <LangToggle lang={lang} label={t.common.lang} />
              {logout}
            </div>
          }
        />
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const { t } = await getDict();
  return (
    <footer className="site-footer">
      <span>Room · {new Date().getFullYear()}</span>
      <nav aria-label={t.legal.footer} className="footer-links">
        <Link href="/demo">{t.nav.demo}</Link>
        <Link href="/pricing">{t.nav.pricing}</Link>
        <Link href="/legal/terms">{t.legal.termsShort}</Link>
        <Link href="/legal/sales">{t.legal.salesShort}</Link>
        <Link href="/legal/privacy">{t.legal.privacyShort}</Link>
      </nav>
    </footer>
  );
}
