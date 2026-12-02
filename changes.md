# Changes

Every entry is phase-stamped as `[P<phase>·S<build step>.<n>]`, using the phases and
build order from `phase1_pipeline_final.md` (§1, §10).

| Stamp | Meaning |
|---|---|
| `P1·S1` | Phase 1, build step 1 — schema + mock `/analyze` *(already in repo before this change set)* |
| `P1·S2` | Phase 1, build step 2 — **frontend against the mock** *(this change set)* |
| `P1·S3` | Phase 1, build step 3 — LaTeX / `.bib` parsing *(backend; not part of this change set)* |
| `P1·S4` | Phase 1, build step 4 — real pipeline stages |
| `P1·S5` | Phase 1, build step 5 — feedback logging, packaging, sample inputs |
| `P2` | Phase 2 — `/explain`, RAG + LLM |

---

## 2026-12-01 — `P1·S2` Frontend against the current backend

**Rule applied:** the frontend is built strictly for what the backend does *today*.
No backend file was modified.

### Backend baseline this was built against (observed, unchanged)
- `POST /analyze` — **JSON only** (`text`, `threshold`, `max_recommendations`). Returns a fixed
  fixture (`mock_data.MOCK_RESPONSE`) regardless of input. No multipart, no `file`, no `bib`.
- `POST /feedback` — real; inserts into SQLite `feedback.db`.
- `GET /health` — real.
- No CORS middleware. Errors are FastAPI's default `{"detail": ...}`; the spec'd `ErrorResponse` is not emitted yet.

### Added
- **`[P1·S2.0]` Scaffold** — `frontend/` with Vite + React 19 + TypeScript (strict), plain CSS, no state library.
  Files: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `.env.example`.
- **`[P1·S2.1]` Dev proxy** — `/api/*` → `http://127.0.0.1:8000` (path prefix stripped), overridable via
  `SOURCERY_BACKEND_URL`. Needed because the backend has no CORS.
- **`[P1·S2.2]` API contract types** — `src/api/types.ts` mirrors `backend/app/schemas.py` / `api_schema_v1.md`
  (nullable fields as `| null`, enums as string unions). `AnalyzeRequest` contains only the fields the backend accepts today.
- **`[P1·S2.3]` API client** — `src/api/client.ts`: `analyze`, `sendFeedback`, `getHealth`; `ApiError`;
  abort support. Error parsing (`src/lib/format.ts`) handles **both** the spec'd `ErrorResponse` and FastAPI's
  `detail` (string or validation list), so it keeps working when the backend adopts the spec'd shape.
- **`[P1·S2.4]` Input panel** — paste box (1,048,576-char cap matching `AnalyzeRequest.text`), live counter, threshold slider (0–1),
  max-recommendations input (clamped 1–10), "Use sample text" (same sentence as `scripts/seed_mock.py`), Analyze button
  (disabled when empty / in flight). In-UI notice that `.tex` / `.bib` upload is not available yet, and that text is sent to the server (privacy risk, §12).
- **`[P1·S2.5]` Document view** — paragraphs and sentences; sentences are buttons styled **needs citation** / **already cited** /
  plain; click or keyboard selects; summary line (paragraphs, sentences, flagged count); `input_type` badge;
  `parse_warnings` list; paragraph-level `error` shown inline (D2); `bib_stats` shown only when `total_entries > 0`;
  first flagged sentence auto-selected after analysis.
- **`[P1·S2.6]` Recommendations panel** — per selected sentence: title (linked when `url`), authors (first 3 + "et al."),
  year/venue, `paper_id`, score, evidence snippets, collapsible abstract, "already in your .bib (exact|fuzzy)" badge when `already_cited`.
  Distinct empty states: already cited / not flagged (suggests lowering threshold) / flagged with no recommendations.
  `match_source` is intentionally not rendered (spec: debug/eval only).
- **`[P1·S2.7]` Per-paper actions** — Copy BibTeX, Copy `\cite{cite_key}` (clipboard with insecure-context fallback), Open paper (new tab, `noopener`),
  thumbs up/down → `POST /feedback` with `{request_id, sentence_id, paper_id, verdict}`; sending / sent / error states per (request, sentence, paper).
- **`[P1·S2.8]` Backend health badge** — calls `GET /health` on load; click to re-check.
- **`[P1·S2.9]` Mock notice** — banner stating `/analyze` currently returns a fixed example. Controlled by one constant
  (`BACKEND_IS_MOCK` in `App.tsx`); set it to `false` when the real pipeline is live.
- **`[P1·S2.10]` Docs** — `README.md` (was empty) now carries the project title, requirements, status, run instructions; this `changes.md`.

### Design decisions specific to this change set
- **Document text is rendered from each sentence's own `text` (ordered by `start`), not by slicing the raw input with offsets.**
  Reason: the mock ignores the input, and its offsets are inconsistent with its own text (see below), so offset slicing would
  highlight the wrong characters. The `start`/`end` fields are typed and available for the switch described under "Deferred".
- **Request is JSON, not multipart**, because that is all `AnalyzeRequest` accepts at present.
- **No Docker**, per decision D6 (the Phase 1 doc's stack table still lists Docker; D6 supersedes it).
- **No `/explain` UI.** Reserved for Phase 2 and not in the backend.

### Deferred — blocked on the backend (do not build until it exists)
| Stamp | Item | Waiting on |
|---|---|---|
| `P1·S3` | `.tex` file upload + `.bib` upload (multipart `file`, `bib`) | `/analyze` accepting multipart |
| `P1·S3` | Offset-based highlighting into the raw file; `tex` rendering | parser offset map wired into `/analyze` |
| `P1·S4` | Per-paragraph request chunking with progressive fill-in (§6) | real pipeline latency making it worthwhile |
| `P1·S4` | Spec'd `ErrorResponse` handling verified end-to-end | backend emitting it (client already supports it) |
| `P1·S5` | Production build/serve story, CORS or same-origin deployment | backend packaging decision |
| `P2` | "Explain" button on recommendation cards | `/explain` |

### Issues found in the existing repo (reported, **not changed**)
1. **Mock offsets are wrong.** In `mock_data.py` the paragraph text is 82 characters but `end=89`; sentence 0 is 40 characters but `end=41`;
   sentence 1 actually starts at 41 (not 42) and ends at 82 (not 89). Violates "offsets map exactly" (D1).
2. **Mock ignores input**, including `threshold` and `max_recommendations`, so those controls have no visible effect yet.
3. **No CORS middleware** in `backend/app/main.py` — hence the dev proxy.
4. **`ErrorResponse` / `ErrorCode` are defined but unused**; invalid requests return FastAPI's default 422 body.
5. **`/analyze` is JSON-only** although the frozen spec says multipart *or* JSON, with `file` and `bib`.
6. **D6 not yet reflected in the repo:** no Makefile, and `pyproject.toml` uses `>=` not exact `==` pins.
7. **`feedback.db` path is relative to the working directory**, so its location depends on where uvicorn is started.
8. **`.python-version` is `3.15`** (and `requires-python >=3.15`), which may not be installable everywhere.

### Verification
- `src/lib/format.ts` helpers unit-checked in Node (author formatting, `\cite`, score formatting, both error body shapes) — passed.
- TypeScript type-check of all `src/` files — passed, using stubbed React typings.
- **Not run:** `npm install`, `npm run dev`/`build`, and the live backend, because this environment has no network access
  (and Python 3.15 is not available). First thing to do on your machine: `cd frontend && npm install && npm run build`,
  then start the backend and click through Analyze → select sentence → 👍 (check `feedback.db` gets a row).
- No `package-lock.json` was generated for the same reason; `npm install` will create it. Dependency versions are caret ranges, not exact pins.
