import { useCallback, useEffect, useRef, useState } from "react";
import type { Envelope, Manifest } from "./types";

/** Resolve a public data path relative to the deployed base (works under a GitHub Pages sub-path). */
export function dataUrl(path: string): string {
  const base = import.meta.env.BASE_URL || "./";
  return `${base}data/${path}`;
}

export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || "./";
  return `${base}${path}`;
}

const cache = new Map<string, Promise<unknown>>();

async function fetchJson<T>(path: string): Promise<T> {
  const hit = cache.get(path);
  if (hit) return hit as Promise<T>;
  const p = fetch(dataUrl(path), { cache: "force-cache" }).then(async (r) => {
    if (!r.ok) throw new Error(`Could not load ${path} (HTTP ${r.status})`);
    try {
      return (await r.json()) as T;
    } catch {
      throw new Error(`The data file ${path} is not valid JSON`);
    }
  });
  cache.set(path, p);
  p.catch(() => cache.delete(path));
  return p;
}

export function datasetPath(id: string): string {
  const [group, ...rest] = id.split(".");
  return `${group}/${rest.join(".")}.json`;
}

export function loadDataset<R = Record<string, unknown>>(id: string): Promise<Envelope<R>> {
  return fetchJson<Envelope<R>>(datasetPath(id)).then((env) => {
    if (!env || env.dataset_id !== id || !Array.isArray(env.rows)) {
      throw new Error(`Dataset ${id} failed its schema check`);
    }
    return env;
  });
}

export function loadManifest(): Promise<Manifest> {
  return fetchJson<Manifest>("manifest.json");
}

export type DataState<T> =
  | { status: "loading"; data: null; error: null; retry: () => void }
  | { status: "error"; data: null; error: string; retry: () => void }
  | { status: "ready"; data: T; error: null; retry: () => void };

export type Bundle = Record<string, Envelope<any>>;

/** Load several datasets together; the component renders only when every one is valid. */
export function useData(...ids: string[]): DataState<Bundle> {
  const key = ids.join("|");
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<{ status: "loading" | "error" | "ready"; data: Bundle | null; error: string | null }>({
    status: "loading",
    data: null,
    error: null,
  });
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    setState({ status: "loading", data: null, error: null });
    Promise.all(ids.map((id) => loadDataset(id)))
      .then((envs) => {
        if (!alive.current) return;
        const data: Bundle = {};
        envs.forEach((e) => (data[e.dataset_id] = e));
        setState({ status: "ready", data, error: null });
      })
      .catch((e: Error) => alive.current && setState({ status: "error", data: null, error: e.message }));
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nonce]);
  const retry = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, retry } as DataState<Bundle>;
}

export function useManifest(): DataState<Manifest> {
  const [nonce, setNonce] = useState(0);
  const [s, set] = useState<{ status: "loading" | "error" | "ready"; data: Manifest | null; error: string | null }>({
    status: "loading",
    data: null,
    error: null,
  });
  useEffect(() => {
    let ok = true;
    loadManifest()
      .then((m) => ok && set({ status: "ready", data: m, error: null }))
      .catch((e: Error) => ok && set({ status: "error", data: null, error: e.message }));
    return () => {
      ok = false;
    };
  }, [nonce]);
  return { ...s, retry: () => setNonce((n) => n + 1) } as DataState<Manifest>;
}
