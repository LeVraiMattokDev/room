import type { Metadata } from 'next';
import { ResetForm } from '@/components/auth/AuthForms';
import { getDict } from '@/lib/i18n/server';

export const metadata: Metadata = { robots: { index: false } };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { t } = await getDict();
  const { token } = await params;
  return (
    <main className="narrow auth-page">
      <h1>{t.auth.resetTitle}</h1>
      <div className="px-panel auth-card">
        <ResetForm t={t.auth} token={token} />
      </div>
    </main>
  );
}
