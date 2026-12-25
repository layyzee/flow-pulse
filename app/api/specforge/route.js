import { NextResponse } from 'next/server';

const ALLOWED_ORIGINS = new Set([
  'https://layyzee.github.io',
  'https://flow-pulse-one.vercel.app',
  'https://apex-agile.vercel.app',
  'http://localhost:3004',
  'http://127.0.0.1:3004',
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

async function resolveGroqModel(apiKey) {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) return 'llama-3.1-8b-instant';
    const data = await res.json();
    const ids = (data?.data || []).map((m) => m.id).filter(Boolean);
    const preferred = [
      'llama-3.3-70b-versatile',
      'llama-3.1-8b-instant',
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3-32b',
    ];
    for (const p of preferred) {
      if (ids.includes(p)) return p;
    }
    return ids.find((id) => !id.includes('whisper') && !id.includes('guard') && !id.includes('tts')) || 'llama-3.1-8b-instant';
  } catch {
    return 'llama-3.1-8b-instant';
  }
}

const PROMPTS = {
  refine_issue: [
    'You are a Principal Agile Delivery Lead & QA Architect.',
    'Analyze the user requirement and return ONLY valid JSON with these exact keys:',
    '{',
    '  "title": "concise Jira story title",',
    '  "rewritten_story": "As a <role>, I want to <action with numeric SLA>, so that <measurable value>. Include explicit failure/fallback behavior.",',
    '  "acceptance_criteria": ["AC 1", "AC 2", "AC 3"],',
    '  "story_points": 3,',
    '  "gherkin": "Feature: ...\\n\\n  Scenario: ...\\n    Given ...",',
    '  "vertical_slices": [',
    '    {"title": "Slice 1", "points": 2, "badge": "Core Value", "ac": "..."},',
    '    {"title": "Slice 2", "points": 2, "badge": "Resilience", "ac": "..."},',
    '    {"title": "Slice 3", "points": 1, "badge": "Observability", "ac": "..."}',
    '  ]',
    '}',
  ].join('\n'),
  standup_plan: [
    'You are a Senior Scrum Master facilitating a Daily Standup.',
    'Given the active blockers and sprint context, return ONLY valid JSON:',
    '{',
    '  "summary": "1-sentence sprint health headline",',
    '  "actions": ["Action 1 (specific ticket & owner)", "Action 2", "Action 3"]',
    '}',
  ].join('\n'),
  cab_notes: [
    'You are a Release Train Engineer preparing Change Advisory Board (CAB) release notes.',
    'Given the release version and included issues, return ONLY valid JSON:',
    '{',
    '  "markdown": "# CAB Executive Release Brief\\n\\n## Business Impact\\n...\\n\\n## Regression Risk & Rollback Plan\\n..."',
    '}',
  ].join('\n'),
};

export async function OPTIONS(request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request) {
  const headers = corsHeaders(request);
  try {
    const body = await request.json();
    const mode = PROMPTS[body?.mode] ? body.mode : 'refine_issue';
    const requirement = String(body?.requirement || '').trim().slice(0, 3000);
    if (!requirement) {
      return NextResponse.json({ error: 'Input text is required' }, { status: 400, headers });
    }

    const headerKey = request.headers.get('x-groq-key');
    const apiKey = (headerKey && headerKey.trim()) || process.env.GROQ_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { aiUsed: false, reason: 'GROQ_API_KEY not configured on server.' },
        { status: 200, headers }
      );
    }

    const model = await resolveGroqModel(apiKey);
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: PROMPTS[mode] },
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
    const parsed = JSON.parse(data?.choices?.[0]?.message?.content);

    return NextResponse.json(
      { aiUsed: true, model: `${model} (Groq)`, result: parsed },
      { status: 200, headers }
    );
  } catch (err) {
    return NextResponse.json(
      { aiUsed: false, reason: `AI request failed: ${err.message}` },
      { status: 200, headers }
    );
  }
}
