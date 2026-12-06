import type { VerdictResult } from "../types";
import { VERDICT_META } from "../verdictMeta";
import "../assets/AdviceBox.css";


export default function AdviceBox({
  verdict,
}: {
  verdict: VerdictResult["verdict"];
}) {
  return (
    <div className={`advice ${verdict}`}>
      <h2>What to do now?</h2>
      <ul>
        {VERDICT_META[verdict].advice.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
