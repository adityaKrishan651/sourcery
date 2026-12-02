import type { AnalyzeResponse, Paragraph, Sentence } from "../api/types";
import { formatScore } from "../lib/format";

interface Props {
  result: AnalyzeResponse;
  selectedId: string | null;
  onSelect: (sentenceId: string) => void;
}

/**
 * Renders from each sentence's own `text`, in `start` order. It deliberately does
 * NOT slice the raw upload by offsets: the current mock backend ignores the input
 * and returns offsets that do not match its own text. Switch to offset-based
 * highlighting when the real pipeline lands (see changes.md).
 */
function sentenceClass(s: Sentence, selected: boolean): string {
  const k = ["sentence"];
  if (s.needs_citation) k.push("needs");
  else if (s.has_existing_citation) k.push("cited");
  if (selected) k.push("selected");
  return k.join(" ");
}

function sentenceTitle(s: Sentence): string {
  if (s.has_existing_citation) return "Already has a citation";
  if (s.needs_citation) {
    return s.citation_score !== null
      ? `Needs a citation (score ${formatScore(s.citation_score)})`
      : "Needs a citation";
  }
  return s.citation_score !== null
    ? `No citation needed (score ${formatScore(s.citation_score)})`
    : "No citation needed";
}

function ParagraphBlock({
  para,
  selectedId,
  onSelect,
}: {
  para: Paragraph;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const sentences = [...para.sentences].sort((a, b) => a.start - b.start);

  return (
    <p className="paragraph" data-paragraph-id={para.id}>
      {para.error && (
        <span className="para-error" role="alert">
          This paragraph couldn’t be processed: {para.error}
        </span>
      )}
      {sentences.length === 0 ? (
        <span className="plain">{para.text}</span>
      ) : (
        sentences.map((s, i) => (
          <span key={s.id}>
            <button
              type="button"
              className={sentenceClass(s, s.id === selectedId)}
              onClick={() => onSelect(s.id)}
              aria-pressed={s.id === selectedId}
              title={sentenceTitle(s)}
            >
              {s.text}
            </button>
            {i < sentences.length - 1 ? " " : ""}
          </span>
        ))
      )}
    </p>
  );
}

export default function DocumentView({ result, selectedId, onSelect }: Props) {
  const sentences = result.paragraphs.flatMap((p) => p.sentences);
  const flagged = sentences.filter((s) => s.needs_citation).length;
  const b = result.bib_stats;

  return (
    <section className="card" aria-labelledby="doc-h">
      <div className="row between">
        <h2 id="doc-h">2. Document</h2>
        <span className="badge" title="Detected input type">
          {result.input_type}
        </span>
      </div>

      <p className="muted small">
        {result.paragraphs.length} paragraph{result.paragraphs.length === 1 ? "" : "s"} ·{" "}
        {sentences.length} sentence{sentences.length === 1 ? "" : "s"} ·{" "}
        <strong>{flagged}</strong> need{flagged === 1 ? "s" : ""} a citation
        {b.total_entries > 0 &&
          ` · .bib: ${b.matched_exact} exact, ${b.matched_fuzzy} fuzzy, ${b.unmatched} unmatched of ${b.total_entries}`}
      </p>

      <div className="legend small">
        <span className="sentence needs">needs citation</span>
        <span className="sentence cited">already cited</span>
        <span className="sentence">no citation needed</span>
      </div>

      {result.parse_warnings.length > 0 && (
        <div className="warnings" role="status">
          <strong>Parse warnings</strong>
          <ul>
            {result.parse_warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {result.paragraphs.length === 0 ? (
        <p className="muted">The backend returned no paragraphs.</p>
      ) : (
        <div className="document">
          {result.paragraphs.map((p) => (
            <ParagraphBlock key={p.id} para={p} selectedId={selectedId} onSelect={onSelect} />
          ))}
        </div>
      )}

      <p className="muted tiny" title={result.request_id}>
        Request {result.request_id.slice(0, 8)}…
      </p>
    </section>
  );
}
