import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/AuthForms';
import { getViewer } from '@/lib/auth/session';
import { getDict } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.auth.loginTitle };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getViewer()) redirect('/edit');
  const { t } = await getDict();
  const { next } = await searchParams;
  return (
    <main className="narrow auth-page">
      <h1>{t.auth.loginTitle}</h1>
      <div className="px-panel auth-card">
        <LoginForm t={t.auth} next={next} />
      </div>
    </main>
  );
}
