# Product Metrics

TokenTally is a **low-frequency lead-generation tool** that an engineering lead typically uses 2–4 times a year (after a bill spike, a major model launch, or quarterly budgeting). Tracking Daily Active Users (DAU) or 7-day retention would optimize for the wrong behavior.

## North Star Metric

**Qualified High-Savings Leads Captured per Month** — defined as unique work emails submitted on reports with **≥ $1,000/month in identified savings** (excluding test emails and duplicates).

**Why:** This is the single metric that connects genuine user utility to Meterline’s revenue engine. Visitors only enter their email *after* seeing transparent numbers; they only cross $1,000/month if they operate meaningful API volume. Inflating savings with bad math would briefly spike this metric and then collapse call-booking conversion — so we always pair it with downstream call-booked rate.

## 3 Input Metrics That Drive It

1. **Audit Completion Rate** (`results_viewed / analyze_started`): Measures whether the plain-English intake (with inferred-field flags) and manual form remove token-estimation friction without losing trust. Target: **≥ 55%**.
2. **Email Save Conversion Rate** (`leads_submitted / results_viewed`, segmented by `<$50`, `$50–$999`, `≥$1,000`): Measures whether the results ledger, lever chart, and top-3 comparison table earn enough credibility to trade an email address. Target: **≥ 20%** overall, **≥ 30%** on `≥$1,000/mo`.
3. **Share-Loop K-Factor Proxy** (`shared_report_new_audits / shares_created`): Tracks whether public `/shared/[token]` URLs and dynamic OG cards actually bring peers back to run their own audit. Target: **≥ 0.15** new audits per share link created.

## What I’d Instrument First

Server-side event logging (PostHog or lightweight MongoDB `events` collection — no intrusive third-party ad pixels) on five steps sharing an anonymous session ID:
1. `intake_submitted` / `intake_succeeded` / `intake_fell_back` (with failure reason: timeout, cap, schema error)
2. `audit_calculated` (buckets only: total monthly spend band, savings band, number of lines, AI vs. manual path)
3. `share_link_created` and `share_link_viewed` (with referrer host)
4. `lead_submitted` (high-savings flag, alert opt-in flag, role/spend band presence)
5. `call_booked` (linked manually from CRM back to report ID to validate math credibility)

## What Number Would Make Me Change Direction

- If **lead-to-call conversion drops below 5%** (fewer than 1 in 20 high-savings leads books a call), the tool is either attracting tire-kickers with hypothetical workloads or users don’t trust the savings numbers enough to talk to sales. Action: shift focus to a **CSV usage import** from OpenAI/Anthropic billing exports and add a live side-by-side prompt spot-check.
- If **AI intake fallback rate exceeds 20%**, simplify the prompt schema or replace plain-English intake with 3–4 one-click workload presets instead of paying LLM latency and API cost.
- If **> 60% of reports show < $50/mo savings**, pivot distribution away from broad dev communities toward high-spend finance/FinOps channels.
