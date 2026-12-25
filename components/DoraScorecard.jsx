'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useTelemetry } from './TelemetryProvider';

const TIER_STYLES = {
  ELITE: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  HIGH: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400',
  MEDIUM: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  LOW: 'bg-rose-500/10 text-rose-700 dark:text-rose-400',
};

function Sparkline({ values, color = '#4f46e5' }) {
  const max = Math.max(...values, 1);
  const points = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 100;
      const y = 24 - (v / max) * 20;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 100 28" className="w-20 h-7 overflow-visible shrink-0">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" points={points} />
    </svg>
  );
}

export function DoraScorecard() {
  const { data, loading, squadId, setSquadId } = useTelemetry();
  const [hoveredWeek, setHoveredWeek] = useState(null);
  const [showAllSquads, setShowAllSquads] = useState(false);
  const [selectedDeploy, setSelectedDeploy] = useState(null);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] animate-pulse" />
        ))}
      </div>
    );
  }

  if (!data) return null;
  const { dora, timeline, investmentMix, squadBreakdown, recentDeployments } = data;
  const maxWeekDeploys = Math.max(...timeline.map((t) => t.healthy + t.failed), 1);
  const visibleSquads = showAllSquads ? squadBreakdown : squadBreakdown.slice(0, 6);

  const cards = [
    {
      label: 'Deployment Frequency',
      value: `${dora.deploymentFrequency} / wk`,
      tier: dora.tiers.dfTier,
      sub: `${data.meta.healthyDeploys} healthy deploys`,
      spark: timeline.map((t) => t.healthy),
      color: '#4f46e5',
    },
    {
      label: 'Lead Time for Changes',
      value: `${dora.leadTimeDays} days`,
      tier: dora.tiers.ltTier,
      sub: 'Median commit to prod',
      spark: timeline.map((t, i) => Math.max(1, 6 - (i % 3) + (t.failed ? 1 : 0))),
      color: '#4f46e5',
    },
    {
      label: 'Change Failure Rate',
      value: `${dora.changeFailureRate}%`,
      tier: dora.tiers.cfrTier,
      sub: `${data.meta.failedDeploys} rollbacks in window`,
      spark: timeline.map((t) => t.failed),
      color: '#10b981',
    },
    {
      label: 'Mean Time to Recovery',
      value: `${dora.mttrMinutes} mins`,
      tier: dora.tiers.mttrTier,
      sub: 'Avg incident resolution',
      spark: timeline.map((t) => (t.failed ? 45 : 28)),
      color: '#10b981',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4 DORA Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-5 flex flex-col justify-between gap-3 hover:border-slate-300 dark:hover:border-white/20 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</span>
              <span className={`px-2 py-0.5 rounded text-[11px] font-semibold tracking-wider shrink-0 ${TIER_STYLES[c.tier]}`}>
                {c.tier}
              </span>
            </div>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="text-2xl font-semibold tracking-tight tabular-nums whitespace-nowrap">{c.value}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{c.sub}</p>
              </div>
              <Sparkline values={c.spark} color={c.color} />
            </div>
          </div>
        ))}
      </section>

      {/* Middle 60/40 Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Deployment & Incident 12-Week Timeline */}
        <div className="lg:col-span-7 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold">Deployment &amp; Incident Timeline</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {hoveredWeek
                  ? `${hoveredWeek.week}: ${hoveredWeek.healthy} healthy, ${hoveredWeek.failed} rolled back`
                  : 'Hover any week bar to inspect release counts'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#4f46e5]" /> Healthy
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Rolled Back
              </span>
            </div>
          </div>

          <div className="h-48 flex items-end gap-2 pt-4">
            {timeline.map((t) => {
              const hPct = Math.round((t.healthy / maxWeekDeploys) * 100);
              const fPct = Math.round((t.failed / maxWeekDeploys) * 100);
              const active = hoveredWeek?.week === t.week;
              return (
                <div
                  key={t.week}
                  onMouseEnter={() => setHoveredWeek(t)}
                  onMouseLeave={() => setHoveredWeek(null)}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                >
                  <div
                    className={`w-full max-w-[28px] flex flex-col justify-end gap-0.5 h-36 transition-opacity ${
                      hoveredWeek && !active ? 'opacity-50' : 'opacity-100'
                    }`}
                  >
                    {t.failed > 0 && (
                      <div
                        style={{ height: `${Math.max(8, fPct)}%` }}
                        className="w-full rounded-t-sm bg-rose-500"
                      />
                    )}
                    <div
                      style={{ height: `${Math.max(8, hPct)}%` }}
                      className="w-full rounded-t-sm bg-[#4f46e5] group-hover:bg-[#4338ca]"
                    />
                  </div>
                  <span className={`text-[11px] tabular-nums ${active ? 'font-semibold text-[#4f46e5]' : 'text-slate-500'}`}>
                    {t.week}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Investment Mix + Squad DORA Tier */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-5">
            <h2 className="text-sm font-semibold mb-1">Investment Mix</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Completed work allocation</p>
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-white/5">
              <div title={`Features: ${investmentMix.feature}%`} style={{ width: `${investmentMix.feature}%` }} className="bg-[#4f46e5]" />
              <div title={`Tech Debt: ${investmentMix.tech_debt}%`} style={{ width: `${investmentMix.tech_debt}%` }} className="bg-emerald-500" />
              <div title={`Bugs/Incidents: ${investmentMix.bug_incident}%`} style={{ width: `${investmentMix.bug_incident}%` }} className="bg-amber-500" />
            </div>
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#4f46e5]" /> Features {investmentMix.feature}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Tech Debt {investmentMix.tech_debt}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Bugs/Incidents {investmentMix.bug_incident}%
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] overflow-hidden flex-1">
            <div className="px-5 py-3 border-b border-[#e2e8f0] dark:border-white/10 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Squad DORA Tier <span className="text-[11px] font-normal text-slate-400">(click to filter)</span></h2>
              {squadBreakdown.length > 6 && (
                <button
                  onClick={() => setShowAllSquads(!showAllSquads)}
                  className="text-[11px] font-medium text-[#4f46e5] dark:text-indigo-400 hover:underline"
                >
                  {showAllSquads ? 'Top 6' : `All ${squadBreakdown.length}`}
                </button>
              )}
            </div>
            <table className="w-full text-xs">
              <thead className="bg-[#f8fafc] dark:bg-white/5 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Squad</th>
                  <th className="text-right px-3 py-2 font-medium">DF/wk</th>
                  <th className="text-right px-3 py-2 font-medium">Lead</th>
                  <th className="text-right px-4 py-2 font-medium">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 tabular-nums">
                {visibleSquads.map((sq) => {
                  const selected = squadId === sq.id;
                  return (
                    <tr
                      key={sq.id}
                      onClick={() => setSquadId(selected ? 'all' : sq.id)}
                      className={`cursor-pointer transition-colors ${
                        selected
                          ? 'bg-indigo-50/70 dark:bg-indigo-500/10'
                          : 'hover:bg-[#f8fafc] dark:hover:bg-white/5'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-medium">{sq.name}</td>
                      <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">{sq.dfPerWeek}</td>
                      <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">{sq.leadDays}d</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${TIER_STYLES[sq.tier]}`}>
                          {sq.tier}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Recent Deployments & Incidents Feed */}
      <section className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e2e8f0] dark:border-white/10 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent Deployments &amp; Incidents</h2>
          <span className="text-xs text-slate-500">Click any release to inspect</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#f8fafc] dark:bg-white/5 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="text-left px-6 py-2.5 font-medium">Service</th>
                <th className="text-left px-4 py-2.5 font-medium">Squad</th>
                <th className="text-left px-4 py-2.5 font-medium">Version</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
                <th className="text-right px-4 py-2.5 font-medium">Lead Time</th>
                <th className="text-right px-6 py-2.5 font-medium">Incident</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 tabular-nums">
              {recentDeployments.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => setSelectedDeploy(d)}
                  className="cursor-pointer hover:bg-[#f8fafc] dark:hover:bg-white/5"
                >
                  <td className="px-6 py-3 font-medium text-[#4f46e5] dark:text-indigo-400">{d.service}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{d.squad}</td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{d.version}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        d.status === 'healthy'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {d.status === 'healthy' ? 'Healthy' : 'Rolled Back'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">{d.leadTimeHours}h</td>
                  <td className="px-6 py-3 text-right font-mono text-slate-500">{d.incidentId || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Slide-over Deployment Detail Drawer */}
      {selectedDeploy && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/30 flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-[#11131b] border-l border-[#e2e8f0] dark:border-white/10 p-6 flex flex-col justify-between h-full">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] dark:border-white/10 pb-4">
                <div>
                  <span className="text-[11px] font-mono uppercase text-slate-500">{selectedDeploy.id}</span>
                  <h3 className="text-base font-semibold">{selectedDeploy.service} {selectedDeploy.version}</h3>
                </div>
                <button onClick={() => setSelectedDeploy(null)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-white/5">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded border border-[#e2e8f0] dark:border-white/10">
                  <div className="text-slate-500">Squad</div>
                  <div className="font-semibold mt-0.5">{selectedDeploy.squad}</div>
                </div>
                <div className="p-3 rounded border border-[#e2e8f0] dark:border-white/10">
                  <div className="text-slate-500">Lead Time</div>
                  <div className="font-semibold mt-0.5 tabular-nums">{selectedDeploy.leadTimeHours} hours</div>
                </div>
              </div>
              <div className="p-4 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5 text-xs space-y-1.5">
                <div className="font-semibold">CAB &amp; Release Assessment</div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedDeploy.incidentId
                    ? `Incident ${selectedDeploy.incidentId} was triggered post-deploy and mitigated via automated rollback.`
                    : 'Deployment passed smoke checks with zero post-release incidents.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedDeploy(null)}
              className="h-9 w-full rounded border border-[#e2e8f0] dark:border-white/10 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5"
            >
              Close Inspector
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
