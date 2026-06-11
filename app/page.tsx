export default function Home() {
  return (
    <main className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center px-6 py-16">
      <div className="max-w-2xl w-full">
        <h1 className="text-4xl font-bold mb-4">Confidence & Hallucination Triage API</h1>
        <p className="text-gray-400 text-lg mb-10">
          Analyse AI-generated text for hallucination risk. Returns a confidence score, risk level,
          extracted hedge phrases, overconfident claims, and a per-flag breakdown across 7 signal types.
        </p>
        <div className="space-y-6">
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h2 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-3">POST /api/analyze</h2>
            <pre className="text-sm text-gray-300 overflow-x-auto">{`{ "text": "Studies show this is definitely the best approach." }`}</pre>
            <div className="mt-4 pt-4 border-t border-gray-800">
              <pre className="text-sm text-green-400 overflow-x-auto">{`{
  "confidence_score": 0.61,
  "risk_level": "medium",
  "hallucination_risk": 0.39,
  "hedge_phrases": [],
  "absolute_claims": ["definitely"],
  "uncertainty_signals": 0,
  "overconfidence_signals": 1,
  "fabrication_risk_factors": [
    "Vague or unattributed citations",
    "Overconfident absolute claims"
  ],
  "recommendation": "Some uncertainty markers or unverified claims detected...",
  "flags": [...]
}`}</pre>
            </div>
          </div>
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h2 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-3">POST /api/batch</h2>
            <p className="text-gray-400 text-sm">Analyse up to 20 texts in one request. Pass <code className="text-indigo-300">texts</code> as an array of strings.</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h2 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-3">GET /api/health</h2>
            <p className="text-gray-400 text-sm">Service status, flag types, and risk level reference.</p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <h2 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-3">Flag Types</h2>
            <ul className="text-sm text-gray-400 space-y-1">
              <li><span className="text-indigo-300">hedge</span> — uncertainty language (I think, probably, may be wrong)</li>
              <li><span className="text-indigo-300">overconfidence</span> — absolute claims (definitely, always, proven)</li>
              <li><span className="text-indigo-300">vague_citation</span> — unnamed sources (studies show, experts say)</li>
              <li><span className="text-indigo-300">temporal_claim</span> — time-sensitive content (currently, latest, as of 2024)</li>
              <li><span className="text-indigo-300">numeric_precision</span> — specific numbers LLMs commonly fabricate</li>
              <li><span className="text-indigo-300">authority_claim</span> — named institutions cited without link</li>
              <li><span className="text-indigo-300">universal_claim</span> — everyone, never, all, none</li>
            </ul>
          </div>
        </div>
        <p className="mt-10 text-gray-600 text-sm">Available on RapidAPI · APILayer · Zyla API Hub</p>
      </div>
    </main>
  );
}
