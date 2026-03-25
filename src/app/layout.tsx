import type { Metadata } from 'next';
import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const spaceGrotesk = Space_Grotesk({ variable: '--font-display', subsets: ['latin'], weight: ['400', '500', '600', '700'] });
const inter = Inter({ variable: '--font-sans', subsets: ['latin'], weight: ['300', '400', '500', '600'] });
const jetbrainsMono = JetBrains_Mono({ variable: '--font-mono', subsets: ['latin'], weight: ['400', '500'] });

export const metadata: Metadata = {
  title: 'KitchenSink — Football Tactic Animator',
  description: 'Draw animated football plays on a 2D pitch. Drag players, draw movement paths, hit play, and share your tactics with a link.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="h-screen flex flex-col bg-dark text-light overflow-hidden">{children}</body>
    </html>
  );
}
