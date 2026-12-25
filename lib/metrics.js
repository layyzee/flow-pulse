function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function classifyDora(dfPerWeek, leadDays, cfrPct, mttrMins) {
  const dfTier = dfPerWeek >= 7 ? 'ELITE' : dfPerWeek >= 1 ? 'HIGH' : dfPerWeek >= 0.25 ? 'MEDIUM' : 'LOW';
  const ltTier = leadDays < 1 ? 'ELITE' : leadDays <= 7 ? 'HIGH' : leadDays <= 30 ? 'MEDIUM' : 'LOW';
  const cfrTier = cfrPct <= 5 ? 'ELITE' : cfrPct <= 10 ? 'HIGH' : cfrPct <= 15 ? 'MEDIUM' : 'LOW';
  const mttrTier = mttrMins < 60 ? 'ELITE' : mttrMins <= 1440 ? 'HIGH' : mttrMins <= 10080 ? 'MEDIUM' : 'LOW';
  return { dfTier, ltTier, cfrTier, mttrTier };
}

export function computeTelemetry(db, { squadId = 'all', days = 30 } = {}) {
  const cutoffIso = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
  const squadFilter = squadId && squadId !== 'all' ? ' AND squad_id = ?' : '';
  const params = squadId && squadId !== 'all' ? [cutoffIso, squadId] : [cutoffIso];

  const squads = db.prepare('SELECT * FROM squads ORDER BY name').all();

  const deployments = db
    .prepare(`SELECT d.*, s.name as squad_name FROM deployments d JOIN squads s ON s.id = d.squad_id WHERE d.deployed_at >= ?${squadFilter.replace('squad_id', 'd.squad_id')} ORDER BY d.deployed_at DESC`)
    .all(...params);

  const incidents = db
    .prepare(`SELECT * FROM incidents WHERE detected_at >= ?${squadFilter} ORDER BY detected_at DESC`)
    .all(...params);

  const mergedPRs = db
    .prepare(`SELECT * FROM pull_requests WHERE status = 'merged' AND merged_at >= ?${squadFilter}`)
    .all(...params);

  const openPRs = db
    .prepare(`SELECT p.*, s.name as squad_name FROM pull_requests p JOIN squads s ON s.id = p.squad_id WHERE p.status = 'open'${squadId !== 'all' ? ' AND p.squad_id = ?' : ''} ORDER BY p.opened_at ASC`)
    .all(...(squadId !== 'all' ? [squadId] : []));

  const workItems = db
    .prepare(`SELECT w.*, s.name as squad_name FROM work_items w JOIN squads s ON s.id = w.squad_id WHERE 1=1${squadId !== 'all' ? ' AND w.squad_id = ?' : ''}`)
    .all(...(squadId !== 'all' ? [squadId] : []));

  // DORA 4 Keys
  const weeks = Math.max(1, days / 7);
  const healthyDeploys = deployments.filter((d) => d.status === 'healthy').length;
  const failedDeploys = deployments.filter((d) => d.status !== 'healthy').length;
  const dfPerWeek = Number((deployments.length / weeks).toFixed(1));
  const leadHours = median(deployments.map((d) => d.lead_time_hours));
  const leadDays = Number((leadHours / 24).toFixed(1));
  const cfrPct = deployments.length ? Number(((failedDeploys / deployments.length) * 100).toFixed(1)) : 0;
  const mttrMins = incidents.length
    ? Math.round(incidents.reduce((acc, i) => acc + i.mttr_minutes, 0) / incidents.length)
    : 35;

  const tiers = classifyDora(dfPerWeek, leadDays, cfrPct, mttrMins);

  // 12-week Deployment & Incident Timeline (always last 84 days for chart continuity)
  const timeline = [];
  const allDeploys84 = db
    .prepare(`SELECT status, deployed_at FROM deployments WHERE deployed_at >= ?${squadFilter}`)
    .all(new Date(Date.now() - 84 * 24 * 3600 * 1000).toISOString(), ...(squadId !== 'all' ? [squadId] : []));

  for (let w = 11; w >= 0; w--) {
    const startMs = Date.now() - (w + 1) * 7 * 24 * 3600 * 1000;
    const endMs = Date.now() - w * 7 * 24 * 3600 * 1000;
    const inWeek = allDeploys84.filter((d) => {
      const t = new Date(d.deployed_at).getTime();
      return t >= startMs && t < endMs;
    });
    timeline.push({
      week: `W${12 - w}`,
      healthy: inWeek.filter((d) => d.status === 'healthy').length,
      failed: inWeek.filter((d) => d.status !== 'healthy').length,
    });
  }

  // Investment Mix
  const doneInWindow = workItems.filter((w) => w.stage === 'done' && w.completed_at && w.completed_at >= cutoffIso);
  const mixTotal = doneInWindow.length || 1;
  const investmentMix = {
    feature: Math.round((doneInWindow.filter((w) => w.category === 'feature').length / mixTotal) * 100),
    tech_debt: Math.round((doneInWindow.filter((w) => w.category === 'tech_debt').length / mixTotal) * 100),
    bug_incident: Math.round((doneInWindow.filter((w) => w.category === 'bug_incident').length / mixTotal) * 100),
  };

  // 4-Stage Cycle Time Breakdown
  let codingSum = 0;
  let pickupSum = 0;
  let reviewSum = 0;
  let deploySum = 0;
  for (const pr of mergedPRs) {
    const c = (new Date(pr.opened_at) - new Date(pr.first_commit_at)) / 3600000;
    const p = (new Date(pr.first_review_at || pr.merged_at) - new Date(pr.opened_at)) / 3600000;
    const r = (new Date(pr.merged_at) - new Date(pr.first_review_at || pr.opened_at)) / 3600000;
    codingSum += Math.max(2, c);
    pickupSum += Math.max(1, p);
    reviewSum += Math.max(1, r);
    deploySum += 10;
  }
  const prCount = mergedPRs.length || 1;
  const cycleStages = {
    codingHours: Math.round(codingSum / prCount),
    pickupHours: Math.round(pickupSum / prCount),
    reviewHours: Math.round(reviewSum / prCount),
    deployHours: Math.round(deploySum / prCount),
  };
  const totalStageHours =
    cycleStages.codingHours + cycleStages.pickupHours + cycleStages.reviewHours + cycleStages.deployHours || 1;

  // Flow Efficiency & Active WIP
  const activeItems = workItems.filter((w) => w.stage !== 'done');
  const wipLimit = squadId !== 'all'
    ? (squads.find((s) => s.id === squadId)?.wip_limit || 4)
    : Math.min(12, squads.reduce((a, s) => a + s.wip_limit, 0));

  const totalActiveH = workItems.reduce((a, w) => a + w.active_hours, 0);
  const totalWaitH = workItems.reduce((a, w) => a + w.wait_hours, 0);
  const flowEfficiency = totalActiveH + totalWaitH > 0
    ? Math.round((totalActiveH / (totalActiveH + totalWaitH)) * 100)
    : 34;

  // Aging WIP Alerts
  const agingWip = activeItems
    .map((w) => {
      const daysInStage = Number(((Date.now() - new Date(w.stage_entered_at).getTime()) / 86400000).toFixed(1));
      return {
        id: w.external_id || w.id,
        title: w.title,
        squad: w.squad_name,
        stage: w.stage,
        daysInStage,
        isBlocked: Boolean(w.is_blocked),
      };
    })
    .sort((a, b) => b.daysInStage - a.daysInStage)
    .slice(0, 8);

  // Risky & Slow PRs
  const riskyPrs = openPRs.map((pr) => {
    const waitHours = Math.round((Date.now() - new Date(pr.opened_at).getTime()) / 3600000);
    const risk = pr.lines_changed > 500 ? 'Large PR > 500 LOC' : waitHours > 48 ? 'Stale > 48h' : 'Needs Review';
    return {
      prNumber: pr.pr_number,
      title: pr.title,
      repo: pr.repo,
      squad: pr.squad_name,
      linesChanged: pr.lines_changed,
      waitHours,
      risk,
    };
  });

  // Squad DORA Tier table (always evaluates all squads in the time window)
  const allWindowDeploys = db
    .prepare('SELECT squad_id, status, lead_time_hours FROM deployments WHERE deployed_at >= ?')
    .all(cutoffIso);

  const squadBreakdown = squads.map((sq) => {
    const sqDeps = allWindowDeploys.filter((d) => d.squad_id === sq.id);
    const sqDf = Number((sqDeps.length / weeks).toFixed(1));
    const sqLt = Number((median(sqDeps.map((d) => d.lead_time_hours)) / 24).toFixed(1));
    const sqFailed = sqDeps.filter((d) => d.status !== 'healthy').length;
    const sqCfr = sqDeps.length ? Number(((sqFailed / sqDeps.length) * 100).toFixed(1)) : 0;
    const sqTiers = classifyDora(sqDf, sqLt, sqCfr, mttrMins);
    return {
      id: sq.id,
      name: sq.name,
      dfPerWeek: sqDf,
      leadDays: sqLt,
      cfrPct: sqCfr,
      tier: sqDeps.length ? sqTiers.ltTier : 'LOW',
    };
  });

  // Working Agreements evaluation
  const agreementsRaw = db.prepare('SELECT * FROM working_agreements').all();
  const metricValues = {
    avg_pickup_hours: cycleStages.pickupHours,
    active_wip: activeItems.length,
    cfr_percent: cfrPct,
    mttr_minutes: mttrMins,
  };
  const agreements = agreementsRaw.map((ag) => {
    const actual = metricValues[ag.metric_key] ?? 0;
    const met = ag.operator === 'lte' ? actual <= ag.target_value : actual >= ag.target_value;
    return {
      ...ag,
      actual,
      met,
    };
  });

  // Recent Deployments + Linked Incidents
  const incidentByDeploy = new Map(incidents.map((i) => [i.deployment_id, i.id]));
  const recentDeployments = deployments.slice(0, 10).map((d) => ({
    id: d.id,
    service: d.service,
    squad: d.squad_name,
    version: d.version,
    status: d.status,
    leadTimeHours: Math.round(d.lead_time_hours),
    incidentId: incidentByDeploy.get(d.id) || null,
    deployedAt: d.deployed_at,
  }));

  return {
    meta: { squadId, days, totalSquads: squads.length, healthyDeploys, failedDeploys },
    squads,
    dora: {
      deploymentFrequency: dfPerWeek,
      leadTimeDays: leadDays,
      changeFailureRate: cfrPct,
      mttrMinutes: mttrMins,
      tiers,
    },
    timeline,
    investmentMix,
    squadBreakdown,
    recentDeployments,
    flow: {
      cycleStages,
      totalStageHours,
      flowEfficiency,
      activeWip: activeItems.length,
      wipLimit,
      agingWip,
      riskyPrs,
    },
    agreements,
  };
}

export function buildExecutiveBrief(telemetry) {
  const { dora, flow, investmentMix, meta } = telemetry;
  return [
    `# FlowPulse Executive Delivery Brief (${meta.days}D Window)`,
    ``,
    `**Scope:** ${meta.squadId === 'all' ? `All ${meta.totalSquads} ART Squads` : meta.squadId}`,
    ``,
    `## 1. DORA 4 Key Metrics`,
    `- **Deployment Frequency:** ${dora.deploymentFrequency}/wk (${dora.tiers.dfTier})`,
    `- **Lead Time for Changes:** ${dora.leadTimeDays} days (${dora.tiers.ltTier})`,
    `- **Change Failure Rate:** ${dora.changeFailureRate}% (${dora.tiers.cfrTier})`,
    `- **MTTR:** ${dora.mttrMinutes} mins (${dora.tiers.mttrTier})`,
    ``,
    `## 2. Flow & Bottleneck Summary`,
    `- **Flow Efficiency:** ${flow.flowEfficiency}% active work vs. ${100 - flow.flowEfficiency}% queue wait`,
    `- **Active WIP:** ${flow.activeWip} / ${flow.wipLimit} limit`,
    `- **Cycle Time Split:** Coding ${flow.cycleStages.codingHours}h | Pickup ${flow.cycleStages.pickupHours}h | Review ${flow.cycleStages.reviewHours}h | Deploy ${flow.cycleStages.deployHours}h`,
    `- **Investment Mix:** ${investmentMix.feature}% Features | ${investmentMix.tech_debt}% Tech Debt | ${investmentMix.bug_incident}% Bugs/Incidents`,
    ``,
    `## 3. Immediate Scrum Master Coaching Actions`,
    `- Enforce 4h PR Pickup SLA to cut ${flow.cycleStages.pickupHours}h review queue wait.`,
    `- Swarm on ${flow.agingWip.filter((w) => w.isBlocked).length} blocked aging WIP items in QA/Review.`,
  ].join('\n');
}
