#!/usr/bin/env python3
"""Build static/js/explainer-data.js for explainer.html from the frozen result CSVs.

Reads only released files under reproducibility/results/. Run from anywhere:
    python reproducibility/scripts/make_explainer_data.py
Selection of displacements follows paper Figure 5: B2 displacement IDs 0, 1, 2,
alternative receivers only (the original-host anchor is excluded). Exact zeros
use the same 1e-12 floor as derived_stats.py.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import spearmanr

ROOT = Path(__file__).resolve().parents[2]
RES = ROOT / "reproducibility" / "results"
OUT = ROOT / "static" / "js" / "explainer-data.js"
FLOOR = 1e-12

out = {}
for tag, stem, rt in (("qwen", "qwen_b2_layer14", "qwen3_8b"), ("mistral", "mistral_b2_layer12", "mistral_7b")):
    df = pd.read_csv(RES / "physical_crossing_v3" / "primary" / f"{stem}_cross_receiver_physical.csv")
    alt = df[df.receiver != df.origin_host]
    m = {"displacements": {}}
    for d in (0, 1, 2):
        g = alt[alt.delta_id == d]
        assert len(g) == 31, (tag, d, len(g))
        m["displacements"][str(d)] = {
            "rho": round(float(spearmanr(g.q_fisher, g.kl_cross).statistic), 3),
            "log10_ratio": round(float(np.log10(max(g.kl_cross.max(), FLOOR) / max(g.kl_cross.min(), FLOOR))), 2),
            "kl": [float(f"{x:.4g}") for x in g.kl_cross],
            "q": [float(f"{x:.4g}") for x in g.q_fisher],
            "receiver": [int(x) for x in g.receiver],
        }
    within = [spearmanr(g.q_fisher, g.kl_cross).statistic for _, g in alt.groupby("delta_id")]
    m["median_rho"] = round(float(np.median(within)), 3)
    t = pd.read_csv(RES / "receiver_transformation_v1" / rt / "layerwise_causal_trajectories.csv")
    med = t.groupby("downstream_layer")[["fidelity", "gain"]].median()
    m["layers_after"] = [int(x - t.downstream_layer.min()) for x in med.index]
    m["fidelity"] = [round(float(x), 3) for x in med.fidelity]
    m["gain"] = [round(float(x), 3) for x in med.gain]
    out[tag] = m

OUT.write_text("window.EXPLAINER_DATA=" + json.dumps(out, separators=(",", ":")) + ";\n", encoding="utf-8")
print(f"wrote {OUT.relative_to(ROOT)} ({OUT.stat().st_size} bytes)")
