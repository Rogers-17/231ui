import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@231ui/css/231ui.min.css';
import '@231ui/css/base.min.css';
import { Load231UIElements } from './load-231ui-elements';
import { ThemeToggle } from './theme-toggle';
import './globals.css';

export const metadata: Metadata = {
  title: 'Register · 231UI Next.js starter',
  description: 'A registration form built with 231UI and Next.js.',
};

export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    // ThemeToggle changes data-lr-theme on the client; tell React not to
    // treat that attribute change as a hydration mismatch.
    <html lang="en" data-lr-theme="light" suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main">
          Skip to the form
        </a>
        <header className="site-header">
          <p className="site-name">Your app</p>
          <ThemeToggle />
        </header>
        {children}
        <Load231UIElements />
      </body>
    </html>
  );
}
