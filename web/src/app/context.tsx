import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Envelope } from "../data/types";

export type ReadingMode = "story" | "analyst";

export interface EvidencePayload {
  chartId: string;
  title: string;
  envelopes: Envelope<any>[];
  method?: ReactNode;
  limitations?: ReactNode;
  figures?: { src: string; caption: string }[];
  extra?: ReactNode;
}

interface Ctx {
  mode: ReadingMode;
  setMode: (m: ReadingMode) => void;
  evidence: EvidencePayload | null;
  openEvidence: (p: EvidencePayload) => void;
  closeEvidence: () => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ReadingMode>(() => {
    try {
      return (localStorage.getItem("lc-reading-mode") as ReadingMode) === "analyst" ? "analyst" : "story";
    } catch {
      return "story";
    }
  });
  const setMode = useCallback((m: ReadingMode) => {
    setModeState(m);
    try {
      localStorage.setItem("lc-reading-mode", m);
    } catch {
      /* private mode: keep in memory only */
    }
  }, []);
  const [evidence, setEvidence] = useState<EvidencePayload | null>(null);
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);
  const value = useMemo(
    () => ({ mode, setMode, evidence, openEvidence: setEvidence, closeEvidence: () => setEvidence(null) }),
    [mode, setMode, evidence],
  );
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}
