import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { buildExecutiveBrief, computeTelemetry } from '@/lib/metrics';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const squadId = searchParams.get('squadId') || 'all';
    const daysRaw = Number(searchParams.get('days') || '30');
    const days = [30, 60, 90].includes(daysRaw) ? daysRaw : 30;
    const format = searchParams.get('format') || 'json';

    const db = getDb();
    const telemetry = computeTelemetry(db, { squadId, days });
    const brief = buildExecutiveBrief(telemetry);

    if (format === 'markdown') {
      return new NextResponse(brief, {
        status: 200,
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
      });
    }

    return NextResponse.json({ brief, telemetry }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to build executive summary', detail: err.message },
      { status: 500 }
    );
  }
}
