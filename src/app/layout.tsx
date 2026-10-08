import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans, Pixelify_Sans } from 'next/font/google';
import { getDict } from '@/lib/i18n/server';
import { appUrl } from '@/lib/env';
import './globals.css';

const pixel = Pixelify_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-pixel', display: 'swap' });
const body = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-body', display: 'swap' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return {
    metadataBase: new URL(appUrl()),
    title: { default: t.meta.title, template: '%s · Room' },
    description: t.meta.description,
    openGraph: { siteName: 'Room', type: 'website' },
    twitter: { card: 'summary_large_image' },
    icons: { icon: '/icon.svg' },
  };
}

export const viewport: Viewport = {
  themeColor: '#07060f',
  colorScheme: 'dark',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getDict();
  return (
    <html lang={lang} className={`${pixel.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
