import type { VerdictResult } from "../types";
import "../assets/ScoreCircle.css";


interface ScoreCircleProps {
  score: number;
  verdict: VerdictResult["verdict"];
}

export default function ScoreCircle({ score, verdict }: ScoreCircleProps) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  // الإزاحة الكاملة تعني حلقة فارغة؛ وتنقص الإزاحة كلما كبرت الدرجة.
  const offset = circumference * (1 - score / 100);
  return (
    <svg
      className={`score-circle ${verdict}`}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Risk score ${score} out of 100`}
    >
      <circle className="track" cx="60" cy="60" r={r} />
      <circle
        className="value"
        cx="60"
        cy="60"
        r={r}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
      <text className="score-number" x="60" y="60">
        {score}
      </text>
      <text className="score-caption" x="60" y="79">
        / 100
      </text>
    </svg>
  );
}
