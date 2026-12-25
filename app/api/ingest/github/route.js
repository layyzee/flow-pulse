import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(request) {
  try {
    const body = await request.json();
    const repo = String(body?.repo || '').trim();
    if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
      return NextResponse.json({ error: 'Enter a valid GitHub repo like owner/repo' }, { status: 400 });
    }

    const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'FlowPulse-Telemetry' };
    const [pullsRes, relRes, commitsRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${repo}/pulls?state=all&per_page=15`, { headers }),
      fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, { headers }),
      fetch(`https://api.github.com/repos/${repo}/commits?per_page=10`, { headers }),
    ]);

    if (!pullsRes.ok) {
      return NextResponse.json(
        { error: `GitHub API returned ${pullsRes.status} for ${repo}` },
        { status: pullsRes.status }
      );
    }

    const pulls = await pullsRes.json();
    const releases = relRes.ok ? await relRes.json() : [];
    const commits = commitsRes.ok ? await commitsRes.json() : [];

    const db = getDb();
    const upsertPR = db.prepare(`
      INSERT OR REPLACE INTO pull_requests (
        id, squad_id, repo, pr_number, title, author, lines_changed,
        first_commit_at, opened_at, first_review_at, merged_at, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let prCount = 0;
    for (const pr of pulls) {
      const status = pr.merged_at ? 'merged' : pr.state === 'open' ? 'open' : 'closed';
      upsertPR.run(
        `gh-${repo}-${pr.number}`,
        'sq-cloud',
        repo,
        pr.number,
        pr.title,
        pr.user?.login || 'github-user',
        240,
        pr.created_at,
        pr.created_at,
        pr.updated_at,
        pr.merged_at || null,
        status
      );
      prCount++;
    }

    const upsertDep = db.prepare(`
      INSERT OR REPLACE INTO deployments (
        id, squad_id, service, version, pr_id, status, lead_time_hours, deployed_at
      ) VALUES (?, ?, ?, ?, NULL, 'healthy', ?, ?)
    `);

    let relCount = 0;
    for (const rel of releases) {
      upsertDep.run(
        `gh-rel-${repo}-${rel.id}`,
        'sq-cloud',
        repo.split('/')[1],
        rel.tag_name || 'v1.0.0',
        18,
        rel.published_at || rel.created_at
      );
      relCount++;
    }

    return NextResponse.json({
      synced: true,
      repo,
      prsCount: prCount,
      releasesCount: relCount,
      commitsCount: Array.isArray(commits) ? commits.length : 0,
      message: `Synced ${prCount} PRs, ${relCount} releases, and ${Array.isArray(commits) ? commits.length : 0} recent commits from ${repo}.`,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
