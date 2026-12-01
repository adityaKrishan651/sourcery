// Mirrors backend/app/schemas.py (API schema v1, FROZEN).
// If the backend schema changes, amend docs/api_schema_v1.md first, then this file.

export type InputType = "text" | "tex";
export type MatchSource = "bm25" | "dense" | "rerank";
export type BibMatchConfidence = "exact" | "fuzzy";
export type EvidenceSource = "abstract";
export type FeedbackVerdict = "relevant" | "not_relevant";

export interface Evidence {
  text: string;
  score: number;
  source: EvidenceSource;
}

export interface Recommendation {
  paper_id: string;
  title: string;
  abstract: string | null;
  authors: string[];
  year: number | null;
  venue: string | null;
  doi: string | null;
  url: string | null;
  score: number; // reranker score, unbounded, NOT comparable across sentences
  match_source: MatchSource | null; // debug/eval only; never rendered
  already_cited: boolean;
  bib_match_confidence: BibMatchConfidence | null;
  evidence: Evidence[];
  bibtex: string;
  cite_key: string;
}

export interface Sentence {
  id: string; // p{i}s{j}
  text: string;
  start: number;
  end: number;
  has_existing_citation: boolean;
  needs_citation: boolean;
  citation_score: number | null;
  recommendations: Recommendation[];
}

export interface Paragraph {
  id: string; // p{i}
  text: string;
  start: number;
  end: number;
  sentences: Sentence[];
  error: string | null;
}

export interface BibStats {
  total_entries: number;
  matched_exact: number;
  matched_fuzzy: number;
  unmatched: number;
}

export interface AnalyzeResponse {
  request_id: string;
  input_type: InputType;
  paragraphs: Paragraph[];
  parse_warnings: string[];
  bib_stats: BibStats;
}

// Only what the backend's AnalyzeRequest accepts today: JSON with pasted text.
// (multipart `file` / `bib` are in the v1 spec but NOT implemented yet.)
export interface AnalyzeRequest {
  text: string;
  threshold: number; // 0-1, default 0.5
  max_recommendations: number; // 1-10, default 5
}

export interface FeedbackRequest {
  request_id: string;
  sentence_id: string;
  paper_id: string;
  verdict: FeedbackVerdict;
}

export interface FeedbackResponse {
  ok: boolean;
}

export interface HealthResponse {
  status: string;
}
