
export default function Header() {
  return (
    <header className="app-header">
      <div className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z" />
          <path className="brand-check" d="M8.5 12l2.4 2.4L15.6 9.5" />
        </svg>
      </div>
      <div>
        <h1>Phishing Email Checker</h1>
        <p className="tagline">
          Paste a suspicious email and get a verdict from two layers:
          deterministic rules and AI.
        </p>
      </div>
    </header>
  );
}
