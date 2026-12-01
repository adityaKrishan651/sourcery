import type {
  AnalyzeRequest,
  AnalyzeResponse,
  FeedbackRequest,
  FeedbackResponse,
  HealthResponse,
} from "./types";
import { messageFromErrorBody } from "../lib/format";

const BASE: string = import.meta.env.VITE_API_BASE ?? "/api";

export class ApiError extends Error {
  status: number | null;
  code: string | undefined;
  requestId: string | undefined;

  constructor(
    message: string,
    opts: { status?: number | null; code?: string; requestId?: string } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = opts.status ?? null;
    this.code = opts.code;
    this.requestId = opts.requestId;
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, init);
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError(
      "Cannot reach the backend. Is it running on port 8000?",
    );
  }

  if (!res.ok) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* non-JSON error body (e.g. proxy 502); fall through to fallback */
    }
    const { message, code, requestId } = messageFromErrorBody(
      body,
      `Request failed (${res.status} ${res.statusText || "error"})`,
    );
    throw new ApiError(message, { status: res.status, code, requestId });
  }

  return (await res.json()) as T;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

export function analyze(
  body: AnalyzeRequest,
  signal?: AbortSignal,
): Promise<AnalyzeResponse> {
  return request<AnalyzeResponse>("/analyze", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
    signal,
  });
}

export function sendFeedback(body: FeedbackRequest): Promise<FeedbackResponse> {
  return request<FeedbackResponse>("/feedback", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

export function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return request<HealthResponse>("/health", { signal });
}
