function isoDaysAgo(days, extraHours = 0) {
  const ms = (days * 24 - extraHours) * 3600 * 1000;
  return new Date(Date.now() - ms).toISOString();
}

/**
 * Deterministic pseudo-random helper so seeded metrics stay consistent across resets.
 */
function seededRand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const SQUADS = [
  { id: 'sq-payments', name: 'Payments Core', art: 'ART-FIN-01', wip: 4, lead: 'A. Sharma', service: 'payments-gateway', tierBias: 1.15 },
  { id: 'sq-onboarding', name: 'Digital Onboarding', art: 'ART-FIN-01', wip: 3, lead: 'R. Nair', service: 'kyc-onboarding-api', tierBias: 0.75 },
  { id: 'sq-mobile', name: 'Mobile Banking', art: 'ART-FIN-01', wip: 4, lead: 'P. Kulkarni', service: 'ios-android-bff', tierBias: 0.65 },
  { id: 'sq-cloud', name: 'Cloud Infra & SRE', art: 'ART-FIN-01', wip: 3, lead: 'V. Iyer', service: 'k8s-mesh-control', tierBias: 0.5 },
  { id: 'sq-cards', name: 'Card Issuing', art: 'ART-FIN-01', wip: 3, lead: 'S. Menon', service: 'card-auth-engine', tierBias: 1.3 },
  { id: 'sq-fraud', name: 'Fraud & Risk', art: 'ART-FIN-01', wip: 3, lead: 'K. Verma', service: 'ml-fraud-scorer', tierBias: 0.85 },
  { id: 'sq-wealth', name: 'Wealth Portal', art: 'ART-FIN-01', wip: 3, lead: 'N. Joshi', service: 'portfolio-web-ui', tierBias: 0.9 },
  { id: 'sq-openbank', name: 'Open Banking API', art: 'ART-FIN-01', wip: 3, lead: 'D. Rao', service: 'psd2-consent-svc', tierBias: 0.7 },
  { id: 'sq-settle', name: 'Settlement Engine', art: 'ART-FIN-01', wip: 4, lead: 'M. Patel', service: 'swift-iso-worker', tierBias: 1.2 },
  { id: 'sq-notify', name: 'Comms & Alerts', art: 'ART-FIN-01', wip: 2, lead: 'T. Das', service: 'omni-notify-svc', tierBias: 0.6 },
];

export function seedDatabase(db) {
  const insertSquad = db.prepare(
    'INSERT INTO squads (id, name, art_name, wip_limit, lead_name) VALUES (?, ?, ?, ?, ?)'
  );
  for (const s of SQUADS) {
    insertSquad.run(s.id, s.name, s.art, s.wip, s.lead);
  }

  const insertWork = db.prepare(`
    INSERT INTO work_items (
      id, squad_id, external_id, source, title, category, stage,
      is_blocked, active_hours, wait_hours, stage_entered_at, created_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPR = db.prepare(`
    INSERT INTO pull_requests (
      id, squad_id, repo, pr_number, title, author, lines_changed,
      first_commit_at, opened_at, first_review_at, merged_at, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertDeploy = db.prepare(`
    INSERT INTO deployments (
      id, squad_id, service, version, pr_id, status, lead_time_hours, deployed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertIncident = db.prepare(`
    INSERT INTO incidents (
      id, squad_id, deployment_id, title, severity, detected_at, resolved_at, mttr_minutes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // 12 weeks (84 days) of historical deployments, PRs, and incidents
  let prCounter = 1040;
  let depCounter = 1;
  let incCounter = 1;
  let wiCounter = 1;

  const categories = ['feature', 'feature', 'feature', 'tech_debt', 'bug_incident'];

  for (let week = 0; week < 12; week++) {
    for (let sIdx = 0; sIdx < SQUADS.length; sIdx++) {
      const sq = SQUADS[sIdx];
      const seed = week * 31 + sIdx * 7 + 1;
      const deploysThisWeek = seededRand(seed) > 0.35 ? 2 : 1;

      for (let d = 0; d < deploysThisWeek; d++) {
        const dayOffset = Math.max(1, 83 - (week * 7 + d * 3 + Math.floor(seededRand(seed + d) * 3)));
        const codingH = Math.round((12 + seededRand(seed + 2) * 16) * sq.tierBias);
        const pickupH = Math.round((14 + seededRand(seed + 3) * 28) * sq.tierBias);
        const reviewH = Math.round((16 + seededRand(seed + 4) * 30) * sq.tierBias);
        const deployH = Math.round((8 + seededRand(seed + 5) * 14) * sq.tierBias);
        const totalHours = codingH + pickupH + reviewH + deployH;

        const prId = `pr-${prCounter}`;
        const depId = `dep-${depCounter}`;
        const version = `v${2 + Math.floor(week / 4)}.${week % 4}.${depCounter % 9}`;

        const deployedAt = isoDaysAgo(dayOffset);
        const mergedAt = isoDaysAgo(dayOffset, -deployH);
        const firstReviewAt = isoDaysAgo(dayOffset, -(deployH + reviewH));
        const openedAt = isoDaysAgo(dayOffset, -(deployH + reviewH + pickupH));
        const firstCommitAt = isoDaysAgo(dayOffset, -totalHours);

        const lines = Math.round(110 + seededRand(seed + 9) * 340);
        insertPR.run(
          prId,
          sq.id,
          `bfsi/${sq.service}`,
          prCounter,
          `feat(${sq.service}): release ${version} pipeline update`,
          sq.lead,
          lines,
          firstCommitAt,
          openedAt,
          firstReviewAt,
          mergedAt,
          'merged'
        );

        const isFailed = seededRand(seed + d * 13) > 0.94;
        const status = isFailed ? 'rolled_back' : 'healthy';
        insertDeploy.run(depId, sq.id, sq.service, version, prId, status, totalHours, deployedAt);

        if (isFailed) {
          const mttr = Math.round(25 + seededRand(seed + 17) * 45);
          insertIncident.run(
            `INC-${410 + incCounter}`,
            sq.id,
            depId,
            `${sq.service} ${version} latency spike after deploy`,
            mttr > 55 ? 'sev1' : 'sev2',
            deployedAt,
            isoDaysAgo(dayOffset, mttr / 60),
            mttr
          );
          incCounter++;
        }

        const cat = categories[(week + sIdx + d) % categories.length];
        insertWork.run(
          `wi-${wiCounter}`,
          sq.id,
          `APEX-${200 + wiCounter}`,
          'seed',
          `${sq.name}: deliver ${version} capability`,
          cat,
          'done',
          0,
          codingH + reviewH * 0.4,
          pickupH + reviewH * 0.6 + deployH,
          mergedAt,
          firstCommitAt,
          deployedAt
        );

        prCounter++;
        depCounter++;
        wiCounter++;
      }
    }
  }

  // Intentional active Aging WIP items & Risky Open PRs for the Bottleneck Radar
  const activeAging = [
    ['wi-act-1', 'sq-payments', 'APEX-412', 'ISO-20022 SEPA retry idempotency handler', 'feature', 'qa', 1, 14, 78, 9.2],
    ['wi-act-2', 'sq-cards', 'APEX-419', '3DS2 challenge fallback for issuer timeout', 'bug_incident', 'in_review', 1, 11, 64, 7.6],
    ['wi-act-3', 'sq-settle', 'APEX-425', 'End-of-day ledger reconciliation batch split', 'tech_debt', 'qa', 0, 18, 52, 6.4],
    ['wi-act-4', 'sq-wealth', 'APEX-431', 'Tax-lot capital gains PDF export', 'feature', 'in_review', 0, 9, 41, 5.1],
    ['wi-act-5', 'sq-payments', 'APEX-438', 'Webhook signature rotation zero-downtime', 'tech_debt', 'in_progress', 0, 16, 12, 3.4],
    ['wi-act-6', 'sq-onboarding', 'APEX-440', 'Aadhaar eKYC OCR confidence threshold', 'feature', 'in_progress', 0, 12, 8, 2.1],
    ['wi-act-7', 'sq-mobile', 'APEX-444', 'Biometric step-up token refresh', 'feature', 'in_review', 0, 8, 19, 1.8],
    ['wi-act-8', 'sq-fraud', 'APEX-449', 'Velocity rule cache invalidation', 'bug_incident', 'qa', 0, 10, 22, 2.9],
  ];

  for (const [id, sqId, ext, title, cat, stage, blocked, actH, waitH, daysInStage] of activeAging) {
    insertWork.run(
      id, sqId, ext, 'seed', title, cat, stage, blocked, actH, waitH,
      isoDaysAgo(daysInStage), isoDaysAgo(daysInStage + 3), null
    );
  }

  const openRiskyPRs = [
    ['pr-open-1', 'sq-payments', 'bfsi/payments-gateway', 1892, 'refactor: multi-currency clearing ledger', 'A. Sharma', 742, 4.5, 3.1],
    ['pr-open-2', 'sq-cards', 'bfsi/card-auth-engine', 1895, 'feat: tokenization vault key rotation', 'S. Menon', 618, 3.8, 2.4],
    ['pr-open-3', 'sq-settle', 'bfsi/swift-iso-worker', 1901, 'fix: handle partial settlement ack timeout', 'M. Patel', 295, 3.2, 2.2],
    ['pr-open-4', 'sq-wealth', 'bfsi/portfolio-web-ui', 1904, 'feat: quarterly dividend tax breakdown', 'N. Joshi', 534, 2.5, 1.9],
  ];

  for (const [id, sqId, repo, num, title, author, loc, commitDays, openDays] of openRiskyPRs) {
    insertPR.run(
      id, sqId, repo, num, title, author, loc,
      isoDaysAgo(commitDays), isoDaysAgo(openDays), null, null, 'open'
    );
  }

  const insertAgreement = db.prepare(`
    INSERT INTO working_agreements (id, squad_id, title, metric_key, target_value, operator)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertAgreement.run('wa-1', 'all', 'PRs picked up for review within 4 hours', 'avg_pickup_hours', 4.0, 'lte');
  insertAgreement.run('wa-2', 'all', 'Active ART WIP kept under 12 items', 'active_wip', 12, 'lte');
  insertAgreement.run('wa-3', 'all', 'Change Failure Rate below 5.0%', 'cfr_percent', 5.0, 'lte');
  insertAgreement.run('wa-4', 'all', 'Mean Time to Recovery under 60 mins', 'mttr_minutes', 60, 'lte');
}
