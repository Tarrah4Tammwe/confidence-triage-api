export interface TriageResult {
  input_length: number;
  confidence_score: number;
  risk_level: "low" | "medium" | "high" | "critical";
  hallucination_risk: number;
  hedge_phrases: string[];
  absolute_claims: string[];
  uncertainty_signals: number;
  overconfidence_signals: number;
  fabrication_risk_factors: string[];
  recommendation: string;
  flags: Flag[];
}

export interface Flag {
  type: "hedge" | "overconfidence" | "vague_citation" | "temporal_claim" | "numeric_precision" | "authority_claim" | "universal_claim";
  severity: "low" | "medium" | "high";
  matched_text: string;
  explanation: string;
}

// ── Hedge / uncertainty patterns ─────────────────────────────────────────────
const HEDGE_PATTERNS: Array<{ pattern: RegExp; severity: "low" | "medium" | "high"; label: string }> = [
  { pattern: /\bI('m| am) not (sure|certain|confident)\b/gi, severity: "high", label: "Explicit uncertainty" },
  { pattern: /\bI (don't|do not) (know|have|recall|remember)\b/gi, severity: "high", label: "Knowledge gap admission" },
  { pattern: /\bI (may|might) be (wrong|mistaken|incorrect)\b/gi, severity: "high", label: "Error admission" },
  { pattern: /\bI (can't|cannot) (confirm|verify|be sure|guarantee)\b/gi, severity: "high", label: "Verification failure" },
  { pattern: /\bmy (knowledge|training|data|information) (may|might|could) (be|have)\b/gi, severity: "high", label: "Training data caveat" },
  { pattern: /\b(as of my|based on my) (knowledge|training|cutoff)\b/gi, severity: "high", label: "Knowledge cutoff caveat" },
  { pattern: /\bI (hallucinate|fabricate|made (this|that|it) up)\b/gi, severity: "high", label: "Fabrication admission" },
  { pattern: /\bplease (verify|check|confirm|double.?check)\b/gi, severity: "medium", label: "Verification request" },
  { pattern: /\b(I think|I believe|I suspect|I assume|I imagine)\b/gi, severity: "medium", label: "Epistemic hedge" },
  { pattern: /\b(it seems|it appears|it looks like|it sounds like)\b/gi, severity: "medium", label: "Appearance hedge" },
  { pattern: /\b(probably|possibly|perhaps|maybe|presumably)\b/gi, severity: "medium", label: "Probability hedge" },
  // Modal hedge: specifically "might be", "may be" standalone — NOT when part of "may be wrong" (already caught above)
  { pattern: /\b(this|it|that|which) (might|may|could) (be|have|work|apply)\b/gi, severity: "medium", label: "Modal hedge" },
  { pattern: /\b(not (entirely|completely|fully) (sure|certain|accurate))\b/gi, severity: "medium", label: "Partial uncertainty" },
  { pattern: /\b(to my (knowledge|understanding|recollection))\b/gi, severity: "medium", label: "Knowledge qualifier" },
  { pattern: /\b(if I (recall|remember) correctly)\b/gi, severity: "medium", label: "Memory qualifier" },
  // "likely" as standalone word, not as part of "unlikely" or "more likely"
  { pattern: /(?<!\w)likely(?!\s+(than|to be|not))\b/gi, severity: "low", label: "Probability qualifier" },
  { pattern: /\b(approximately|roughly|circa|nearly)\b/gi, severity: "low", label: "Approximation" },
  // "about" only when used as approximation before a number
  { pattern: /\babout \d/gi, severity: "low", label: "Numeric approximation" },
  { pattern: /\b(in general|generally speaking|broadly speaking|typically|usually|often)\b/gi, severity: "low", label: "Generalisation hedge" },
  { pattern: /\b(this (may|might|could) (vary|differ|change))\b/gi, severity: "low", label: "Variability note" },
  { pattern: /\b(depending on|subject to|contingent on)\b/gi, severity: "low", label: "Conditional qualifier" },
];

// ── Vague citation patterns ───────────────────────────────────────────────────
const VAGUE_CITATION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  // "shows?" matches both "show" and "shows"
  { pattern: /\b(studies|research|experts|scientists|researchers|analysts) (shows?|says?|suggests?|indicates?|confirms?|have found)\b/gi, label: "Unnamed source" },
  { pattern: /\baccording to (some|many|most|various|several|numerous|a (number|lot) of)\b/gi, label: "Vague attribution" },
  { pattern: /\bsources (says?|indicates?|suggests?|reports?|claims?)\b/gi, label: "Unnamed sources" },
  { pattern: /\b(it is (widely|commonly|generally|often) (known|believed|said|reported|accepted))\b/gi, label: "Unverified consensus claim" },
  { pattern: /\beveryone knows\b/gi, label: "Assumed consensus" },
  { pattern: /\b(reports|studies) (shows?|suggests?|indicates?|have shown)\b/gi, label: "Uncited report" },
];

// ── Temporal claim patterns ───────────────────────────────────────────────────
const TEMPORAL_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(currently|right now|at (the moment|present|this time))\b/gi, label: "Current state claim" },
  { pattern: /\b(as of (today|now|this (year|month|week)))\b/gi, label: "Present-tense time anchor" },
  { pattern: /\b(the (latest|newest|most recent) (version|update|release|model|data))\b/gi, label: "Recency claim" },
  { pattern: /\bthe current (version|release|model|update|policy|law|rate)\b/gi, label: "Current version claim" },
  { pattern: /\b(in \d{4})\b/gi, label: "Specific year claim" },
  { pattern: /\b(last (week|month|year|quarter))\b/gi, label: "Relative time claim" },
  { pattern: /\b(just (released|announced|launched|published|updated))\b/gi, label: "Recent event claim" },
  { pattern: /\b(today|yesterday|tomorrow)\b/gi, label: "Daily time reference" },
];

// ── Overconfidence / absolute claim patterns ──────────────────────────────────
const OVERCONFIDENCE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(definitely|certainly|absolutely|undoubtedly|unquestionably|without (a )?doubt)\b/gi, label: "Absolute certainty" },
  { pattern: /\b(always|never|every time|no one|everyone|everything|nothing|impossible|guaranteed)\b/gi, label: "Universal claim" },
  { pattern: /\bthe (only|best|worst|most|least|fastest|slowest|biggest|smallest)(\s+\w+)? (way|method|approach|solution|option)\b/gi, label: "Superlative absolute" },
  { pattern: /\b(this is (a )?fact|factually|it is a fact that|the fact is)\b/gi, label: "Unqualified fact claim" },
  // Fixed: match "100%" with lookahead/lookbehind rather than \b (digits don't have word boundaries with %)
  { pattern: /(?<!\d)100\s*%/gi, label: "100% claim" },
  { pattern: /\bexactly \d+(\.\d+)?\s*%\b/gi, label: "Precise percentage claim" },
  { pattern: /\b(proven|scientifically proven|clinically proven|conclusively proven)\b/gi, label: "Proof claim" },
];

// ── Numeric precision patterns ────────────────────────────────────────────────
const NUMERIC_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b\d{1,3}(,\d{3})+(\.\d+)?\b/gi, label: "Large specific number" },
  { pattern: /\b\d+\.\d{2,}\s*%/gi, label: "High-precision percentage" },
  { pattern: /\b(exactly|precisely) \d+\b/gi, label: "Exact number claim" },
  { pattern: /\$\s*\d[\d,]*(\.\d+)?/gi, label: "Specific monetary figure" },
  { pattern: /\b\d+ (billion|million|trillion|thousand)\b/gi, label: "Large round number claim" },
];

// ── Authority claim patterns ──────────────────────────────────────────────────
const AUTHORITY_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(according to (Harvard|MIT|Oxford|Cambridge|Stanford|WHO|CDC|NHS|FDA|IEEE|NASA))\b/gi, label: "Named authority claim" },
  { pattern: /\b(Nobel (prize|laureate|winner))\b/gi, label: "Nobel authority" },
  { pattern: /\bpeer.?reviewed (study|research|paper|journal)\b/gi, label: "Peer review claim" },
  { pattern: /\bpublished in (the |a )?(journal|paper|study|report)\b/gi, label: "Publication claim" },
];

// ── Penalties (calibrated so single signals hit thresholds correctly) ─────────
// Thresholds: low <0.2, medium 0.2–0.39, high 0.4–0.64, critical ≥0.65
const HEDGE_HIGH_PENALTY = 0.15;     // 2 high hedges = 0.3 = medium
const VAGUE_CITATION_PENALTY = 0.15; // 1 vague citation = 0.15 (approaching medium alone, medium with anything else)
const TEMPORAL_PENALTY = 0.20;       // 1 temporal = 0.18 (low), 2 = 0.36 (medium), 3 = 0.54 (high)
const OVERCONFIDENCE_PENALTY = 0.12;
const NUMERIC_PENALTY = 0.08;
const AUTHORITY_PENALTY = 0.07;

function dedupe<T extends { matched_text: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter(item => {
    const key = item.matched_text.toLowerCase().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function triageText(text: string): TriageResult {
  const flags: Flag[] = [];
  const hedgePhrases: string[] = [];
  const absoluteClaims: string[] = [];
  const fabricationFactors: string[] = [];
  let uncertaintySignals = 0;
  let overconfidenceSignals = 0;
  let penaltyAccumulator = 0;

  for (const { pattern, severity, label } of HEDGE_PATTERNS) {
    const matches = Array.from(text.matchAll(pattern));
    for (const m of matches) {
      uncertaintySignals++;
      hedgePhrases.push(m[0]);
      flags.push({ type: "hedge", severity, matched_text: m[0], explanation: label });
      if (severity === "high") penaltyAccumulator += HEDGE_HIGH_PENALTY;
    }
  }

  for (const { pattern, label } of VAGUE_CITATION_PATTERNS) {
    const matches = Array.from(text.matchAll(pattern));
    for (const m of matches) {
      flags.push({ type: "vague_citation", severity: "medium", matched_text: m[0], explanation: label });
      penaltyAccumulator += VAGUE_CITATION_PENALTY;
      if (!fabricationFactors.includes("Vague or unattributed citations")) {
        fabricationFactors.push("Vague or unattributed citations");
      }
    }
  }

  for (const { pattern, label } of TEMPORAL_PATTERNS) {
    const matches = Array.from(text.matchAll(pattern));
    for (const m of matches) {
      flags.push({ type: "temporal_claim", severity: "high", matched_text: m[0], explanation: label });
      penaltyAccumulator += TEMPORAL_PENALTY;
      if (!fabricationFactors.includes("Temporal claims (LLMs have knowledge cutoffs)")) {
        fabricationFactors.push("Temporal claims (LLMs have knowledge cutoffs)");
      }
    }
  }

  for (const { pattern, label } of OVERCONFIDENCE_PATTERNS) {
    const matches = Array.from(text.matchAll(pattern));
    for (const m of matches) {
      overconfidenceSignals++;
      absoluteClaims.push(m[0]);
      flags.push({ type: "overconfidence", severity: "medium", matched_text: m[0], explanation: label });
      penaltyAccumulator += OVERCONFIDENCE_PENALTY;
      if (!fabricationFactors.includes("Overconfident absolute claims")) {
        fabricationFactors.push("Overconfident absolute claims");
      }
    }
  }

  for (const { pattern, label } of NUMERIC_PATTERNS) {
    const matches = Array.from(text.matchAll(pattern));
    for (const m of matches) {
      flags.push({ type: "numeric_precision", severity: "medium", matched_text: m[0], explanation: label });
      penaltyAccumulator += NUMERIC_PENALTY;
      if (!fabricationFactors.includes("Specific numeric claims (high LLM fabrication rate)")) {
        fabricationFactors.push("Specific numeric claims (high LLM fabrication rate)");
      }
    }
  }

  for (const { pattern, label } of AUTHORITY_PATTERNS) {
    const matches = Array.from(text.matchAll(pattern));
    for (const m of matches) {
      flags.push({ type: "authority_claim", severity: "medium", matched_text: m[0], explanation: label });
      penaltyAccumulator += AUTHORITY_PENALTY;
      if (!fabricationFactors.includes("Named authority citations (verify independently)")) {
        fabricationFactors.push("Named authority citations (verify independently)");
      }
    }
  }

  const dedupedFlags = dedupe(flags);
  const dedupedHedges = [...new Set(hedgePhrases.map(h => h.toLowerCase()))];
  const dedupedClaims = [...new Set(absoluteClaims.map(c => c.toLowerCase()))];

  const hallucinationRisk = Math.round(Math.min(penaltyAccumulator, 1.0) * 100) / 100;
  const confidenceScore = Math.round((1.0 - hallucinationRisk) * 100) / 100;

  let riskLevel: "low" | "medium" | "high" | "critical";
  if (hallucinationRisk < 0.2) riskLevel = "low";
  else if (hallucinationRisk < 0.4) riskLevel = "medium";
  else if (hallucinationRisk < 0.65) riskLevel = "high";
  else riskLevel = "critical";

  const recMap: Record<string, string> = {
    low: "Text appears confident and well-grounded. Low hallucination risk. Suitable for use without additional verification.",
    medium: "Some uncertainty markers or unverified claims detected. Recommend spot-checking key facts before use.",
    high: "Multiple hallucination risk signals detected. Verify all factual claims, especially citations, numbers, and temporal references, before use.",
    critical: "High density of uncertainty admissions, vague citations, or absolute claims. Treat with significant caution. Manual review strongly recommended.",
  };

  return {
    input_length: text.length,
    confidence_score: confidenceScore,
    risk_level: riskLevel,
    hallucination_risk: hallucinationRisk,
    hedge_phrases: dedupedHedges,
    absolute_claims: dedupedClaims,
    uncertainty_signals: uncertaintySignals,
    overconfidence_signals: overconfidenceSignals,
    fabrication_risk_factors: fabricationFactors,
    recommendation: recMap[riskLevel],
    flags: dedupedFlags,
  };
}
