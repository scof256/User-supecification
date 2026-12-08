import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const display = localFont({
  src: './fonts/bricolage-grotesque.woff2',
  weight: '400 800',
  variable: '--spec-font-display',
  display: 'swap',
});

const body = localFont({
  src: './fonts/public-sans.woff2',
  weight: '100 900',
  variable: '--spec-font-sans',
  display: 'swap',
});

const title = 'Specwright | Client requirements workspace';
const description = 'Guide client interviews, capture testable requirements, and create a specification your team can build from.';

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: 'website' },
  twitter: { card: 'summary', title, description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
