
interface EmailFormProps {
  email: string;
  loading: boolean;
  error: string | null;
  onEmailChange: (value: string) => void;
  onCheck: () => void;
}

export default function EmailForm({
  email,
  loading,
  error,
  onEmailChange,
  onCheck,
}: EmailFormProps) {
  return (
    <section className="panel">
      <label className="field-label" htmlFor="email-input">
        Email text
      </label>
      <textarea
        id="email-input"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
        placeholder="Paste the full suspicious email here..."
        rows={9}
      />
      <div className="actions">
        <button
          className="check-btn"
          onClick={onCheck}
          disabled={loading || email.trim() === ""}
        >
          {loading ? "Checking..." : "Check email"}
        </button>
        <span className="hint">
          Tip: sample emails live in the project's samples/ folder.
        </span>
      </div>
      {error && <div className="error-box">{error}</div>}
    </section>
  );
}
