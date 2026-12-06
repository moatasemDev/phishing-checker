import { useState } from "react";
import type { VerdictResult } from "./types";
import { checkEmail } from "./api";
import Header from "./components/Header";
import EmailForm from "./components/EmailForm";
import ResultPanel from "./components/ResultPanel";
import "./assets/App.css";


export default function App() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<VerdictResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  async function handleCheck() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await checkEmail(email));
    } catch {
      setError(
        "Could not reach the analysis server. Make sure the Go backend is running on port 8080.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <Header />
      <EmailForm
        email={email}
        loading={loading}
        error={error}
        onEmailChange={setEmail}
        onCheck={handleCheck}
      />
      {result && <ResultPanel result={result} />}
 <footer className="app-footer">
  Email content is sent to the analysis server
  for processing. Review the privacy policy
  for information about data handling.
</footer>
    </div>
  );
}
