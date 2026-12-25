import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);

    const [issuesRes, versionsRes] = await Promise.all([
      fetch('http://127.0.0.1:3004/api/issues', { signal: controller.signal }),
      fetch('http://127.0.0.1:3004/api/fix-versions', { signal: controller.signal }),
    ]);
    clearTimeout(timer);

    if (!issuesRes.ok) {
      return NextResponse.json({
        synced: false,
        message: 'Apex Agile responded with an error on port 3004.',
      });
    }

    const issuesData = await issuesRes.json();
    const versionsData = versionsRes.ok ? await versionsRes.json() : [];
    const issues = Array.isArray(issuesData) ? issuesData : issuesData.issues || [];
    const versions = Array.isArray(versionsData) ? versionsData : versionsData.versions || [];

    const db = getDb();
    const upsertWork = db.prepare(`
      INSERT OR REPLACE INTO work_items (
        id, squad_id, external_id, source, title, category, stage,
        is_blocked, active_hours, wait_hours, stage_entered_at, created_at, completed_at
      ) VALUES (?, ?, ?, 'apex_agile', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date().toISOString();
    let count = 0;
    for (const iss of issues.slice(0, 40)) {
      const stageMap = {
        Done: 'done',
        QA: 'qa',
        Review: 'in_review',
        'In Progress': 'in_progress',
      };
      const stage = stageMap[iss.status] || 'todo';
      const cat = iss.type === 'bug' ? 'bug_incident' : iss.type === 'task' ? 'tech_debt' : 'feature';
      upsertWork.run(
        `apex-${iss.id}`,
        'sq-payments',
        iss.key || `APEX-${iss.id}`,
        iss.title || 'Synced Apex Issue',
        cat,
        stage,
        iss.blocked ? 1 : 0,
        8,
        stage === 'qa' || stage === 'in_review' ? 24 : 6,
        iss.updated_at || now,
        iss.created_at || now,
        stage === 'done' ? now : null
      );
      count++;
    }

    return NextResponse.json({
      synced: true,
      issuesCount: count,
      versionsCount: versions.length,
      message: `Synced ${count} issues from Apex Agile (:3004).`,
    });
  } catch {
    return NextResponse.json({
      synced: false,
      message: 'Apex Agile is not running on http://127.0.0.1:3004. Start it first to sync live issues.',
    });
  }
}
