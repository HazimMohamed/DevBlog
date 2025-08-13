import './globals.css';
import { Source_Serif_4, EB_Garamond } from 'next/font/google';

const serif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['400', '600', '700'],
  display: 'swap',
});

const displaySerif = EB_Garamond({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['500', '600', '700'],
  display: 'swap',
});

export const metadata = {
  title: 'MDX Blog',
  description: 'A minimal Next.js + MDX blog',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${displaySerif.variable}`}>
      <body>
        <header className="site">
          <div className="inner">
            <div className="brand"><span className="dot" />MDX Blog</div>
            <nav>
              <a href="/">Home</a>
              <a href="/posts/replicators">Replicators</a>
            </nav>
          </div>
        </header>
        <main>
          <div className="container">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
