import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "Confidence & Hallucination Triage API",
    version: "1.0.0",
    endpoints: [
      {
        method: "POST",
        path: "/api/analyze",
        description: "Analyse a single text for hallucination risk. Returns confidence score, risk level, hedge phrases, absolute claims, and per-flag breakdown.",
      },
      {
        method: "POST",
        path: "/api/batch",
        description: "Analyse up to 20 texts in a single request.",
      },
    ],
    flag_types: [
      "hedge",
      "overconfidence",
      "vague_citation",
      "temporal_claim",
      "numeric_precision",
      "authority_claim",
      "universal_claim",
    ],
    risk_levels: ["low", "medium", "high", "critical"],
    timestamp: new Date().toISOString(),
  });
}
