'use client';

import { useState } from 'react';
import { Check, RotateCcw, Sparkles } from 'lucide-react';
import { useTelemetry } from './TelemetryProvider';

export function CoachingSimulator() {
  const { data } = useTelemetry();
  const base = data?.flow?.cycleStages || { codingHours: 18, pickupHours: 24, reviewHours: 31, deployHours: 18 };
  const baseLeadDays = data?.dora?.leadTimeDays || 3.8;
  const baseEff = data?.flow?.flowEfficiency || 34;

  const [targetPickupH, setTargetPickupH] = useState(6);
  const [wipCap, setWipCap] = useState(8);
  const [prSizeReduction, setPrSizeReduction] = useState(40);
  const [activePreset, setActivePreset] = useState(null);

  const simPickup = Math.min(base.pickupHours, targetPickupH);
  const simReview = Math.max(4, Math.round(base.reviewHours * (1 - prSizeReduction / 150)));
  const wipFactor = Math.max(0.6, Math.min(1, wipCap / Math.max(1, data?.flow?.activeWip || 12)));
  const simCoding = Math.max(6, Math.round(base.codingHours * (1 - prSizeReduction / 250)));

  const baseTotal = base.codingHours + base.pickupHours + base.reviewHours + base.deployHours;
  const simTotal = Math.round((simCoding + simPickup + simReview + base.deployHours) * (0.75 + 0.25 * wipFactor));

  const simLeadDays = Number(Math.max(0.6, baseLeadDays * (simTotal / Math.max(1, baseTotal))).toFixed(1));
  const leadDeltaPct = Math.round(((simLeadDays - baseLeadDays) / Math.max(0.1, baseLeadDays)) * 100);
  const simEff = Math.min(82, Math.round(baseEff + (baseTotal - simTotal) * 0.45));
  const simPredictability = Math.min(96, Math.max(55, Math.round(72 + (14 - Math.min(16, wipCap)) * 2.5)));

  const predBadge =
    simPredictability >= 85
      ? { label: 'High Confidence', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' }
      : simPredictability >= 72
      ? { label: 'Moderate', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' }
      : { label: 'At Risk', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-400' };

  const reset = () => {
    setTargetPickupH(base.pickupHours);
    setWipCap(data?.flow?.activeWip || 12);
    setPrSizeReduction(0);
    setActivePreset(null);
  };

  const applyPreset = (id, pickup, wip, locPct) => {
    setTargetPickupH(pickup);
    setWipCap(wip);
    setPrSizeReduction(locPct);
    setActivePreset(id);
  };

  const presets = [
    {
      id: 'sla',
      title: 'Enforce 4h PR Review SLA',
      desc: 'Pair daily standup walk-the-board with a reminder for PRs waiting > 4 hours.',
      impact: 'Cuts Pickup Wait ~65%',
      apply: () => applyPreset('sla', 4, wipCap, prSizeReduction),
    },
    {
      id: 'wip',
      title: 'Cap Squad WIP at 6 Items',
      desc: 'Stop starting new stories when QA or Review queues hit cap; swarm on blocked tickets first.',
      impact: '+20% Flow Efficiency',
      apply: () => applyPreset('wip', targetPickupH, 6, prSizeReduction),
    },
    {
      id: 'split',
      title: 'Split Stories > 5 Story Points',
      desc: 'Smaller vertical slices keep PRs under 250 LOC, making code reviews 2x faster and safer.',
      impact: 'Lower Change Failure Rate',
      apply: () => applyPreset('split', targetPickupH, wipCap, 50),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] px-5 py-3.5 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
        <Sparkles className="w-4 h-4 text-[#4f46e5] shrink-0" />
        <span>Simulate process changes (PR Review SLA, WIP Caps, Story Splitting) before proposing them in your Sprint Retrospective.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Coaching Levers */}
        <div className="lg:col-span-5 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Coaching Levers</h2>
            <button
              onClick={reset}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Baseline
            </button>
          </div>

          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="font-medium">Target PR Pickup SLA</span>
                <span className="font-mono text-[#4f46e5] dark:text-indigo-400">
                  {base.pickupHours}h &rarr; {targetPickupH}h
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={36}
                value={targetPickupH}
                onChange={(e) => { setTargetPickupH(Number(e.target.value)); setActivePreset(null); }}
                className="w-full accent-[#4f46e5]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="font-medium">Squad WIP Limit Cap</span>
                <span className="font-mono text-[#4f46e5] dark:text-indigo-400">
                  {data?.flow?.activeWip || 12} &rarr; {wipCap} items
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={16}
                value={wipCap}
                onChange={(e) => { setWipCap(Number(e.target.value)); setActivePreset(null); }}
                className="w-full accent-[#4f46e5]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="font-medium">Batch / PR Size Reduction</span>
                <span className="font-mono text-[#4f46e5] dark:text-indigo-400">-{prSizeReduction}% LOC</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={prSizeReduction}
                onChange={(e) => { setPrSizeReduction(Number(e.target.value)); setActivePreset(null); }}
                className="w-full accent-[#4f46e5]"
              />
            </div>
          </div>
        </div>

        {/* Projected Delivery Impact */}
        <div className="lg:col-span-7 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] p-6 space-y-6">
          <h2 className="text-sm font-semibold">Projected Delivery Impact</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5">
              <div className="text-xs text-slate-500">Projected Lead Time</div>
              <div className="text-2xl font-semibold mt-1 tabular-nums">{simLeadDays}d</div>
              <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                {leadDeltaPct}% vs {baseLeadDays}d
              </span>
            </div>

            <div className="p-4 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5">
              <div className="text-xs text-slate-500">Flow Efficiency</div>
              <div className="text-2xl font-semibold mt-1 tabular-nums">{simEff}%</div>
              <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-indigo-500/10 text-indigo-700 dark:text-indigo-400">
                +{simEff - baseEff} pts gain
              </span>
            </div>

            <div className="p-4 rounded border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/5">
              <div className="text-xs text-slate-500">Sprint Predictability</div>
              <div className="text-2xl font-semibold mt-1 tabular-nums">{simPredictability}%</div>
              <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[11px] font-medium ${predBadge.cls}`}>
                {predBadge.label}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-medium text-slate-500">Cycle Time Comparison (Hours)</div>
            <div className="space-y-2 text-xs tabular-nums">
              <div>
                <div className="flex justify-between mb-1">
                  <span>Current Baseline</span>
                  <span>{baseTotal}h</span>
                </div>
                <div className="h-3 rounded bg-slate-200 dark:bg-white/10 w-full overflow-hidden">
                  <div className="h-full bg-slate-500 w-full" />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-[#4f46e5] dark:text-indigo-400">Simulated Target</span>
                  <span className="font-semibold">{simTotal}h</span>
                </div>
                <div className="h-3 rounded bg-slate-200 dark:bg-white/10 w-full overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.round((simTotal / Math.max(1, baseTotal)) * 100))}%` }}
                    className="h-full bg-[#4f46e5] transition-all duration-150"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clickable Recommended Coaching Playbook */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {presets.map((card) => {
          const isApplied = activePreset === card.id;
          return (
            <button
              type="button"
              key={card.id}
              onClick={card.apply}
              className={`text-left rounded-lg border p-5 space-y-2 transition-colors ${
                isApplied
                  ? 'border-[#4f46e5] bg-indigo-50/40 dark:bg-indigo-500/10'
                  : 'border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-[#11131b] hover:border-slate-300 dark:hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  {card.impact}
                </span>
                {isApplied && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4f46e5] dark:text-indigo-400">
                    <Check className="w-3 h-3" /> Applied
                  </span>
                )}
              </div>
              <h3 className="text-sm font-semibold">{card.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
            </button>
          );
        })}
      </section>
    </div>
  );
}
