import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignupForm } from '@/components/auth/AuthForms';
import { getViewer } from '@/lib/auth/session';
import { appDomain } from '@/lib/env';
import { getDict } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.auth.signupTitle };
}

export default async function SignupPage() {
  if (await getViewer()) redirect('/edit');
  const { t } = await getDict();
  return (
    <main className="narrow auth-page">
      <h1>{t.auth.signupTitle}</h1>
      <div className="px-panel auth-card">
        <SignupForm t={t.auth} domain={appDomain()} legal={{ terms: t.legal.terms, privacy: t.legal.privacy }} />
      </div>
    </main>
  );
}
