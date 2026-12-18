import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/**
 * Hash router: "#/risk-lab?mode=fixed&ret=0.8".
 * Works on GitHub Pages sub-paths and survives refresh because the server only ever sees index.html.
 * Lab controls use replaceState (no history spam); chapter navigation uses normal links (back/forward work).
 */

export interface Route {
  path: string;
  params: URLSearchParams;
}

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, "");
  const [p, q = ""] = h.split("?");
  const path = "/" + (p || "/").replace(/^\/+/, "").replace(/\/+$/, "");
  return { path, params: new URLSearchParams(q) };
}

const EVT = "lc-route";
function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener(EVT, cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener(EVT, cb);
  };
}
const snapshot = () => window.location.hash;

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, snapshot, () => "");
  return parseHash(hash);
}

export function buildHash(path: string, params?: URLSearchParams | Record<string, string>): string {
  const q = params instanceof URLSearchParams ? params.toString() : params ? new URLSearchParams(params).toString() : "";
  return `#${path}${q ? `?${q}` : ""}`;
}

export function replaceParams(update: Record<string, string | null>) {
  const { path, params } = parseHash(window.location.hash);
  for (const [k, v] of Object.entries(update)) {
    if (v === null) params.delete(k);
    else params.set(k, v);
  }
  history.replaceState(history.state, "", buildHash(path, params));
  window.dispatchEvent(new Event(EVT));
}

/** A URL-backed piece of state, validated against the allowed values. */
export function useParam<T extends string>(key: string, fallback: T, allowed?: readonly T[]): [T, (v: T) => void] {
  const { params } = useRoute();
  const raw = params.get(key) as T | null;
  const value = raw !== null && (!allowed || allowed.includes(raw)) ? raw : fallback;
  const set = useCallback((v: T) => replaceParams({ [key]: v === fallback ? null : v }), [key, fallback]);
  return [value, set];
}

/** Scroll to ?s=<figure-id> after a route renders. */
export function useScrollTarget(ready: boolean) {
  const { path, params } = useRoute();
  const target = params.get("s");
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    const key = `${path}|${target}`;
    if (!ready || done === key) return;
    if (!target) {
      window.scrollTo({ top: 0 });
      setDone(key);
      return;
    }
    let tries = 0;
    const t = window.setInterval(() => {
      const el = document.getElementById(target);
      if (el || ++tries > 40) {
        window.clearInterval(t);
        if (el) {
          el.scrollIntoView({ block: "start" });
          (el.querySelector("h3, h2") as HTMLElement | null)?.setAttribute("tabindex", "-1");
        }
        setDone(key);
      }
    }, 60);
    return () => window.clearInterval(t);
  }, [path, target, ready, done]);
}
