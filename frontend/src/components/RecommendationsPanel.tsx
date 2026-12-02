import type { FeedbackVerdict, Sentence } from "../api/types";
import { formatScore } from "../lib/format";
import RecommendationCard, { type FeedbackState } from "./RecommendationCard";

interface Props {
  sentence: Sentence | null;
  feedback: Record<string, FeedbackState>;
  feedbackKey: (paperId: string) => string;
  onFeedback: (paperId: string, verdict: FeedbackVerdict) => void;
}

export default function RecommendationsPanel({
  sentence,
  feedback,
  feedbackKey,
  onFeedback,
}: Props) {
  return (
    <aside className="card recs-panel" aria-labelledby="recs-h">
      <h2 id="recs-h">3. Recommendations</h2>

      {!sentence ? (
        <p className="muted">Select a sentence in the document to see its recommendations.</p>
      ) : (
        <>
          <blockquote className="selected-sentence">{sentence.text}</blockquote>

          {sentence.has_existing_citation ? (
            <p className="muted">This sentence already has a citation, so nothing is recommended.</p>
          ) : !sentence.needs_citation ? (
            <p className="muted">
              Not flagged as needing a citation
              {sentence.citation_score !== null &&
                ` (score ${formatScore(sentence.citation_score)})`}
              . Lower the threshold to flag more sentences.
            </p>
          ) : sentence.recommendations.length === 0 ? (
            <p className="muted">No recommendations were returned for this sentence.</p>
          ) : (
            <>
              {sentence.citation_score !== null && (
                <p className="muted small">
                  Citation score {formatScore(sentence.citation_score)} ·{" "}
                  {sentence.recommendations.length} recommendation
                  {sentence.recommendations.length === 1 ? "" : "s"}
                </p>
              )}
              {sentence.recommendations.map((rec) => (
                <RecommendationCard
                  key={rec.paper_id}
                  rec={rec}
                  feedback={feedback[feedbackKey(rec.paper_id)]}
                  onFeedback={(v) => onFeedback(rec.paper_id, v)}
                />
              ))}
            </>
          )}
        </>
      )}
    </aside>
  );
}
