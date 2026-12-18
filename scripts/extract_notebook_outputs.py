"""Extract figures, tables and printed output from the Lending Club notebook into results/."""
import base64, json, re, sys, io
from pathlib import Path
import pandas as pd

# Usage (from the repo root):
#   python scripts/extract_notebook_outputs.py notebooks/all-lending-club-reboot.ipynb results
NB = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("notebooks/all-lending-club-reboot.ipynb")
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("results")

nb = json.loads(NB.read_text(encoding="utf-8"))
cells = nb["cells"]

# notebook cell index range -> (section folder, human title, MD report)
SECTIONS = [
    (range(0, 4),   "00_data_audit",        "Data audit", "lending_club_initial_audit.md"),
    (range(4, 14),  "01_rq1_underwriting",  "RQ1 - Historical underwriting & acceptance", "lending_club_underwriting_findings.md, lending_club_rq1_final.md"),
    (range(14, 29), "02_rq2_exploratory",   "RQ2 - Default drivers (exploratory)", "lending_club_rq2_exploratory_findings.md"),
    (range(29, 43), "03_rq2_modelling",     "RQ2 - PD modelling (logit, LightGBM, XGBoost)", "lending_club_rq2_machine_learning_final.md"),
    (range(43, 49), "04_rq3_default_min",   "RQ3 - Constrained default minimisation", "lending_club_rq3_final.md"),
    (range(49, 62), "05_rq4_profit",        "RQ4 - Expected profit maximisation", "lending_club_rq4_final.md"),
]
def section(i):
    for r, folder, title, md in SECTIONS:
        if i in r:
            return folder
    raise ValueError(i)

# Names for figures whose title could not be read from code
MANUAL_FIG = {
    23: ["default_rate_by_feature_band"],
    39: ["shap_importance_independent_model", "shap_beeswarm_independent_model", "shap_importance_contract_model", "shap_beeswarm_contract_model"],
    42: ["2015_out_of_time_roc_and_calibration"],
    45: ["approval_volume_tradeoffs"],
    51: ["loss_severity_distribution"],
    53: ["historical_conditional_payoff_heatmap"],
    56: ["fixed_volume_economic_policy_comparison"],
    57: ["capital_profit_frontier"],
}

def slug(s, n=60):
    s = re.sub(r"[^A-Za-z0-9]+", "_", s).strip("_").lower()
    return s[:n].rstrip("_") or "output"

def cell_header(src):
    """'# Cell 27 - SHAP analysis' -> ('27', 'SHAP analysis')."""
    m = re.search(r"#\s*Cell\s*(\d+)\s*\W*\s*(.*)", src)
    if m:
        return m.group(1), m.group(2).strip()
    first = next((l for l in src.splitlines() if l.strip().startswith("#")), "")
    return None, first.lstrip("# ").strip()

def plot_titles(src):
    return re.findall(r'(?:set_title|plt\.title|suptitle)\(\s*\n?\s*f?["\']([^"\']+)["\']', src)

def is_noise(line):
    return ("Warning" in line or "/tmp/ipykernel" in line or line.strip().startswith(("warnings.", "  ")) and "warn" in line.lower())

def text_of(o):
    t = o.get("text", "")
    return "".join(t) if isinstance(t, list) else t

for d in ("figures", "tables", "text_outputs"):
    (OUT / d).mkdir(parents=True, exist_ok=True)

manifest = []  # rows: section, cell, kind, path, label
fig_counter = 0
for i, c in enumerate(cells):
    if c["cell_type"] != "code":
        continue
    src = "".join(c["source"])
    sec = section(i)
    cell_no, header = cell_header(src)
    titles = plot_titles(src)
    img_k = tab_k = 0
    last_label = ""
    printed = []
    for o in c.get("outputs", []):
        if o["output_type"] == "stream":
            txt = text_of(o)
            lines = [l for l in txt.splitlines() if l.strip() and not is_noise(l)]
            if o.get("name") == "stdout":
                printed.append(txt)
            if lines:
                last_label = lines[-1].strip()
            continue
        if o["output_type"] == "error":
            continue
        data = o.get("data", {})
        if "image/png" in data:
            img_k += 1; fig_counter += 1
            if i in MANUAL_FIG and img_k <= len(MANUAL_FIG[i]):
                name = MANUAL_FIG[i][img_k - 1]
            elif i == 8:
                name = ["acceptance_share_by_loan_amount", "acceptance_share_by_dti", "acceptance_share_by_employment_length"][img_k - 1]
            elif titles:
                name = "__".join(slug(t, 40) for t in titles[:2]) if img_k == 1 and len(titles) > 1 and i != 33 else slug(titles[min(img_k - 1, len(titles) - 1)])
            else:
                name = slug(header) or "figure"
            p = OUT / "figures" / sec / f"fig{fig_counter:02d}_cell{i:02d}_{name}.png"
            p.parent.mkdir(parents=True, exist_ok=True)
            b64 = data["image/png"]
            p.write_bytes(base64.b64decode("".join(b64) if isinstance(b64, list) else b64))
            manifest.append((sec, i, "figure", p, name.replace("_", " ")))
        elif "text/html" in data:
            html = "".join(data["text/html"])
            if "<table" not in html:
                continue
            tab_k += 1
            try:
                df = pd.read_html(io.StringIO(html))[0]
            except Exception as e:
                print("read_html failed", i, tab_k, e)
                continue
            if isinstance(df.columns, pd.MultiIndex):
                df.columns = [" | ".join(str(x) for x in col if not str(x).startswith("Unnamed")) or "index" for col in df.columns]
            else:
                df.columns = ["index" if str(x).startswith("Unnamed") else x for x in df.columns]
            label = last_label if last_label else (header or f"table {tab_k}")
            last_label = ""
            p = OUT / "tables" / sec / f"cell{i:02d}_t{tab_k:02d}_{slug(label, 50)}.csv"
            p.parent.mkdir(parents=True, exist_ok=True)
            df.to_csv(p, index=False)
            manifest.append((sec, i, f"table {df.shape[0]}x{df.shape[1]}", p, label))
    clean = "".join(printed).strip()
    if clean:
        p = OUT / "text_outputs" / sec / f"cell{i:02d}_{slug(header or 'output', 50)}.txt"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(f"# notebook cell {i}" + (f" (Cell {cell_no})" if cell_no else "") + f" - {header}\n\n" + clean + "\n", encoding="utf-8")
        manifest.append((sec, i, "printed output", p, header))

# README index
lines = ["# Results extracted from `all-lending-club-reboot.ipynb`", "",
         "Generated automatically from the notebook's saved outputs (figures as PNG, pandas tables as CSV, printed output as TXT).",
         "`cellNN` is the cell's position in the notebook (0-based).", ""]
for r, folder, title, md in SECTIONS:
    rows = [m for m in manifest if m[0] == folder]
    if not rows:
        continue
    links = ", ".join(f"[{m.strip()}](../reports/{m.strip()})" for m in md.split(","))
    lines += [f"## {title}", "", f"Write-up: {links}", ""]
    figs = [m for m in rows if m[2] == "figure"]
    for _, i, _, p, label in figs:
        rel = p.relative_to(OUT).as_posix()
        lines += [f"**cell {i} - {label}**", "", f"![{label}]({rel})", ""]
    other = [m for m in rows if m[2] != "figure"]
    if other:
        lines += ["| cell | kind | label | file |", "|---|---|---|---|"]
        for _, i, kind, p, label in other:
            rel = p.relative_to(OUT).as_posix()
            lines.append(f"| {i} | {kind} | {str(label).replace('|', '/')[:80]} | [{p.name}]({rel}) |")
        lines.append("")
(OUT / "README.md").write_text("\n".join(lines), encoding="utf-8")

from collections import Counter
print(Counter(m[2].split()[0] for m in manifest))
