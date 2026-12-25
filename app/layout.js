import { Geist, Inter } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata = {
  title: 'FlowPulse — DORA & Flow Engineering Telemetry Hub',
  description: 'Local-first DORA 4-Key Metrics, Flow Efficiency, and Agile Coaching Simulator.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geist.variable} ${inter.variable}`}>
      <body className="min-h-screen antialiased font-sans selection:bg-indigo-500/15 selection:text-indigo-700">
        {children}
      </body>
    </html>
  );
}
