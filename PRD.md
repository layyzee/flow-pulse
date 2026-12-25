# FlowPulse — Product Requirements Document (PRD)

**Product:** FlowPulse (DORA & Flow Engineering Telemetry Hub)  
**Owner:** Balaji Palani (Senior Scrum Master / Agile Delivery Lead, CSM®, SAFe® 6.0)  
**Port:** `http://127.0.0.1:3005` (Standalone Next.js App Router + `node:sqlite`)  
**Cost Constraint:** Strict ₹0 / Zero-Cost Local-First Architecture (with Vercel read-only demo fallback)  
**Design System:** Swarmia / Linear-inspired Crisp Light Mode (`#f8fafc` canvas, `#ffffff` cards, `1px solid #e2e8f0` borders, `#4f46e5` indigo & `#10b981` emerald accents) + Deep Dark (`#09090b`) toggle.

---

## 1. Problem Statement & Positioning
Most Scrum Masters and Agile Coaches only report **team-level Scrum metrics** (velocity, burndown, story points). However, enterprise Engineering Directors, Release Train Engineers (RTEs), and BFSI delivery leaders make hiring and release decisions based on **DORA 4 Key Metrics**, **Flow Efficiency**, and **PR/QA Bottleneck Telemetry**—tools that typically cost $15–$50/user/month (Swarmia, LinearB, Jellyfish, Sleuth).

**FlowPulse** is a ₹0, local-first DORA & Flow Engineering Telemetry Hub that:
1. Measures **Delivery Speed & Stability** (DORA 4 Keys benchmarked to Elite/High/Medium/Low).
2. Exposes **Hidden Wait Time & Bottlenecks** (4-stage Cycle Time, Flow Efficiency, Aging WIP, Risky PRs).
3. Empowers **Data-Driven Agile Coaching** ("What-If" Simulator + Working Agreements tracker).
4. **Integrates** directly with **Apex Agile** (port `3004`) and **Public GitHub Repositories** (zero-key REST API).

---

## 2. Target Personas
* **Senior Scrum Master / Agile Coach:** Uses Flow & PR Bottleneck Radar + What-If Simulator in Sprint Retrospectives to coach teams on WIP limits and PR review SLAs.
* **Release Train Engineer (RTE) / Delivery Lead:** Uses DORA Scorecard + Investment Mix + Executive Delivery Brief for PI Reviews and Change Advisory Board (CAB) sign-offs.
* **Hiring Manager / Technical Recruiter:** Explores the live Vercel demo (or local `127.0.0.1:3005`) to verify hands-on mastery of DORA, Flow Engineering, and SAFe®/BFSI delivery telemetry.

---

## 3. Core Metrics & Exact Formulas

### A. DORA 4 Key Metrics (30D / 60D / 90D Windows)
1. **Deployment Frequency (DF):**
   * *Formula:* `COUNT(successful_deployments) / weeks_in_window`
   * *Tiers:* Elite ($\ge 7$/wk), High ($1$–$6.9$/wk), Medium ($0.25$–$0.99$/wk), Low ($< 0.25$/wk).
2. **Lead Time for Changes (LTFC):**
   * *Formula:* Median hours/days from `first_commit_at` (or `pr_opened_at`) to `deployed_at`.
   * *Tiers:* Elite ($< 1$ day), High ($1$–$7$ days), Medium ($7$–$30$ days), Low ($> 30$ days).
3. **Change Failure Rate (CFR):**
   * *Formula:* `(COUNT(failed_or_rolled_back_deployments) / COUNT(total_deployments)) * 100`
   * *Tiers:* Elite ($\le 5\%$), High ($5.1\%$–$10\%$), Medium ($10.1\%$–$15\%$), Low ($> 15\%$).
4. **Mean Time to Recovery (MTTR):**
   * *Formula:* Average minutes from `incident_detected_at` to `incident_resolved_at`.
   * *Tiers:* Elite ($< 60$ mins), High ($1$–$24$ hrs), Medium ($1$–$7$ days), Low ($> 7$ days).

### B. Flow Engineering Metrics
1. **4-Stage Cycle Time Breakdown (LinearB style):**
   * `Coding Time` (`pr_opened_at - first_commit_at`)
   * `Pickup Time` (`first_review_at - pr_opened_at`)
   * `Review Time` (`pr_merged_at - first_review_at`)
   * `Deploy Time` (`deployed_at - pr_merged_at`)
2. **Flow Efficiency:**
   * *Formula:* `(Active Work Time / Total Lead Time) * 100`
   * Highlights how much time work spends *actively moving* vs. *waiting in queues* (Review Wait + QA Queue).
3. **Flow Load & Aging WIP:**
   * Counts active `in_progress` + `in_review` + `qa` items against each squad's WIP limit, flagging items older than the 85th percentile.
4. **Investment Mix (Swarmia style):**
   * Percentage split across `feature`, `tech_debt`, and `bug_incident` work items.

---

## 4. Information Architecture (4 Core Screens)
1. **DORA Scorecard (`/`)**
   * 4 DORA KPI cards with Elite/High/Medium/Low badges & 12-week sparklines.
   * Deployment & Incident 12-week Timeline chart.
   * Investment Mix bar + Squad DORA Tier table.
   * Recent Deployments & Incidents feed.
   * Top Controls: Squad selector (`All 10 ART Squads` or individual), Time Window (`30D | 60D | 90D`), Light/Dark toggle, `Export Executive Brief` button.
2. **Flow & Bottlenecks (`/flow`)**
   * 4-Stage Cycle Time stacked breakdown bar (`Coding | Pickup | Review | Deploy`).
   * Flow Efficiency gauge (Active % vs. Wait %) + WIP Load vs. Limit indicator.
   * **Aging WIP Alerts** table (stuck stories/bugs with days-in-stage & owner).
   * **Risky & Slow PRs** table (large PRs > 400 LOC or waiting > 24h for review).
3. **What-If Coaching Simulator (`/simulator`)**
   * Interactive sliders: Target PR Pickup/Review SLA (hours), Squad WIP Limit, Batch/PR Size reduction (%).
   * Live before/after comparison: Projected Lead Time, Flow Efficiency gain, and Delivery Predictability lift.
   * Actionable **Coaching Playbook** recommendations generated from the selected squad's actual bottlenecks.
4. **Integrations & Working Agreements (`/integrations`)**
   * **Apex Agile Live Sync (`http://127.0.0.1:3004`):** 1-click sync pulling sprints, issues, blocked flags, and fix versions.
   * **Public GitHub Repo Analyzer:** Paste `owner/repo` (e.g., `layyzee/apex-agile`) to fetch commits, PRs, and releases via GitHub's free REST API.
   * **Working Agreements Tracker (Swarmia style):** Live pass/fail status on team agreements (e.g., *"PRs picked up < 4h"*, *"Max WIP $\le 4$ per squad"*, *"CFR < 5%"*).

---

## 5. Local-First SQLite Schema (`flowpulse.db`)
All foreign keys and filter columns are indexed for sub-50ms queries:
* `squads` (`id`, `name`, `art_name`, `wip_limit`, `lead_name`)
* `work_items` (`id`, `squad_id`, `external_id`, `source` [`seed`|`apex_agile`|`github`], `title`, `category` [`feature`|`tech_debt`|`bug_incident`], `stage` [`todo`|`in_progress`|`in_review`|`qa`|`done`], `is_blocked`, `active_hours`, `wait_hours`, `stage_entered_at`, `created_at`, `completed_at`)
* `pull_requests` (`id`, `squad_id`, `repo`, `pr_number`, `title`, `author`, `lines_changed`, `first_commit_at`, `opened_at`, `first_review_at`, `merged_at`, `status`)
* `deployments` (`id`, `squad_id`, `service`, `version`, `pr_id`, `status` [`healthy`|`rolled_back`|`failed`], `lead_time_hours`, `deployed_at`)
* `incidents` (`id`, `squad_id`, `deployment_id`, `title`, `severity` [`sev1`|`sev2`|`sev3`], `detected_at`, `resolved_at`, `mttr_minutes`)
* `working_agreements` (`id`, `squad_id`, `title`, `metric_key`, `target_value`, `operator`)

---

## 6. API & Integration Contracts
* `GET /api/metrics?squadId=all&days=30` — Returns aggregated DORA 4 Keys, 12-week series, Flow breakdown, Investment Mix, Aging WIP, and Risky PRs.
* `POST /api/ingest/apex` — Fetches `/api/issues`, `/api/sprints`, and `/api/fix-versions` from `http://127.0.0.1:3004` (or accepts a JSON payload) and upserts into `work_items` and `deployments`.
* `POST /api/ingest/github` — Accepts `{ repo: "owner/name" }`, queries GitHub's free public REST API (`/repos/{owner}/{repo}/pulls`, `/releases`, `/commits`), and computes live PR/Lead Time telemetry.
* `GET /api/summary?format=markdown|json` — Returns the **Executive Delivery Brief** for CAB/leadership or external embedding in `apex_agile` / `layyzee.github.io`.
* **Vercel Public Demo Fallback:** When running in a read-only serverless environment without local SQLite write access, automatically serve from an in-memory/JSON seeded snapshot so public portfolio visitors never hit a 500 error.
