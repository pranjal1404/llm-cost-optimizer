# Model Quality Tiers

TokenTally maps every active model to a **per-task quality tier** (`High` = *Must stay frontier*, `Standard` = *Good enough is fine*, `Basic` = *Cheapest that works*) across six task categories in `src/lib/modelSuitability.ts`.

Deprecated models (`gpt-4.1-mini`, `gemini-2.5-flash-lite`) remain selectable only for analyzing legacy bills and are **never recommended** as migration targets.

## Matrix by Task Type

| Model | Provider | Chat | Classification / Extraction | Summarization | Code Generation | RAG / Q&A | Agentic / Multi-step | Primary Source |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `claude-opus-4-7` | Anthropic | High | High | High | High | High | High | [Anthropic Models](https://platform.claude.com/docs/en/about-claude/models/overview) |
| `gpt-5.2` | OpenAI | High | High | High | High | High | High | [OpenAI Models](https://developers.openai.com/api/docs/models) |
| `claude-sonnet-4-6` | Anthropic | High | High | High | High | High | High | [Anthropic Models](https://platform.claude.com/docs/en/about-claude/models/overview) |
| `deepseek-v4-pro` | DeepSeek | High | High | High | High | High | High | [DeepSeek Docs](https://api-docs.deepseek.com/quick_start/pricing) |
| `gemini-3.1-pro` | Google Gemini | High | High | High | High | High | High | [Gemini Models](https://ai.google.dev/gemini-api/docs/models) |
| `gpt-5.4-mini` | OpenAI | High | High | High | High | High | Standard | [OpenAI Models](https://developers.openai.com/api/docs/models) |
| `mistral-large-4` | Mistral | High | High | High | High | High | Standard | [Mistral Pricing](https://docs.mistral.ai/inference/pricing) |
| `mistral-medium-3.5` | Mistral | High | High | High | Standard | High | Standard | [Mistral Pricing](https://docs.mistral.ai/inference/pricing) |
| `gemini-3.6-flash` | Google Gemini | Standard | High | High | Standard | Standard | Standard | [Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| `meta-llama/Llama-3.3-70B-Instruct` | Together AI | Standard | High | High | Standard | Standard | Basic | [Together Pricing](https://www.together.ai/pricing) |
| `claude-haiku-4-5` | Anthropic | Standard | Standard | Standard | Standard | Standard | Basic | [Anthropic Models](https://platform.claude.com/docs/en/about-claude/models/overview) |
| `gemini-3.5-flash-lite` | Google Gemini | Standard | Standard | Standard | Standard | Standard | Basic | [Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| `deepseek-flash` | DeepSeek | Standard | Standard | Standard | Standard | Standard | Basic | [DeepSeek Docs](https://api-docs.deepseek.com/quick_start/pricing) |
| `MiniMaxAI/MiniMax-M3.1` | Together AI | Standard | Standard | Standard | Standard | Standard | Basic | [Together Pricing](https://www.together.ai/pricing) |
| `mistral-small-4` | Mistral | Standard | Standard | Standard | Standard | Standard | Basic | [Mistral Pricing](https://docs.mistral.ai/inference/pricing) |
| `Qwen/Qwen3.8-Flash` | Together AI | Standard | Standard | Standard | Standard | Standard | Basic | [Together Qwen](https://www.together.ai/models/qwen3-8-flash) |
| `gpt-5-nano` | OpenAI | Basic | Standard | Standard | Basic | Basic | Basic | [OpenAI Pricing](https://developers.openai.com/api/docs/pricing) |
| `meta-llama/Llama-3.1-8B-Instruct-Turbo` | Together AI | Basic | Standard | Basic | Basic | Basic | Basic | [Together Pricing](https://www.together.ai/pricing) |

## Routing Split Assumptions (Easy-Tier Routing Lever)

Used in `getRoutingAssumption()` inside `src/lib/modelSuitability.ts` strictly when the target model is not already the cheapest eligible model:

- **Classification / Extraction — 70%**: Deterministic labels and schema extraction rarely require frontier reasoning.
- **Summarization — 50%**: Single-document digests generally succeed on small tiers; cross-doc synthesis stays on primary.
- **Chat / Conversation — 45%**: FAQs, greetings, and lookup intents route cheaply; ambiguous turns escalate.
- **RAG / Q&A — 40%**: High-confidence direct retrieval hits route down; multi-source synthesis stays primary.
- **Code Generation — 25%**: Boilerplate and formatting route down; complex refactors stay frontier.
- **Agentic / Multi-step — 20%**: Conservative because early routing mistakes compound across tool calls.

## Where Judgment Was Used

1. **No single public leaderboard covers all 6 task types on identical prompts.** Instead of fabricating composite benchmark scores, we grouped models conservatively by provider tier documentation and downgraded smaller/open-weight tiers on **Agentic / Multi-step** where tool-call recovery errors compound fastest.
2. **Gemini 3.6 Flash introductory pricing expires 2026-12-31.** We list the current published rate and note the scheduled step-up in `modelSuitability.ts` so engineers don't assume introductory economics last forever.
3. **Mistral Large 4 vs. Medium 3.5.** Mistral prices Medium 3.5 higher than Large 4 in the current schedule ($1.50/$7.50 vs. $0.70/$2.10); we reflect actual API rates rather than inverting them.
4. **Always eval before migrating.** Public tiers narrow the candidate set; every recommendation includes a trade-off note reminding teams to spot-check 50–100 real prompts before cutting over.
