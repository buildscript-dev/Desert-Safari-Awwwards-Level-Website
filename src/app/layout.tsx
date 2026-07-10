import './globals.css';
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { Cormorant_Garamond, Inter, JetBrains_Mono } from 'next/font/google';

// Self-hosted at build time — no render-blocking Google Fonts stylesheet,
// no third-party connections, no flash of unstyled text under the veil.
const display = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '600'],
  style: ['normal', 'italic'],
  variable: '--font-display',
});
const sans = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '600'],
  variable: '--font-sans',
});
const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://desert-journey.vercel.app'),
  title: 'Sirocco — Journey Through the Desert Mountains',
  description: 'A scroll-driven cinematic experience through desert canyons, dunes, and starlit valleys.',
  openGraph: {
    title: 'Sirocco — Journey Through the Desert Mountains',
    description: 'Seven chapters from first light to a campfire under the stars. Scroll, or let the journey play itself.',
    url: 'https://desert-journey.vercel.app',
    images: ['/og.jpg'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sirocco — Journey Through the Desert Mountains',
    description: 'A cinematic 3D desert journey told through scroll.',
    images: ['/og.jpg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
