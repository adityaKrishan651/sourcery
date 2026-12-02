import { useCallback, useEffect, useState } from "react";
import { getHealth } from "../api/client";

type State = "checking" | "online" | "offline";

export default function HealthBadge() {
  const [state, setState] = useState<State>("checking");

  const check = useCallback((signal?: AbortSignal) => {
    setState("checking");
    getHealth(signal)
      .then((r) => setState(r.status === "ok" ? "online" : "offline"))
      .catch((e) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setState("offline");
      });
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    check(ctrl.signal);
    return () => ctrl.abort();
  }, [check]);

  const label =
    state === "checking" ? "Checking…" : state === "online" ? "Backend online" : "Backend offline";

  return (
    <button
      type="button"
      className={`health health-${state}`}
      onClick={() => check()}
      title="Click to re-check /health"
    >
      <span className="dot" aria-hidden="true" />
      {label}
    </button>
  );
}
