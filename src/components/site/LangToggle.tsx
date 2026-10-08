'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { setLang } from '@/app/actions/lang';

export function LangToggle({ lang, label }: { lang: 'en' | 'fr'; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="lang-toggle"
      disabled={pending}
      lang={lang === 'en' ? 'fr' : 'en'}
      onClick={() =>
        start(async () => {
          await setLang(lang === 'en' ? 'fr' : 'en');
          router.refresh();
        })
      }
    >
      {label}
    </button>
  );
}
