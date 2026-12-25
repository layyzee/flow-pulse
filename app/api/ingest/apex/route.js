import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

async function fetchApexBase() {
  const candidates = process.env.VERCEL
    ? ['https://apex-agile.vercel.app']
    : ['http://127.0.0.1:3004', 'https://apex-agile.vercel.app'];

  for (const base of candidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`${base}/api/issues`, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const issuesPayload = await res.json();
        const verRes = await fetch(`${base}/api/fix-versions`).catch(() => null);
        const verPayload = verRes && verRes.ok ? await verRes.json() : { versions: [] };
        return { base, issuesPayload, verPayload };
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}

function mapApexStage(statusName = '', statusCategory = '') {
  const name = statusName.toLowerCase();
  const cat = statusCategory.toLowerCase();
  if (cat === 'done' || name.includes('done') || name.includes('closed')) return 'done';
  if (name.includes('qa') || name.includes('test')) return 'qa';
  if (name.includes('review')) return 'in_review';
  if (cat === 'in_progress' || name.includes('progress')) return 'in_progress';
  return 'todo';
}

export async function POST() {
  try {
    const fetched = await fetchApexBase();
    if (!fetched) {
      return NextResponse.json({
        synced: false,
        message: 'Could not reach Apex Agile locally (:3004) or on Vercel.',
      });
    }

    const { base, issuesPayload, verPayload } = fetched;
    const issues = Array.isArray(issuesPayload) ? issuesPayload : issuesPayload.issues || [];
    const versions = Array.isArray(verPayload) ? verPayload : verPayload.versions || [];

    const db = getDb();
    const upsertWork = db.prepare(`
      INSERT OR REPLACE INTO work_items (
        id, squad_id, external_id, source, title, category, stage,
        is_blocked, active_hours, wait_hours, stage_entered_at, created_at, completed_at
      ) VALUES (?, ?, ?, 'apex_agile', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const squadRotation = ['sq-payments', 'sq-onboarding', 'sq-mobile', 'sq-openbank', 'sq-settle'];
    const now = new Date().toISOString();
    let count = 0;

    for (let i = 0; i < Math.min(issues.length, 40); i++) {
      const iss = issues[i];
      const stage = mapApexStage(iss.status_name || iss.status, iss.status_category);
      const type = String(iss.type || '').toLowerCase();
      const cat = type === 'bug' ? 'bug_incident' : type === 'task' ? 'tech_debt' : 'feature';
      const sqId = squadRotation[i % squadRotation.length];

      upsertWork.run(
        `apex-${iss.id}`,
        sqId,
        iss.key || `BFSI-${iss.id}`,
        iss.title || 'Synced Apex Issue',
        cat,
        stage,
        iss.is_blocked ? 1 : 0,
        (iss.story_points || 3) * 3,
        stage === 'qa' || stage === 'in_review' ? 28 : 6,
        iss.updated_at || now,
        iss.created_at || now,
        stage === 'done' ? (iss.updated_at || now) : null
      );
      count++;
    }

    const upsertDeploy = db.prepare(`
      INSERT OR REPLACE INTO deployments (
        id, squad_id, service, version, pr_id, status, lead_time_hours, deployed_at
      ) VALUES (?, ?, ?, ?, NULL, 'healthy', ?, ?)
    `);

    let depCount = 0;
    for (const v of versions) {
      if (v.status === 'released' || v.release_date) {
        upsertDeploy.run(
          `apex-rel-${v.id}`,
          'sq-payments',
          'apex-bfsi-gateway',
          v.name || 'v2.4.0',
          48,
          v.release_date ? new Date(v.release_date).toISOString() : now
        );
        depCount++;
      }
    }

    const sourceLabel = base.includes('127.0.0.1') ? 'Local :3004' : 'apex-agile.vercel.app';
    return NextResponse.json({
      synced: true,
      source: sourceLabel,
      issuesCount: count,
      versionsCount: depCount,
      message: `Synced ${count} issues and ${depCount} releases from Apex Agile (${sourceLabel}).`,
    });
  } catch (err) {
    return NextResponse.json({
      synced: false,
      message: `Apex Agile sync failed: ${err.message}`,
    });
  }
}
