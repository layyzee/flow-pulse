'use client';

import { AlertTriangle, Clock } from 'lucide-react';
import { useTelemetry } from './TelemetryProvider';

export function FlowRadar() {
  const { data, loading } = useTelemetry();

  if (loading && !data) {
    return <div className="h-48 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] animate-pulse" />;
  }
  if (!data) return null;

  const { flow } = data;
  const { cycleStages, totalStageHours, flowEfficiency, activeWip, wipLimit, agingWip, riskyPrs } = flow;

  const stages = [
    { label: 'Coding', hours: cycleStages.codingHours, color: 'bg-indigo-500' },
    { label: 'Pickup Wait', hours: cycleStages.pickupHours, color: 'bg-amber-500' },
    { label: 'Review Time', hours: cycleStages.reviewHours, color: 'bg-rose-500' },
    { label: 'Deploy', hours: cycleStages.deployHours, color: 'bg-emerald-500' },
  ];

  const waitPct = Math.round(((cycleStages.pickupHours + cycleStages.reviewHours) / totalStageHours) * 100);
  const wipDelta = activeWip - wipLimit;

  return (
    <div className="space-y-6">
      {/* Top Row: 4-Stage Cycle Time + Flow Efficiency & WIP */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">4-Stage Cycle Time Breakdown</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total Cycle Time: <span className="font-semibold text-[#0f172a] dark:text-white tabular-nums">{(totalStageHours / 24).toFixed(1)} days</span> ({totalStageHours}h)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded text-xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400">
              Review &amp; Pickup Wait is {waitPct}% of cycle time
            </span>
          </div>

          <div className="h-5 w-full rounded overflow-hidden flex bg-slate-100 dark:bg-white/5">
            {stages.map((st) => {
              const pct = Math.max(4, Math.round((st.hours / totalStageHours) * 100));
              return (
                <div
                  key={st.label}
                  style={{ width: `${pct}%` }}
                  title={`${st.label}: ${st.hours}h (${pct}%)`}
                  className={`${st.color} h-full`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {stages.map((st) => {
              const pct = Math.round((st.hours / totalStageHours) * 100);
              return (
                <div key={st.label} className="p-3 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`w-2 h-2 rounded-full ${st.color}`} />
                    {st.label}
                  </div>
                  <div className="text-base font-semibold mt-1 tabular-nums">
                    {st.hours}h <span className="text-xs font-normal text-slate-500">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold">Flow Efficiency &amp; WIP Load</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Active work vs. queue waiting time</p>
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-3xl font-semibold tabular-nums">{flowEfficiency}%</div>
              <div className="text-xs text-slate-500 mt-0.5">Flow Efficiency</div>
            </div>
            <div className="text-right">
              <div className="text-xl font-semibold tabular-nums">
                {activeWip} <span className="text-sm font-normal text-slate-500">/ {wipLimit} limit</span>
              </div>
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                  wipDelta > 0
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {wipDelta > 0 ? `+${wipDelta} over WIP limit` : 'Within WIP limit'}
              </span>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
            <div style={{ width: `${flowEfficiency}%` }} className="h-full bg-[#4f46e5]" />
          </div>
        </div>
      </section>

      {/* Aging WIP Alerts */}
      <section className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e2e8f0] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Aging WIP Alerts (85th Percentile Outliers)</h2>
          </div>
          <span className="text-xs text-slate-500">{agingWip.length} active items</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#f8fafc] dark:bg-white/5 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="text-left px-6 py-2.5 font-medium">Ticket ID</th>
                <th className="text-left px-4 py-2.5 font-medium">Title</th>
                <th className="text-left px-4 py-2.5 font-medium">Squad</th>
                <th className="text-left px-4 py-2.5 font-medium">Stage</th>
                <th className="text-right px-4 py-2.5 font-medium">Days in Stage</th>
                <th className="text-right px-6 py-2.5 font-medium">Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 tabular-nums">
              {agingWip.map((item) => (
                <tr key={item.id} className="hover:bg-[#f8fafc] dark:hover:bg-white/5">
                  <td className="px-6 py-3 font-mono font-medium text-[#4f46e5] dark:text-indigo-400">{item.id}</td>
                  <td className="px-4 py-3 font-medium">{item.title}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.squad}</td>
                  <td className="px-4 py-3">
                    <span className="whitespace-nowrap px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 uppercase text-[10px] font-semibold">
                      {item.stage.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{item.daysInStage}d</td>
                  <td className="px-6 py-3 text-right">
                    {item.isBlocked ? (
                      <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 font-medium">
                        Blocked
                      </span>
                    ) : (
                      <span className="text-slate-400">Aging</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Risky & Slow PRs */}
      <section className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e2e8f0] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <h2 className="text-sm font-semibold">Risky &amp; Slow Pull Requests</h2>
          </div>
          <span className="text-xs text-slate-500">{riskyPrs.length} open PRs</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#f8fafc] dark:bg-white/5 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="text-left px-6 py-2.5 font-medium">PR #</th>
                <th className="text-left px-4 py-2.5 font-medium">Title</th>
                <th className="text-left px-4 py-2.5 font-medium">Repo</th>
                <th className="text-right px-4 py-2.5 font-medium">Lines</th>
                <th className="text-right px-4 py-2.5 font-medium">Wait Time</th>
                <th className="text-right px-6 py-2.5 font-medium">Risk Badge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 tabular-nums">
              {riskyPrs.map((pr) => (
                <tr key={pr.prNumber} className="hover:bg-[#f8fafc] dark:hover:bg-white/5">
                  <td className="px-6 py-3 font-mono font-medium">#{pr.prNumber}</td>
                  <td className="px-4 py-3 font-medium">{pr.title}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{pr.repo}</td>
                  <td className="px-4 py-3 text-right">{pr.linesChanged} LOC</td>
                  <td className="px-4 py-3 text-right font-semibold">{pr.waitHours}h</td>
                  <td className="px-6 py-3 text-right">
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium">
                      {pr.risk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
