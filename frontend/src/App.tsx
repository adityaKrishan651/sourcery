import { useCallback, useMemo, useRef, useState } from "react";
import { analyze, ApiError, sendFeedback } from "./api/client";
import type { AnalyzeResponse, FeedbackVerdict, Sentence } from "./api/types";
import DocumentView from "./components/DocumentView";
import HealthBadge from "./components/HealthBadge";
import InputPanel from "./components/InputPanel";
import type { FeedbackState } from "./components/RecommendationCard";
import RecommendationsPanel from "./components/RecommendationsPanel";

// Same sentence the repo's scripts/seed_mock.py sends.
const SAMPLE_TEXT = "Transformer models have transformed NLP. We extend prior work on sparse attention.";

// Flip to false once /analyze runs the real pipeline.
const BACKEND_IS_MOCK = true;

export default function App() {
  const [text, setText] = useState("");
  const [threshold, setThreshold] = useState(0.5);
  const [maxRecs, setMaxRecs] = useState(5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, FeedbackState>>({});

  const inflight = useRef<AbortController | null>(null);

  const runAnalyze = useCallback(async () => {
    if (text.trim().length === 0) return;
    inflight.current?.abort();
    const ctrl = new AbortController();
    inflight.current = ctrl;

    setLoading(true);
    setError(null);
    try {
      const res = await analyze(
        { text, threshold, max_recommendations: maxRecs },
        ctrl.signal,
      );
      setResult(res);
      setFeedback({});
      const first = res.paragraphs.flatMap((p) => p.sentences).find((s) => s.needs_citation);
      setSelectedId(first?.id ?? null);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof ApiError ? e.message : "Something went wrong.");
    } finally {
      if (inflight.current === ctrl) setLoading(false);
    }
  }, [text, threshold, maxRecs]);

  const selected: Sentence | null = useMemo(() => {
    if (!result || !selectedId) return null;
    return result.paragraphs.flatMap((p) => p.sentences).find((s) => s.id === selectedId) ?? null;
  }, [result, selectedId]);

  const feedbackKey = useCallback(
    (paperId: string) => `${result?.request_id}|${selectedId}|${paperId}`,
    [result, selectedId],
  );

  const onFeedback = useCallback(
    async (paperId: string, verdict: FeedbackVerdict) => {
      if (!result || !selectedId) return;
      const key = feedbackKey(paperId);
      setFeedback((f) => ({ ...f, [key]: { status: "sending", verdict } }));
      try {
        await sendFeedback({
          request_id: result.request_id,
          sentence_id: selectedId,
          paper_id: paperId,
          verdict,
        });
        setFeedback((f) => ({ ...f, [key]: { status: "sent", verdict } }));
      } catch (e) {
        const message = e instanceof ApiError ? e.message : "Unknown error";
        setFeedback((f) => ({ ...f, [key]: { status: "error", verdict, message } }));
      }
    },
    [result, selectedId, feedbackKey],
  );

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>Sourcery</h1>
          <p className="muted">Find the right papers to cite, sentence by sentence.</p>
        </div>
        <HealthBadge />
      </header>

      {BACKEND_IS_MOCK && (
        <div className="notice" role="note">
          The backend is currently a <strong>mock</strong>: <code>/analyze</code> returns the same
          fixed example no matter what you submit.
        </div>
      )}

      <InputPanel
        text={text}
        onText={setText}
        threshold={threshold}
        onThreshold={setThreshold}
        maxRecs={maxRecs}
        onMaxRecs={setMaxRecs}
        onAnalyze={runAnalyze}
        onSample={() => setText(SAMPLE_TEXT)}
        loading={loading}
      />

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      {result && (
        <main className="results">
          <DocumentView result={result} selectedId={selectedId} onSelect={setSelectedId} />
          <RecommendationsPanel
            sentence={selected}
            feedback={feedback}
            feedbackKey={feedbackKey}
            onFeedback={onFeedback}
          />
        </main>
      )}

      <footer className="muted tiny">
        Sourcery · Phase 1 baseline (no LLM). Recommendations are suggestions — verify before citing.
      </footer>
    </div>
  );
}
