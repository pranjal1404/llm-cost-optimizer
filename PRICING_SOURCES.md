# Pricing Sources

Every per-token rate used in `src/lib/pricing.ts` is listed below with its official pricing URL and the date checked. All figures are USD per 1M tokens.

## OpenAI
- gpt-5.2: input $1.75 / output $14.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (gpt-5.2): read $0.175 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch API (gpt-5.2): input $0.875 / output $7.00 / cached input $0.0875 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-5.4-mini: input $0.75 / output $4.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (gpt-5.4-mini): read $0.075 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch API (gpt-5.4-mini): input $0.375 / output $2.25 / cached input $0.0375 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-5-nano: input $0.05 / output $0.40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Prompt caching (gpt-5-nano): read $0.005 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Batch API (gpt-5-nano): input $0.025 / output $0.20 / cached input $0.0025 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-4.1-mini (deprecated/excluded from recommendations): input $0.40 / output $1.60 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

## Anthropic
- claude-opus-4-7: input $5.00 / output $25.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Prompt caching (claude-opus-4-7): write $6.25 (5m) / $10.00 (1h) / read $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Batch API (claude-opus-4-7): input $2.50 / output $12.50 / cached read $0.25 / write $3.125 (5m) / $5.00 (1h) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- claude-sonnet-4-6: input $3.00 / output $15.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Prompt caching (claude-sonnet-4-6): write $3.75 (5m) / $6.00 (1h) / read $0.30 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Batch API (claude-sonnet-4-6): input $1.50 / output $7.50 / cached read $0.15 / write $1.875 (5m) / $3.00 (1h) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- claude-haiku-4-5: input $1.00 / output $5.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Prompt caching (claude-haiku-4-5): write $1.25 (5m) / $2.00 (1h) / read $0.10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Batch API (claude-haiku-4-5): input $0.50 / output $2.50 / cached read $0.05 / write $0.625 (5m) / $1.00 (1h) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17

## Google Gemini
- gemini-3.1-pro: input $2.00 / output $12.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Prompt caching (gemini-3.1-pro): read $0.20 per 1M tokens / storage $1.00 per 1M tokens per hour — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Batch API (gemini-3.1-pro): input $1.00 / output $6.00 / cached read $0.10 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- gemini-3.6-flash: input $0.75 / output $3.75 per 1M tokens (introductory rate through 2026-12-31) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Prompt caching (gemini-3.6-flash): read $0.075 per 1M tokens / storage $0.50 per 1M tokens per hour — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Batch API (gemini-3.6-flash): input $0.375 / output $1.875 / cached read $0.0375 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Prompt caching (gemini-3.5-flash-lite): read $0.03 per 1M tokens / storage $1.00 per 1M tokens per hour — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch API (gemini-3.5-flash-lite): input $0.15 / output $1.25 / cached read $0.015 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- gemini-2.5-flash-lite (deprecated/excluded from recommendations): input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

## Mistral
- mistral-medium-3.5: input $1.50 / output $7.50 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Batch API (mistral-medium-3.5): input $0.75 / output $3.75 per 1M tokens (50% async batch discount) — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- mistral-large-4: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Prompt caching (mistral-large-4): read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Batch API (mistral-large-4): input $0.35 / output $1.05 / cached read $0.035 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- mistral-small-4: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Batch API (mistral-small-4): input $0.075 / output $0.30 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Note: Regional EU/US endpoints carry a +10% surcharge per Mistral docs; baseline calculations use standard global pricing.

## DeepSeek
- DeepSeek retired separate legacy `deepseek-chat` / `deepseek-reasoner` model IDs in favor of two unified models with toggleable thinking mode.
- deepseek-v4-pro: off-peak input $0.66 / output $1.98 per 1M tokens (peak: $1.32 / $3.96) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Prompt caching (deepseek-v4-pro): off-peak read $0.022 / peak read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- deepseek-flash: off-peak input $0.15 / output $0.60 per 1M tokens (peak: $0.30 / $1.20) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Prompt caching (deepseek-flash): off-peak read $0.003 / peak read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Batch API: not offered by DeepSeek (`supportsBatch: false`).

## Together AI (Open-Weight Hosted Models)
- meta-llama/Llama-3.3-70B-Instruct: input $1.04 / output $1.04 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- Batch API (Llama 3.3 70B): input $0.52 / output $0.52 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- MiniMaxAI/MiniMax-M3.1: input $0.15 / output $0.60 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-17
- Prompt caching (MiniMax M3.1): read $0.015 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-17
- Qwen/Qwen3.8-Flash: input $0.15 / output $0.47 per 1M tokens — https://www.together.ai/models/qwen3-8-flash — checked 2026-12-17
- meta-llama/Llama-3.1-8B-Instruct-Turbo: input $0.18 / output $0.18 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- Batch API (Llama 3.1 8B Turbo): input $0.09 / output $0.09 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19

## Meterline Committed Capacity Assumption
- Flat 20% discount off remaining list-price spend, explicitly disclosed in the UI and cost engine (`METERLINE_COMMITTED_DISCOUNT = 0.2` in `src/lib/costEngine.ts`) per the assignment brief.
