# Unit Economics

All figures below are transparent planning assumptions for Meterline (fictional committed-capacity and routing gateway company).

## Value of One Converted Customer

Assume a typical qualified lead spends **$10,000/month** ($120,000/year) on LLM APIs after self-serve optimizations. Meterline sells committed-use capacity at a **20% discount off list price**, so the customer pays Meterline **$8,000/month ($96,000/year)** — saving $24,000/year.

- **Meterline gross margin assumption:** **18%** on routed/committed inference volume (Meterline buys bulk enterprise capacity at ~35% off list and passes 20% through, leaving ~15%–18% net spread after routing gateway infra costs).
- **Annual gross profit per customer:** `$96,000 × 0.18 = $17,280/year` (**$1,440/month** gross profit).
- **Average retention:** **24 months** (committed capacity contracts typically renew annually; assume 80% annual retention ≈ 2.0 yrs effective life before expansion).
- **Customer LTV (gross-profit basis):** `$17,280 × 2 = $34,560`.

*Note: Enterprise revenue accounting may recognize gross spend ($96k ARR) or net take-rate ($17.3k net ARR). Both are shown below.*

## Customer Acquisition Cost (CAC) by GTM Channel

1. **Organic HN / Show HN / Teardown Content:** Founder writes post (6 hrs × $100/hr = $600) + hosting/LLM intake cap ($5/day × 30 = $150 max) = **$750/month total**. If it produces 1 customer every 2 months → **CAC ≈ $1,500**.
2. **Direct X / Reddit Founder Outreach (manual audits):** 10 hrs/month × $100/hr = $1,000 + 3 hrs sales call time ($300) = **$1,300/month**. If 1 customer closes per month → **CAC ≈ $1,300**.
3. **Meterline Existing-Customer Share Loop:** Near-zero incremental media cost (~$200/month engineering/ops amortization). If 1 referral closes every 2 months → **CAC ≈ $400**.
4. **Blended sales + tool overhead:** At **$2,500/month** total run-rate (content + outreach + infra), TokenTally is wildly capital-efficient as long as LTV:CAC stays ≥ 3:1 (max healthy CAC ≈ **$11,500**).

## Required Funnel Conversion Rates

Working backward from **100 completed reports** (costing ~$1 in Gemini Flash-Lite intake calls at worst-case $0.01/call, plus ~$0.10/report hosting):

- **Report → Email lead captured:** **20%** → 20 leads
- **Email lead → High-savings qualified call booked (≥ $1,000/mo savings):** **15%** → 3 calls booked
- **Call booked → Paying Meterline customer:** **25%** → **0.75 customers per 100 reports**

Check profitability per 100 reports:
- Cost of 100 reports (blended infra + content allocation): **~$1,100**
- Expected gross profit: `0.75 × $34,560 = $25,920` (1st-year gross profit: `0.75 × $17,280 = $12,960`)
- Payback period: **< 1 month** of gross margin once closed; **LTV:CAC ≈ 23×** even before discounting for founder time.
- **Break-even floor:** Just **1 closed customer per ~1,200 reports** covers 100% of a $2,500/month tool + content budget on 1st-year gross profit alone.

## What Has to Be True to Drive $1M ARR in 18 Months

Define **$1M ARR** as **net gross-profit/platform ARR** vs. **gross contracted spend**:
- **Gross spend basis ($96k/yr per customer):** Requires **~11 paying customers** (`11 × $96k = $1.056M`). At 0.75% report-to-customer conversion, that needs **~1,500 completed reports** total (~85 reports/month) — achievable with organic distribution alone.
- **Net revenue basis ($17.3k/yr per customer):** Requires **~58 paying customers** (`58 × $17.28k = $1.002M`). At 0.75% conversion, that requires **~7,750 completed reports** over 18 months (**~430 reports/month**), **OR** keeping volume at ~250 reports/month while lifting report → call from 3% to 5% and close rate from 25% to 35%.
- **Critical assumptions required:** (1) TokenTally attracts real teams spending ≥ $10k/mo (not only hobbyists spending $20/mo), (2) Meterline actually sustains ≥ 18% net margin after bulk vendor negotiation, and (3) price-drop alerts bring users back every 3–6 months so audits turn into repeat buying triggers.
