import { useState } from "react";
import type { FeedbackVerdict, Recommendation } from "../api/types";
import { citeCommand, formatAuthors, formatScore } from "../lib/format";
import { copyText } from "../lib/clipboard";

export type FeedbackState =
  | { status: "sending"; verdict: FeedbackVerdict }
  | { status: "sent"; verdict: FeedbackVerdict }
  | { status: "error"; verdict: FeedbackVerdict; message: string };

interface Props {
  rec: Recommendation;
  feedback: FeedbackState | undefined;
  onFeedback: (verdict: FeedbackVerdict) => void;
}

export default function RecommendationCard({ rec, feedback, onFeedback }: Props) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(kind: "bibtex" | "cite", value: string) {
    const ok = await copyText(value);
    setCopied(ok ? kind : "failed");
    window.setTimeout(() => setCopied(null), 1500);
  }

  const meta = [rec.year, rec.venue].filter((x) => x !== null && x !== "").join(" · ");
  const sending = feedback?.status === "sending";
  const voted = feedback && feedback.status !== "error" ? feedback.verdict : null;

  return (
    <article className="rec">
      <header>
        <h3>
          {rec.url ? (
            <a href={rec.url} target="_blank" rel="noopener noreferrer">
              {rec.title}
            </a>
          ) : (
            rec.title
          )}
        </h3>
        {rec.already_cited && (
          <span
            className="badge ok"
            title={
              rec.bib_match_confidence === "fuzzy"
                ? "Matched by normalized title (fuzzy)"
                : "Matched by DOI / arXiv ID (exact)"
            }
          >
            already in your .bib
            {rec.bib_match_confidence ? ` (${rec.bib_match_confidence})` : ""}
          </span>
        )}
      </header>

      <p className="muted small">
        {formatAuthors(rec.authors)}
        {meta && ` — ${meta}`}
      </p>
      <p className="muted tiny">
        {rec.paper_id} · relevance {formatScore(rec.score)}
      </p>

      {rec.evidence.length > 0 && (
        <ul className="evidence">
          {rec.evidence.map((ev, i) => (
            <li key={i}>
              <q>{ev.text}</q>
              <span className="muted tiny"> similarity {formatScore(ev.score)}</span>
            </li>
          ))}
        </ul>
      )}

      {rec.abstract && (
        <details>
          <summary>Abstract</summary>
          <p className="small">{rec.abstract}</p>
        </details>
      )}

      <div className="actions">
        <button type="button" onClick={() => copy("bibtex", rec.bibtex)}>
          {copied === "bibtex" ? "Copied ✓" : "Copy BibTeX"}
        </button>
        <button type="button" onClick={() => copy("cite", citeCommand(rec.cite_key))}>
          {copied === "cite" ? "Copied ✓" : "Copy \\cite"}
        </button>
        {rec.url && (
          <a className="btn" href={rec.url} target="_blank" rel="noopener noreferrer">
            Open paper ↗
          </a>
        )}

        <span className="spacer" />

        <button
          type="button"
          className={voted === "relevant" ? "vote active" : "vote"}
          disabled={sending}
          aria-pressed={voted === "relevant"}
          aria-label="Mark as relevant"
          title="Relevant"
          onClick={() => onFeedback("relevant")}
        >
          👍
        </button>
        <button
          type="button"
          className={voted === "not_relevant" ? "vote active" : "vote"}
          disabled={sending}
          aria-pressed={voted === "not_relevant"}
          aria-label="Mark as not relevant"
          title="Not relevant"
          onClick={() => onFeedback("not_relevant")}
        >
          👎
        </button>
      </div>

      {copied === "failed" && (
        <p className="error small" role="alert">
          Couldn’t copy to the clipboard.
        </p>
      )}
      {feedback?.status === "sent" && <p className="muted tiny">Thanks — feedback recorded.</p>}
      {feedback?.status === "error" && (
        <p className="error small" role="alert">
          Feedback failed: {feedback.message}
        </p>
      )}
    </article>
  );
}
