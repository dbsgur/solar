import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: '1name1',
  description: 'solar SSR 템플릿 (Next.js App Router)',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header>
          <Link href="/">☀️ 1name1</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
