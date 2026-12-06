import type { VerdictResult } from "../types";
import { VERDICT_META } from "../verdictMeta";
import ScoreCircle from "./ScoreCircle";
import CheckCard from "./CheckCard";
import AdviceBox from "./AdviceBox";
import "../assets/ResultPanel.css";

export default function ResultPanel({ result }: { result: VerdictResult }) {
  const meta = VERDICT_META[result.verdict];
  return (
    <section className="panel result-panel">
      <div className="result-summary">
        <ScoreCircle score={result.score} verdict={result.verdict} />
        <div className="result-info">
          <span className={`verdict-pill ${result.verdict}`}>{meta.label}</span>
          <p className="confidence-line">
            {result.aiUsed ? (
              <>
                Confidence: <strong>{result.confidence}%</strong> — agreement
                between the rules engine and the AI layer.
              </>
            ) : (
              <>Rules engine only — the AI layer is unavailable.</>
            )}
          </p>
          {result.reasons.length > 0 && (
            <>
              <h2>Why this verdict</h2>
              <ul className="reasons">
                {result.reasons.map((reason, i) => (
                  <li key={i}>{reason}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <h2>Signal checks</h2>
      <div className="checks-grid">
        {result.checks.map((check) => (
          <CheckCard key={check.id} check={check} />
        ))}
      </div>

      <AdviceBox verdict={result.verdict} />
    </section>
  );
}
