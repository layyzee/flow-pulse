<div align="center">

<a href="https://flow-pulse-one.vercel.app"><img src="assets/header.svg" width="100%" alt="Flow Pulse" /></a>

[![Live](https://img.shields.io/badge/Live-flow--pulse--one.vercel.app-2563eb?style=for-the-badge&logo=vercel&logoColor=white)](https://flow-pulse-one.vercel.app)
[![DORA](https://img.shields.io/badge/DORA-4_keys-0f172a?style=for-the-badge)](#what-it-shows)
[![Cost](https://img.shields.io/badge/Runs_on-₹0_free_tiers-0f172a?style=for-the-badge)](#honest-status)

</div>

DORA and flow metrics dashboard for engineering squads — built around one rule: **every number must say where it came from.**

## 📊 What it shows

- **DORA 4 keys** — deploy frequency, lead time, change failure rate, MTTR, with tier bands
- **Flow metrics** — WIP, aging WIP, throughput, investment mix
- **One reconciled dataset** — every card derives from the same numbers, so the math adds up (mix sums to 100%)
- **Provenance labels everywhere** — demo seed, GitHub data, Apex data and your own CSV never pretend to be each other
- **Drill-downs** — click a metric for its formula and weekly table
- **Anomaly alerts, targets** (Met / At risk / Breached), squad radar
- **What-if simulator** — starts at baseline, assumptions stated up front
- **Cmd+K**, persistent filters/theme, print-ready brief

## 📥 Bring your own data

Import your squad's weekly CSV and the dashboard recomputes from it. Validation is strict (bad rows are rejected with reasons, not silently dropped), and the file **never leaves your browser** — it's processed in-session only, never uploaded or stored.

## 🧭 Honest status

- The default view is a clearly-labelled demo dataset with its seed date shown. It is not live telemetry and doesn't claim to be.
- CSV imports last for the session only. Refresh and you're back to the demo — by design, until there's a backend worth trusting with your data.
- Zero budget: Vercel Hobby, no card on file.

## 🛠️ Stack

Next.js · React · Vercel

## ▶️ Run locally

```bash
npm install
npm run dev   # http://localhost:3005
```

---

<div align="center">

Built by **[Balaji Palani](https://github.com/layyzee)** — Senior Scrum Master who still reads the code.<br/>
[🖥️ Balaji OS portfolio](https://layyzee.github.io/) · [💼 LinkedIn](https://www.linkedin.com/in/balajipalani92)

</div>
