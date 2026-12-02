/** Pure helpers. No DOM or React imports so they can be tested in plain Node. */

export function formatAuthors(authors: string[], max = 3): string {
  if (authors.length === 0) return "Unknown authors";
  if (authors.length <= max) return authors.join(", ");
  return `${authors.slice(0, max).join(", ")}, et al.`;
}

export function citeCommand(citeKey: string): string {
  return "\\cite{" + citeKey + "}";
}

export function formatScore(n: number, digits = 2): string {
  return Number.isFinite(n) ? n.toFixed(digits) : "–";
}

/**
 * Turn an error response body into a human message.
 * Handles the spec'd ErrorResponse ({error: {code, message}}) AND FastAPI's
 * default validation shape ({detail: [{loc, msg}] | string}), because the
 * backend does not emit ErrorResponse yet.
 */
export function messageFromErrorBody(
  body: unknown,
  fallback: string,
): { message: string; code?: string; requestId?: string } {
  if (typeof body !== "object" || body === null) return { message: fallback };
  const b = body as Record<string, unknown>;

  const requestId = typeof b.request_id === "string" ? b.request_id : undefined;

  const err = b.error;
  if (typeof err === "object" && err !== null) {
    const e = err as Record<string, unknown>;
    if (typeof e.message === "string") {
      return {
        message: e.message,
        code: typeof e.code === "string" ? e.code : undefined,
        requestId,
      };
    }
  }

  const detail = b.detail;
  if (typeof detail === "string") return { message: detail, requestId };
  if (Array.isArray(detail)) {
    const parts = detail
      .map((d) => {
        if (typeof d !== "object" || d === null) return null;
        const item = d as Record<string, unknown>;
        const loc = Array.isArray(item.loc)
          ? item.loc.filter((x) => x !== "body").join(".")
          : "";
        const msg = typeof item.msg === "string" ? item.msg : null;
        return msg ? (loc ? `${loc}: ${msg}` : msg) : null;
      })
      .filter((x): x is string => x !== null);
    if (parts.length > 0) return { message: parts.join("; "), requestId };
  }

  return { message: fallback, requestId };
}
