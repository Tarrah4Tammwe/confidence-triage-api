# Confidence & Hallucination Triage API

Analyses AI-generated (or any) text for hallucination risk signals. Zero external dependencies — pure pattern matching and scoring logic.

## Endpoints

### POST /api/analyze
**Request:** `{ "text": "Studies show this is definitely the best approach." }`

**Response:**
```json
{
  "confidence_score": 0.61,
  "risk_level": "medium",
  "hallucination_risk": 0.39,
  "hedge_phrases": [],
  "absolute_claims": ["definitely"],
  "uncertainty_signals": 0,
  "overconfidence_signals": 1,
  "fabrication_risk_factors": ["Vague or unattributed citations", "Overconfident absolute claims"],
  "recommendation": "Some uncertainty markers or unverified claims detected. Recommend spot-checking key facts before use.",
  "flags": [
    { "type": "vague_citation", "severity": "medium", "matched_text": "Studies show", "explanation": "Unnamed source" },
    { "type": "overconfidence", "severity": "medium", "matched_text": "definitely", "explanation": "Absolute certainty" }
  ],
  "processed_at": "2026-06-11T12:00:00.000Z"
}
```

### POST /api/batch
Analyse up to 20 texts in one request.
`{ "texts": ["text one...", "text two..."] }`

### GET /api/health
Service status, flag types, risk level reference.

## Risk Levels
| Level | Hallucination Risk | Meaning |
|---|---|---|
| low | 0.0–0.19 | Confident, grounded text |
| medium | 0.2–0.39 | Some unverified claims |
| high | 0.4–0.64 | Multiple risk signals, verify before use |
| critical | 0.65–1.0 | High-density risk, manual review required |

## Flag Types
- `hedge` — uncertainty language (I think, probably, may be wrong)
- `overconfidence` — absolute claims (definitely, always, proven)
- `vague_citation` — unnamed sources (studies show, experts say)
- `temporal_claim` — time-sensitive content (currently, latest, as of 2024)
- `numeric_precision` — specific numbers LLMs commonly fabricate
- `authority_claim` — named institutions cited without link
- `universal_claim` — everyone, never, all, none

## Pricing (RapidAPI)
| Plan | Requests/month | Price |
|---|---|---|
| Free | 100 | $0 |
| Basic | 10,000 | $9 |
| Pro | 100,000 | $29 |
| Ultra | 500,000 | $79 |
