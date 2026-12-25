'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  GitBranch,
  Moon,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { useTelemetry } from './TelemetryProvider';

const NAV_ITEMS = [
  { href: '/', label: 'DORA Scorecard', icon: BarChart3 },
  { href: '/flow', label: 'Flow & Bottlenecks', icon: Activity },
  { href: '/simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
  { href: '/integrations', label: 'Integrations & Agreements', icon: GitBranch },
];

export function AppShell({ title, children }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isLocal, setIsLocal] = useState(true);

  useEffect(() => {
    setIsLocal(['localhost', '127.0.0.1'].includes(window.location.hostname));
  }, []);
  const {
    squadId,
    setSquadId,
    days,
    setDays,
    dark,
    setDark,
    data,
    briefModal,
    setBriefModal,
    briefText,
    openExecutiveBrief,
  } = useTelemetry();

  const copyBrief = async () => {
    await navigator.clipboard.writeText(briefText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-[#09090b] text-[#0f172a] dark:text-slate-100">
      {/* Left Sidebar */}
      <aside
        className={`${
          collapsed ? 'w-16' : 'w-60'
        } shrink-0 border-r border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] flex flex-col justify-between transition-all duration-150`}
      >
        <div>
          <div className="h-14 px-4 flex items-center justify-between border-b border-[#e2e8f0] dark:border-white/10">
            {!collapsed && (
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-[#0d9488] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
                <span className="font-display font-semibold tracking-tight text-sm">FlowPulse</span>
              </div>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              aria-label="Toggle sidebar"
              className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="p-2.5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-[#0d9488]/10 text-[#0d9488] dark:text-teal-400'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-[#e2e8f0] dark:border-white/10 space-y-2">
          <button
            onClick={() => setDark(!dark)}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
          >
            {dark ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
            {!collapsed && <span>{dark ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>
          {!collapsed && (
            <Link
              href="/integrations"
              className="flex items-center justify-between px-2.5 py-1.5 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5 text-xs"
            >
              <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <span className={`h-2 w-2 rounded-full ${isLocal ? 'bg-emerald-500' : 'bg-teal-500'}`} />
                {isLocal ? 'Apex Agile :3004' : 'Vercel Demo'}
              </span>
              <span className={`text-[11px] font-medium ${isLocal ? 'text-emerald-600 dark:text-emerald-400' : 'text-teal-600 dark:text-teal-400'}`}>
                {isLocal ? 'Ready' : 'Live'}
              </span>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="min-h-14 py-2 px-4 sm:px-6 border-b border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-base font-semibold tracking-tight truncate">{title}</h1>
            <span className="hidden sm:inline-flex shrink-0 whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
              ART-FIN-01
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Squad"
              value={squadId}
              onChange={(e) => setSquadId(e.target.value)}
              className="h-8 px-2.5 rounded border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#09090b] text-xs font-medium whitespace-nowrap focus:outline-none focus:border-[#0d9488]"
            >
              <option value="all">All {data?.meta?.totalSquads || 10} ART Squads</option>
              {(data?.squads || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="flex items-center rounded border border-[#e2e8f0] dark:border-white/10 p-0.5 bg-[#f8fafc] dark:bg-[#09090b]">
              {[30, 60, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                    days === d
                      ? 'bg-white dark:bg-[#11131b] text-[#0f172a] dark:text-white border border-[#e2e8f0] dark:border-white/10'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>

            <button
              onClick={openExecutiveBrief}
              className="h-8 px-3 rounded bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Export Executive Brief</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Executive Brief Modal */}
      {briefModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Executive Delivery Brief (Markdown)</h2>
              <button
                onClick={() => setBriefModal(false)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-4 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-[#09090b] text-xs font-mono whitespace-pre-wrap overflow-auto max-h-80">
              {briefText}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setBriefModal(false)}
                className="h-8 px-3 rounded border border-[#e2e8f0] dark:border-white/10 text-xs font-medium"
              >
                Close
              </button>
              <button
                onClick={copyBrief}
                className="h-8 px-3 rounded bg-[#0d9488] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Markdown'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
