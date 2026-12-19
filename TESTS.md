# Automated Tests

Run the full test suite locally:

```bash
npm test -- --run
```

All tests run on **Vitest 3** in CI (`.github/workflows/ci.yml`) on every push to `main`.

**Total: 53 automated tests across 6 files** (minimum requirement: 8 tests, including ≥ 5 cost engine and ≥ 2 LLM output validation).

## 1. `src/lib/costEngine.test.ts` (22 tests)
Core pricing math, provider-specific billing rules, and input guards:
- Calculates baseline and optimized costs accurately (Anthropic & Gemini)
- Returns zero savings when caching and batching are disabled
- Rejects negative request counts, blank fields, fractional requests/tokens, unknown models, percentages > 100, and provider/model mismatches
- Ignores caching discounts on models without caching (`mistral-small-4`, `Qwen/Qwen3.8-Flash`)
- Ignores batch discounts on DeepSeek (`deepseek-flash`)
- Computes Anthropic 5-minute and 1-hour cache-write pricing accurately
- Computes Gemini hourly explicit cache storage costs
- Computes DeepSeek weighted peak / off-peak pricing and cached input rates across peak splits
- Rejects `cache + cacheWritePercent > 100%`, cache writes on unsupported models, peak pricing on unsupported models, and incomplete cache storage inputs

## 2. `src/lib/levers.test.ts` (5 tests) — Non-double-counting proof
Verifies sequential lever attribution in `calculateLeverBreakdown()` and `aggregateTotals()`:
- Proves `downgradeSavings + cachingSavings + batchSavings + routingSavings === totalSelfServeSavings` and `baselineCost - selfServeOptimizedCost === totalSelfServeSavings`
- **Proves caching savings are never double-counted on a replaced model** (verifies target model changes and caching savings are strictly smaller than the old model's caching discount)
- Proves routing does not stack when the workload is already on the cheapest eligible model (`gpt-5-nano`)
- Proves Meterline's flat 20% committed capacity discount applies only to remaining spend
- Verifies multi-line aggregation matches individual sums and `annualSavings === savings * 12`

## 3. `src/lib/recommendations.test.ts` (9 tests)
Verifies deterministic model recommendations:
- Returns cheaper eligible alternatives sorted ascending by estimated monthly cost
- Compares alternatives against current optimized cost
- Excludes the current model and deprecated models (`gpt-4.1-mini`)
- Respects the result limit (default 3)
- Includes quality validation caveats on every recommendation
- Blocks Standard-tier models when `"High"` (*Must stay frontier*) quality is required
- Returns `[]` for unmapped task names

## 4. `src/lib/intakeValidator.test.ts` (7 tests) — LLM output validation
Verifies strict handling of raw text returned by Gemini:
- Accepts valid structured JSON payloads including `inferredFields`
- Strips accidental Markdown code fences before parsing
- Rejects malformed JSON with HTTP 502 status
- Rejects hallucinated provider/model pairs (`gpt-99-ultra`) with HTTP 422 status
- Rejects unsupported feature flags (e.g., peak hours on non-DeepSeek model)
- Rejects `cache + cacheWritePercent > 100%`
- Rejects zero or non-integer request counts

## 5. `src/lib/rateLimit.test.ts` (2 tests) — Abuse & spend protection
- Blocks requests exceeding per-IP sliding window limit while keeping other IPs unaffected
- Enforces the hard **$5.00/day** LLM spend cap (`DAILY_LLM_SPEND_CAP_USD`)

## 6. `src/lib/security.test.ts` (8 tests) — Application security regression checks
- Escapes `<script>`, quotes, and HTML entities before embedding in transactional emails (`escapeHtml`)
- Blocks external phishing domains, `javascript:` / `data:` URIs, path traversal, and query strings in share URLs (`sanitizeShareUrl`)
- Strips unexpected fields (`email`, `company`, oversized blobs) and truncates strings on `POST /api/reports` (`sanitizeWorkloadInput`)
- Rejects non-object workload payloads and NoSQL operator objects (`{ $ne: null }`, `{ $gt: "" }`) on `browserId` and share token checks
- Rejects prompt-injection text returned outside JSON schema from the AI intake layer
