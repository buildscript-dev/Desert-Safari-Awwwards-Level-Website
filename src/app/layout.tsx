import './globals.css';
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/react';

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Inter:wght@300;400;600&family=JetBrains+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
