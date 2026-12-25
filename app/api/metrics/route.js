import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { computeTelemetry } from '@/lib/metrics';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const squadId = searchParams.get('squadId') || 'all';
    const daysRaw = Number(searchParams.get('days') || '30');
    const days = [30, 60, 90].includes(daysRaw) ? daysRaw : 30;

    const db = getDb();
    const telemetry = computeTelemetry(db, { squadId, days });
    return NextResponse.json(telemetry, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to compute telemetry', detail: err.message },
      { status: 500 }
    );
  }
}
