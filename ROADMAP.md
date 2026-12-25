# FlowPulse — Implementation Roadmap

**Workspace:** `/Users/layyzee/Downloads/Deepseek+REA/flow_pulse`  
**Port:** `3005`  
**Status:** All 4 Slices Built & Browser-Verified (`http://127.0.0.1:3005`)

---

## Phase 0: Documentation & Stitch Design
- [x] Competitor benchmark (Swarmia, LinearB, Sleuth, Jellyfish, Haystack)
- [x] Lock requirements via `/grill-me`
- [x] Create `PRD.md` with DORA/Flow formulas, SQLite schema, and API contracts
- [x] Generate 4 core screens in Stitch (`FlowPulse - DORA & Flow Telemetry Hub`)
- [ ] User visual sign-off on Stitch screens

---

## Slice 1: Foundation, `node:sqlite` Database & Seed Engine
- [ ] Scaffold Next.js App Router + Tailwind CSS in `flow_pulse/` (`start.sh` on port `3005`)
- [ ] Implement `lib/db.js` using native `node:sqlite` (`flowpulse.db`) with indexed tables + Vercel read-only fallback
- [ ] Implement `lib/seed.js` with 12 weeks of realistic 10-squad BFSI/ART data (with intentional QA & PR review bottlenecks)
- [ ] Build `GET /api/metrics` and `GET /api/summary`

## Slice 2: DORA Executive Scorecard (`/`) & App Shell
- [ ] Build collapsible sidebar (`DORA Scorecard`, `Flow & Bottlenecks`, `What-If Simulator`, `Integrations & Agreements`) + Light/Dark mode toggle
- [ ] Build Top Header (`Squad` dropdown, `30D/60D/90D` filter, `Export Executive Brief` modal/copy)
- [ ] Build 4 DORA KPI cards with Elite/High/Medium/Low badges & sparklines
- [ ] Build Deployment & Incident Timeline chart, Investment Mix bar, Squad DORA Tier table, and Recent Deployments feed

## Slice 3: Flow & PR Bottleneck Radar (`/flow`)
- [ ] Build 4-Stage Cycle Time breakdown (`Coding | Pickup | Review | Deploy`)
- [ ] Build Flow Efficiency & WIP Load vs. Limit cards
- [ ] Build Aging WIP Alerts & Risky/Slow PRs tables with filterable squad views

## Slice 4: What-If Simulator (`/simulator`), Integrations (`/integrations`) & Verification
- [ ] Build interactive What-If Coaching Simulator sliders (PR SLA, WIP limit, Batch size) with live Lead Time projection
- [ ] Build `POST /api/ingest/apex` (1-click sync from `http://127.0.0.1:3004`)
- [ ] Build `POST /api/ingest/github` (free public GitHub repo analyzer)
- [ ] Build Working Agreements live compliance tracker
- [ ] Run Playwright real-browser verification across all 4 routes + Light/Dark mode + API endpoints
- [ ] Update `MASTER_CONTEXT.md` and link on `layyzee.github.io`
