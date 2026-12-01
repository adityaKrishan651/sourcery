interface Props {
  text: string;
  onText: (v: string) => void;
  threshold: number;
  onThreshold: (v: number) => void;
  maxRecs: number;
  onMaxRecs: (v: number) => void;
  onAnalyze: () => void;
  onSample: () => void;
  loading: boolean;
}

// Backend limit: AnalyzeRequest.text max_length = 1_048_576 (docs: "max 1 MB").
export const MAX_CHARS = 1_048_576;

export default function InputPanel(p: Props) {
  const empty = p.text.trim().length === 0;

  return (
    <section className="card input-panel" aria-labelledby="input-h">
      <h2 id="input-h">1. Your text</h2>

      <label htmlFor="text-in" className="sr-only">
        Paste your paragraphs
      </label>
      <textarea
        id="text-in"
        value={p.text}
        maxLength={MAX_CHARS}
        placeholder="Paste plain-text paragraphs here. Separate paragraphs with a blank line."
        onChange={(e) => p.onText(e.target.value)}
        rows={8}
      />

      <div className="row between muted small">
        <span>
          {p.text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
        </span>
        <button type="button" className="link" onClick={p.onSample} disabled={p.loading}>
          Use sample text
        </button>
      </div>

      <div className="controls">
        <label>
          <span>
            Citation threshold: <strong>{p.threshold.toFixed(2)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={p.threshold}
            onChange={(e) => p.onThreshold(Number(e.target.value))}
          />
        </label>

        <label>
          <span>Max recommendations per sentence</span>
          <input
            type="number"
            min={1}
            max={10}
            value={p.maxRecs}
            onChange={(e) => {
              const n = Math.round(Number(e.target.value));
              if (Number.isFinite(n)) p.onMaxRecs(Math.min(10, Math.max(1, n)));
            }}
          />
        </label>
      </div>

      <div className="row between">
        <button
          type="button"
          className="primary"
          onClick={p.onAnalyze}
          disabled={empty || p.loading}
        >
          {p.loading ? "Analyzing…" : "Analyze"}
        </button>
      </div>

      <p className="muted small">
        Uploading <code>.tex</code> / <code>.bib</code> files isn’t available yet — the backend
        currently accepts pasted text only. Your text is sent to the server for analysis.
      </p>
    </section>
  );
}
