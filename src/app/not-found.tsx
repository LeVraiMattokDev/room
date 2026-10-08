import Link from 'next/link';
import { getDict } from '@/lib/i18n/server';

export default async function NotFound() {
  const { lang } = await getDict();
  return (
    <main className="narrow auth-page" style={{ minHeight: '100svh', alignContent: 'center' }}>
      <h1>404</h1>
      <p className="muted">{lang === 'fr' ? 'Cette page n’existe pas.' : 'This page does not exist.'}</p>
      <p>
        <Link href="/" className="btn btn-ghost">{lang === 'fr' ? 'Retour à l’accueil' : 'Back home'}</Link>
      </p>
    </main>
  );
}
