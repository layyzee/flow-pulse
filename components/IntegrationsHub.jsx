'use client';

import { useState } from 'react';
import { CheckCircle2, GitBranch, Plus, RefreshCw, Server, Trash2, XCircle } from 'lucide-react';
import { useTelemetry } from './TelemetryProvider';

const METRIC_UNITS = {
  avg_pickup_hours: 'h',
  active_wip: ' items',
  cfr_percent: '%',
  mttr_minutes: 'm',
};

export function IntegrationsHub() {
  const { data, refresh } = useTelemetry();
  const [repo, setRepo] = useState('vercel/next.js');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [newRule, setNewRule] = useState('');

  const syncApex = async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/ingest/apex', { method: 'POST' });
      const json = await res.json();
      setStatusMsg(json.message || 'Sync complete.');
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const fetchGithub = async (targetRepo = repo) => {
    setBusy(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/ingest/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo: targetRepo }),
      });
      const json = await res.json();
      setStatusMsg(json.message || json.error || 'GitHub fetch complete.');
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const resetSeed = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/agreements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });
      const json = await res.json();
      setStatusMsg(json.message || 'Reset complete.');
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const addAgreement = async (e) => {
    e.preventDefault();
    if (!newRule.trim()) return;
    await fetch('/api/agreements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newRule, metric_key: 'cfr_percent', target_value: 5 }),
    });
    setNewRule('');
    await refresh();
  };

  const deleteAgreement = async (id) => {
    await fetch('/api/agreements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id }),
    });
    await refresh();
  };

  const agreements = data?.agreements || [];

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 px-4 py-3 text-xs font-medium text-indigo-700 dark:text-indigo-300">
          {statusMsg}
        </div>
      )}

      {/* Data Sources 3-Card Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <Server className="w-4 h-4 text-[#4f46e5]" /> Apex Agile (:3004)
              </span>
              <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                Local Bridge
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pulls live sprints, issues, and blocked flags directly from your local Apex Agile instance.
            </p>
          </div>
          <button
            disabled={busy}
            onClick={syncApex}
            className="h-8 px-3 rounded bg-[#4f46e5] hover:bg-[#4338ca] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync Now
          </button>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <GitBranch className="w-4 h-4" /> Public GitHub Repo
              </span>
              <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                ₹0 No Key
              </span>
            </div>
            <input
              type="text"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="owner/repo"
              className="w-full h-8 px-2.5 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-[#09090b] text-xs font-mono focus:outline-none focus:border-[#4f46e5]"
            />
            <div className="flex flex-wrap gap-1.5">
              {['vercel/next.js', 'shadcn-ui/ui', 'layyzee/apex-agile'].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => setRepo(preset)}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <button
            disabled={busy}
            onClick={() => fetchGithub(repo)}
            className="h-8 px-3 rounded border border-[#e2e8f0] dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-medium whitespace-nowrap disabled:opacity-50"
          >
            Fetch Live Telemetry
          </button>
        </div>

        <div className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">BFSI / ART Seed</span>
              <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-500/10 text-indigo-700 dark:text-indigo-400">
                10 Squads • 12W
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Restore the clean 12-week BFSI Agile Release Train dataset anytime.
            </p>
          </div>
          <button
            disabled={busy}
            onClick={resetSeed}
            className="h-8 px-3 rounded border border-[#e2e8f0] dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-medium whitespace-nowrap disabled:opacity-50"
          >
            Reset Demo Dataset
          </button>
        </div>
      </section>

      {/* Team Working Agreements */}
      <section className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e2e8f0] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Team Working Agreements</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Live Swarmia-style compliance against team norms</p>
          </div>
          <form onSubmit={addAgreement} className="flex items-center gap-2">
            <input
              type="text"
              value={newRule}
              onChange={(e) => setNewRule(e.target.value)}
              placeholder="New working agreement..."
              className="h-8 px-2.5 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-[#09090b] text-xs focus:outline-none focus:border-[#4f46e5]"
            />
            <button
              type="submit"
              className="h-8 px-3 rounded bg-[#4f46e5] text-white text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>
        </div>

        <table className="w-full text-xs">
          <thead className="bg-[#f8fafc] dark:bg-white/5 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="text-left px-6 py-2.5 font-medium">Agreement Rule</th>
              <th className="text-right px-4 py-2.5 font-medium">Target</th>
              <th className="text-right px-4 py-2.5 font-medium">Current Actual</th>
              <th className="text-right px-4 py-2.5 font-medium">Status</th>
              <th className="text-right px-6 py-2.5 font-medium">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5 tabular-nums">
            {agreements.map((ag) => {
              const unit = METRIC_UNITS[ag.metric_key] || '';
              return (
                <tr key={ag.id} className="hover:bg-[#f8fafc] dark:hover:bg-white/5">
                  <td className="px-6 py-3 font-medium">{ag.title}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-500">&le; {ag.target_value}{unit}</td>
                  <td className="px-4 py-3 text-right font-semibold">{ag.actual}{unit}</td>
                  <td className="px-4 py-3 text-right">
                    {ag.met ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3 h-3" /> Met
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-400 font-medium">
                        <XCircle className="w-3 h-3" /> Breached
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button
                      onClick={() => deleteAgreement(ag.id)}
                      aria-label="Delete agreement"
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
