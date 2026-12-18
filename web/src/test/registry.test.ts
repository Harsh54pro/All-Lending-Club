import { describe, expect, it } from "vitest";
import models from "../../public/data/meta/models.json";
import policies from "../../public/data/meta/policies.json";
import manifest from "../../public/data/manifest.json";
import { MODELS, POLICIES } from "../data/registry";
import { CHARTS, FIGURES } from "../data/charts";

const pages = import.meta.glob("../pages/*.tsx", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

describe("registries", () => {
  it("model colours and labels match meta/models.json", () => {
    for (const r of (models as any).rows) {
      const m = MODELS[r.model_id as keyof typeof MODELS];
      expect(m, r.model_id).toBeTruthy();
      expect(m.color.toLowerCase()).toBe(r.color.toLowerCase());
      expect(m.short).toBe(r.short);
      expect(m.info).toBe(r.information_set);
    }
  });
  it("policy ids match meta/policies.json", () => {
    for (const r of (policies as any).rows) expect(POLICIES[r.policy_id as keyof typeof POLICIES], r.policy_id).toBeTruthy();
  });
  it("every registered chart exists on its page and every page chart is registered", () => {
    const src = Object.values(pages).join("\n");
    const onPages = new Set([...src.matchAll(/id="(rq\d-[a-z0-9-]+)"/g)].map((m) => m[1]));
    const registered = new Set(CHARTS.map((c) => c.id));
    for (const id of registered) expect(onPages.has(id), `${id} missing from pages`).toBe(true);
    for (const id of onPages) expect(registered.has(id), `${id} not in registry`).toBe(true);
  });
  it("every chart dataset is in the manifest", () => {
    const ids = new Set((manifest as any).datasets.map((d: any) => d.dataset_id));
    for (const c of CHARTS) for (const ds of c.datasets) expect(ids.has(ds), `${c.id} → ${ds}`).toBe(true);
  });
  it("export requests point at real chart ids", () => {
    const ids = new Set(CHARTS.map((c) => c.id));
    for (const r of (manifest as any).export_requests) for (const id of r.for) expect(ids.has(id), `${r.id} → ${id}`).toBe(true);
  });
  it("lists all 30 original figures", () => {
    expect(FIGURES.length).toBe(30);
  });
});
