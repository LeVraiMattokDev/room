import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';
import { getViewer } from '@/lib/auth/session';
import { getDict } from '@/lib/i18n/server';
import { LangToggle } from './LangToggle';
import { Logo } from './Logo';

export async function SiteHeader() {
  const [{ lang, t }, viewer] = await Promise.all([getDict(), getViewer()]);
  return (
    <header className="site-header">
      <Link href="/" className="logo" aria-label="Room">
        <Logo />
      </Link>
      <nav aria-label="Main">
        <Link href="/demo" className="hide-sm">{t.nav.demo}</Link>
        <Link href="/pricing">{t.nav.pricing}</Link>
        {viewer ? (
          <>
            {viewer.isAdmin && <Link href="/admin" className="hide-sm">{t.nav.admin}</Link>}
            <Link href="/account">{t.nav.account}</Link>
            <Link href="/edit" className="btn btn-sm">{t.nav.editor}</Link>
            <form action={logoutAction} className="hide-sm">
              <button type="submit" className="lang-toggle">{t.nav.logout}</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login">{t.nav.login}</Link>
            <Link href="/signup" className="btn btn-sm">{t.nav.signup}</Link>
          </>
        )}
        <LangToggle lang={lang} label={t.common.lang} />
      </nav>
    </header>
  );
}

export async function SiteFooter() {
  const { lang } = await getDict();
  return (
    <footer className="site-footer">
      <span>Room · {new Date().getFullYear()}</span>
      <span>
        <Link href="/demo">{lang === 'fr' ? 'Room de démo' : 'Demo room'}</Link>
        {' · '}
        <Link href="/pricing">{lang === 'fr' ? 'Tarifs' : 'Pricing'}</Link>
      </span>
    </footer>
  );
}
