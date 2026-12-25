'use client';

import { useState } from 'react';
import { AlertTriangle, Clock, X } from 'lucide-react';
import { useTelemetry } from './TelemetryProvider';

export function FlowRadar() {
  const { data, loading } = useTelemetry();
  const [stageFilter, setStageFilter] = useState('all');
  const [hoveredStage, setHoveredStage] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  if (loading && !data) {
    return <div className="h-48 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] animate-pulse" />;
  }
  if (!data) return null;

  const { flow } = data;
  const { cycleStages, totalStageHours, flowEfficiency, activeWip, wipLimit, agingWip, riskyPrs } = flow;

  const stages = [
    { key: 'in_progress', label: 'Coding', hours: cycleStages.codingHours, color: 'bg-indigo-500' },
    { key: 'in_review', label: 'Pickup Wait', hours: cycleStages.pickupHours, color: 'bg-amber-500' },
    { key: 'in_review', label: 'Review Time', hours: cycleStages.reviewHours, color: 'bg-rose-500' },
    { key: 'qa', label: 'Deploy / QA', hours: cycleStages.deployHours, color: 'bg-emerald-500' },
  ];

  const waitPct = Math.round(((cycleStages.pickupHours + cycleStages.reviewHours) / totalStageHours) * 100);
  const wipDelta = activeWip - wipLimit;

  const filteredWip = agingWip.filter((w) => {
    if (stageFilter === 'all') return true;
    if (stageFilter === 'blocked') return w.isBlocked;
    return w.stage === stageFilter;
  });

  return (
    <div className="space-y-6">
      {/* Top Row: 4-Stage Cycle Time + Flow Efficiency & WIP */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">4-Stage Cycle Time Breakdown</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {hoveredStage
                  ? `${hoveredStage.label}: ${hoveredStage.hours}h (${Math.round((hoveredStage.hours / totalStageHours) * 100)}% of cycle)`
                  : `Total Cycle Time: ${(totalStageHours / 24).toFixed(1)} days (${totalStageHours}h)`}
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
                  onMouseEnter={() => setHoveredStage(st)}
                  onMouseLeave={() => setHoveredStage(null)}
                  onClick={() => setStageFilter(st.key)}
                  style={{ width: `${pct}%` }}
                  title={`${st.label}: ${st.hours}h (${pct}%)`}
                  className={`${st.color} h-full cursor-pointer hover:opacity-90 transition-opacity`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {stages.map((st) => {
              const pct = Math.round((st.hours / totalStageHours) * 100);
              return (
                <button
                  type="button"
                  key={st.label}
                  onClick={() => setStageFilter(stageFilter === st.key ? 'all' : st.key)}
                  className="text-left p-3 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`w-2 h-2 rounded-full ${st.color}`} />
                    {st.label}
                  </div>
                  <div className="text-base font-semibold mt-1 tabular-nums">
                    {st.hours}h <span className="text-xs font-normal text-slate-500">({pct}%)</span>
                  </div>
                </button>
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
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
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
        <div className="px-6 py-4 border-b border-[#e2e8f0] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Aging WIP Alerts (85th Percentile Outliers)</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              ['all', 'All'],
              ['blocked', 'Blocked Only'],
              ['qa', 'QA'],
              ['in_review', 'In Review'],
              ['in_progress', 'In Progress'],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setStageFilter(key)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  stageFilter === key
                    ? 'bg-[#4f46e5] text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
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
              {filteredWip.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => setSelectedItem({ kind: 'ticket', ...item })}
                  className="cursor-pointer hover:bg-[#f8fafc] dark:hover:bg-white/5"
                >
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
                      <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-400 font-medium">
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
          <span className="text-xs text-slate-500">Click any PR for coaching action</span>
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
                <tr
                  key={pr.prNumber}
                  onClick={() => setSelectedItem({ kind: 'pr', ...pr })}
                  className="cursor-pointer hover:bg-[#f8fafc] dark:hover:bg-white/5"
                >
                  <td className="px-6 py-3 font-mono font-medium text-[#4f46e5] dark:text-indigo-400">#{pr.prNumber}</td>
                  <td className="px-4 py-3 font-medium">{pr.title}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{pr.repo}</td>
                  <td className="px-4 py-3 text-right">{pr.linesChanged} LOC</td>
                  <td className="px-4 py-3 text-right font-semibold">{pr.waitHours}h</td>
                  <td className="px-6 py-3 text-right">
                    <span className="whitespace-nowrap px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium">
                      {pr.risk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Coaching Action Drawer */}
      {selectedItem && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/30 flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-[#11131b] border-l border-[#e2e8f0] dark:border-white/10 p-6 flex flex-col justify-between h-full">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] dark:border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-mono uppercase text-slate-500">
                    {selectedItem.kind === 'pr' ? `PR #${selectedItem.prNumber}` : selectedItem.id}
                  </span>
                  <h3 className="text-base font-semibold">{selectedItem.title}</h3>
                </div>
                <button onClick={() => setSelectedItem(null)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-white/5">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5 text-xs space-y-2">
                <div className="font-semibold">Recommended Scrum Master Action</div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedItem.kind === 'pr'
                    ? `This PR (${selectedItem.linesChanged} LOC) has waited ${selectedItem.waitHours}h. Pair two reviewers in today's standup or split into smaller vertical slices.`
                    : `Item has been in ${selectedItem.stage.replace('_', ' ')} for ${selectedItem.daysInStage} days. Swarm on this ticket before pulling new work from the backlog.`}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedItem(null)}
              className="h-9 w-full rounded border border-[#e2e8f0] dark:border-white/10 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
            >
              Close Drawer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
