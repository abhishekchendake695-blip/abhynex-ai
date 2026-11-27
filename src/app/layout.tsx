import type { Metadata, Viewport } from 'next';
import { Inter, Source_Serif_4 } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'sans-serif'],
});

const sourceSerif4 = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  preload: true,
  fallback: ['Georgia', 'serif'],
});

export const metadata: Metadata = {
  title: {
    default: 'ABHYNEX Ai — Warm Reading Assistant',
    template: '%s | ABHYNEX Ai',
  },
  description:
    'ABHYNEX Ai is a calm, editorial AI chat assistant with a warm paper aesthetic. Features coding mode, reasoning mode with KaTeX math rendering, multi-provider support (Gemini, Groq, OpenRouter, DeepSeek, Exa, Tavily), function calling, and local API key storage.',
  keywords: [
    'AI chat',
    'assistant',
    'coding',
    'reasoning',
    'mathematics',
    'KaTeX',
    'Gemini',
    'Groq',
    'OpenRouter',
    'DeepSeek',
    'Exa',
    'Tavily',
    'function calling',
  ],
  authors: [{ name: 'ABHYNEX Ai' }],
  creator: 'ABHYNEX Ai',
  publisher: 'ABHYNEX Ai',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://abhynex.ai',
    siteName: 'ABHYNEX Ai',
    title: 'ABHYNEX Ai — Warm Reading Assistant',
    description:
      'A calm, editorial AI chat assistant with coding mode, reasoning mode, and multi-provider support.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ABHYNEX Ai interface preview',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ABHYNEX Ai',
    description:
      'A calm, editorial AI chat assistant with coding mode, reasoning mode, and multi-provider support.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
    other: [
      {
        rel: 'icon',
        type: 'image/svg+xml',
        url: '/abhynex-logo.svg',
      },
    ],
  },
  manifest: '/site.webmanifest',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fefdf8' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1916' },
  ],
  colorScheme: 'light dark',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fefdf8' },
    { media: '(prefers-color-scheme: dark)', color: '#1a1916' },
  ],
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${sourceSerif4.variable} abhynex-root`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('abhynex-theme');
                  var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var dark = theme === 'dark' || (!theme && systemDark);
                  document.documentElement.classList.toggle('dark', dark);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="abhynex-body antialiased">
        <a
          href="#main-content"
          className="abhynex-skip-link"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
