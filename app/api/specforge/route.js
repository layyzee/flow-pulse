import { NextResponse } from 'next/server';

const ALLOWED_ORIGINS = new Set([
  'https://layyzee.github.io',
  'https://flow-pulse-one.vercel.app',
  'http://localhost:3005',
  'http://127.0.0.1:3005',
]);

function corsHeaders(request) {
  const origin = request.headers.get('origin') || '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://layyzee.github.io';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-groq-key',
    Vary: 'Origin',
  };
}

export async function OPTIONS(request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request) {
  const headers = corsHeaders(request);
  try {
    const body = await request.json();
    const requirement = String(body?.requirement || '').trim().slice(0, 2000);
    if (!requirement) {
      return NextResponse.json({ error: 'Requirement text is required' }, { status: 400, headers });
    }

    const headerKey = request.headers.get('x-groq-key');
    const apiKey = (headerKey && headerKey.trim()) || process.env.GROQ_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          aiUsed: false,
          reason: 'GROQ_API_KEY not configured on server. Add it in Vercel Env Vars or paste your free Groq key in SpecForge.',
        },
        { status: 200, headers }
      );
    }

    const systemPrompt = [
      'You are a Principal Agile Delivery Lead & QA Architect.',
      'Analyze the user requirement and return ONLY valid JSON with these exact keys:',
      '{',
      '  "title": "concise Jira story title",',
      '  "rewritten_story": "As a <role>, I want to <action with numeric SLA>, so that <measurable value>. Include explicit failure/fallback behavior.",',
      '  "acceptance_criteria": ["AC 1", "AC 2", "AC 3"],',
      '  "gherkin": "Feature: ...\\n\\n  Scenario: ...\\n    Given ...",',
      '  "vertical_slices": [',
      '    {"title": "Slice 1", "points": 2, "badge": "Core Value", "ac": "..."},',
      '    {"title": "Slice 2", "points": 2, "badge": "Resilience", "ac": "..."},',
      '    {"title": "Slice 3", "points": 1, "badge": "Observability", "ac": "..."}',
      '  ],',
      '  "edge_cases": ["domain-specific edge case 1", "domain-specific edge case 2"]',
      '}',
    ].join('\n');

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: requirement },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return NextResponse.json(
        { aiUsed: false, reason: `Groq API error (${groqRes.status}): ${errText.slice(0, 140)}` },
        { status: 200, headers }
      );
    }

    const data = await groqRes.json();
    const content = data?.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);

    return NextResponse.json(
      { aiUsed: true, model: 'llama-3.3-70b-versatile (Groq)', result: parsed },
      { status: 200, headers }
    );
  } catch (err) {
    return NextResponse.json(
      { aiUsed: false, reason: `AI refine failed: ${err.message}` },
      { status: 200, headers }
    );
  }
}
