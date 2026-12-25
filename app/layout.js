import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  title: 'FlowPulse — DORA & Flow Engineering Telemetry Hub',
  description: 'Local-first DORA 4-Key Metrics, Flow Efficiency, and Agile Coaching Simulator.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${inter.variable} ${mono.variable}`}>
      <body className="min-h-screen antialiased font-sans selection:bg-teal-500/15 selection:text-teal-800">
        {children}
      </body>
    </html>
  );
}
