import type { Check } from "../types";
import "../assets/CheckCard.css";

export default function CheckCard({ check }: { check: Check }) {
  return (
    <article className={`check-card ${check.hit ? "hit" : "miss"}`}>
      <div className="check-head">
        <span className="check-label">{check.label}</span>
        <span className="check-points">
          {check.hit ? `+${check.points}` : `0 / ${check.max}`}
        </span>
      </div>
      <p className="check-detail">{check.hit ? check.detail : "Not detected"}</p>
    </article>
  );
}
