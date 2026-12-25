import { NextResponse } from 'next/server';
import { getDb, resetDbSeed } from '@/lib/db';

export async function POST(request) {
  try {
    const body = await request.json();
    if (body?.action === 'reset') {
      resetDbSeed();
      return NextResponse.json({ ok: true, message: 'Demo dataset reset to 10 ART squads.' });
    }
    if (body?.action === 'delete' && body?.id) {
      const db = getDb();
      db.prepare('DELETE FROM working_agreements WHERE id = ?').run(String(body.id));
      return NextResponse.json({ ok: true });
    }

    const title = String(body?.title || '').trim();
    const metricKey = String(body?.metric_key || 'avg_pickup_hours');
    const targetValue = Number(body?.target_value || 4);
    if (!title) {
      return NextResponse.json({ error: 'Agreement title is required' }, { status: 400 });
    }

    const db = getDb();
    const id = `wa-${Date.now()}`;
    db.prepare(
      'INSERT INTO working_agreements (id, squad_id, title, metric_key, target_value, operator) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, 'all', title, metricKey, targetValue, 'lte');

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
