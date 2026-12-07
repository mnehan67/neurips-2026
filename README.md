<div align="center">

# Transformer MLP Transplants Depend on the Receiving State

**Muhammed Nehan** · Ajman University

*NeurIPS 2026 Workshops: NewInML and MusIML*

[![Paper](https://img.shields.io/badge/Paper-OpenReview-b31b1b)](https://openreview.net/forum?id=tEGkJ4J3o7)
[![Project page](https://img.shields.io/badge/Project-page-257de0)](https://mnehan67.github.io/neurips-2026/)
[![Explained](https://img.shields.io/badge/Visual-explainer-f36c32)](https://mnehan67.github.io/neurips-2026/explainer.html)
[![Reproducibility](https://img.shields.io/badge/Reproduce-CPU%20audit-00b894)](reproducibility/README.md)
[![License: MIT](https://img.shields.io/badge/Code-MIT-lightgrey)](LICENSE)

[**Project page**](https://mnehan67.github.io/neurips-2026/) · [**Visual explainer**](https://mnehan67.github.io/neurips-2026/explainer.html) · [**Paper**](https://openreview.net/forum?id=tEGkJ4J3o7) · [**Reproduce**](reproducibility/README.md) · [**Cite**](#citation)

</div>

<p align="center">
  <img src="static/images/fig1_crossed_receiver_design.png" alt="Crossed-receiver design. (a) An ordinary MLP transplant adds the natural displacement. (b) One frozen displacement is added unchanged to many receivers, and each receiver's exact next-token effect and local sensitivity are measured." width="100%">
</p>

> **One fixed vector, very different outcomes.** When an internal update is moved between forward passes, the context that receives it is part of the intervention.

## TL;DR

Activation patching and steering reuse an internal vector somewhere other than where it was first observed. But does the *same* vector have the *same* effect in a different context? An ordinary transplant cannot answer this, because swapping hosts changes the vector and the context together.

We remove that confound. We take one **natural MLP displacement** `Δu = u_j − u_i` (the difference between two real MLP outputs), **freeze it**, and add it unchanged to many natural receiver contexts in **Qwen3-8B** and **Mistral-7B-v0.3**. Then we measure what changes.

- **Size.** For one identical vector, the largest-to-smallest effect on the next-token distribution across 31 alternative receivers has a median ratio above **1,000×** (forward KL).
- **Structure.** The spread is not noise. A standard receiver-local Fisher score ranks which receivers react most, with median within-displacement Spearman **ρ = 0.858–0.928** across three disjoint data buckets per model.
- **Direction.** The receiver also rotates the effect. By the final layer, the median cosine between host and receiver footprints is only **0.030 (Qwen)** and **0.037 (Mistral)**, yet receiver-specific low-rank maps recover a modest, reusable component on held-out updates.

The central claim: *an internal update does not carry a single, context-free causal effect.*

## Key results

| | Qwen3-8B | Mistral-7B |
| --- | :---: | :---: |
| Median max/min effect ratio, 31 receivers (B2/B3) | 10<sup>4.77</sup> / 10<sup>4.36</sup> | 10<sup>3.31</sup> / 10<sup>3.65</sup> |
| Fisher vs exact KL, median within-update ρ (B1 / B2 / B3) | 0.871 / 0.872 / 0.858 | 0.911 / 0.928 / 0.928 |
| Same, across four depths (B1) | 0.857–0.954 | 0.854–0.957 |
| Exact FP32 downstream-suffix audit | 0.884 | 0.930 |
| FP16 vs exact FP32 score rankings | 0.977 | 0.988 |
| Ordering at 0.1× dose vs full dose | 0.900 | 0.938 |
| Receiver-only fragility baseline, held out | 0.595 | 0.845 |
| Fisher score, held out | 0.738 | 0.893 |
| Residual association after removing receiver effects | 0.379 | 0.489 |
| Final-layer directional fidelity (median cosine) | 0.030 | 0.037 |
| Receiver-specific map, held-out cosine | 0.316 | 0.241 |
| One global map, held-out cosine | 0.086 | 0.109 |

<sub>All correlations are medians of within-displacement Spearman ρ against exact full-dose KL unless stated. The receiver-only baseline is strong: the paired Fisher advantage over it (0.048 in both models) has a bootstrap interval that includes zero, so superiority is not claimed.</sub>

<p align="center">
  <img src="static/images/fig2_crossed_hexbin_final.png" alt="Receiver-local Fisher score versus exact full-dose KL for 512 frozen displacements, each applied to 31 alternative receivers, in Qwen3-8B and Mistral-7B." width="92%">
  <br>
  <sub><b>Figure 2.</b> All 15,872 interventions per model in bucket B2. Each point is one update–receiver pair; the ρ in each header is computed <i>within</i> each update, so it compares receivers only.</sub>
</p>

## What is new, and what is not

**Not new** (and not claimed): activation patching, steering vectors, and the Fisher/KL second-order pullback. The Fisher score is used only as a receiver-local diagnostic. The paper does not propose a new geometry, a semantic reading of MLP updates, or a new steering algorithm.

**New:** the *crossed-receiver experiment* that holds the physical update exactly fixed while changing only the receiving context, and the empirical characterization it enables: the **size** of the dependence, its **ordering**, the tests that rule out simpler explanations, and the **downstream direction** of the effect. The paper also proposes a lightweight three-step [portability check](https://mnehan67.github.io/neurips-2026/explainer.html#meaning) for work that claims an update is reusable.

## Explore

| Link | What you get |
| --- | --- |
| [**Project page**](https://mnehan67.github.io/neurips-2026/) | Abstract, figures and BibTeX |
| [**Visual explainer**](https://mnehan67.github.io/neurips-2026/explainer.html) | A two-minute animation plus interactive charts that walk through the whole paper for readers new to the topic |
| [**Paper (OpenReview)**](https://openreview.net/forum?id=tEGkJ4J3o7) | MusIML workshop paper |
| [**Reproducibility guide**](reproducibility/README.md) | Frozen outputs, audits and notebooks |

## Reproduce

**Verify the released numbers on a CPU. No GPU and no model downloads.**

```bash
cd reproducibility
python -m pip install -r requirements.txt
python scripts/audit_final_public_results.py
python scripts/verify_fp32_suffix_jvp_audit.py --audit results/fp32_suffix_jvp_audit
python scripts/check_website_assets.py
python scripts/make_paper_figures.py --repo . --out figures
```

These check the *internal consistency of the frozen outputs* (physical crossing, rank-KL variance decomposition, receiver transformations and the crossed stress tests) and regenerate the paper figures, including the fixed-displacement receiver-rank panels (Figure 5). Regenerating the experiments themselves needs GPUs, the model checkpoints and C4; the notebooks are written for Kaggle 2×T4.

### Which result comes from where

| Result | Frozen data | Notebook / script |
| --- | --- | --- |
| Fixed update crossed with natural receivers (B1/B2/B3, both models) | [`physical_crossing_v3/`](reproducibility/results/physical_crossing_v3) | [`KAGGLE_T4X2_receiver_causal_replication_V3`](reproducibility/notebooks/KAGGLE_T4X2_receiver_causal_replication_V3.ipynb) |
| Alternative scores, downstream footprints, rank-16 receiver maps (72/24 split) | [`receiver_transformation_v1/`](reproducibility/results/receiver_transformation_v1) | [`qwen_…`](reproducibility/notebooks/qwen_receiver_transformation_kaggle_t4x2.ipynb), [`mistral_…`](reproducibility/notebooks/mistral_receiver_transformation_kaggle_t4x2.ipynb) |
| Crossed FP32 stress tests; held-out fragility baseline | [`crossed_stress_tests_v1/`](reproducibility/results/crossed_stress_tests_v1) | [`…crossed_reviewer_stress_tests`](reproducibility/notebooks/kaggle_2xT4_crossed_reviewer_stress_tests.ipynb), [`audit_crossed_stress_tests.py`](reproducibility/scripts/audit_crossed_stress_tests.py) |
| Exact FP32 suffix-JVP numerical comparison | [`fp32_suffix_jvp_audit/`](reproducibility/results/fp32_suffix_jvp_audit) | [`…exact_fp32_suffix_jvp_audit`](reproducibility/notebooks/kaggle_2xT4_exact_fp32_suffix_jvp_audit.ipynb), [`verify_fp32_suffix_jvp_audit.py`](reproducibility/scripts/verify_fp32_suffix_jvp_audit.py) |
| Ordinary host–donor transplants, teacher-forced continuation | [`fresh_c4_qwen3_8b_mistral7b/`](reproducibility/results/fresh_c4_qwen3_8b_mistral7b) | [`reproduce_fresh_c4_qwen_mistral`](reproducibility/notebooks/reproduce_fresh_c4_qwen_mistral.ipynb) |
| Pythia-70M six-run replication | [`pythia_six_run/`](reproducibility/results/pythia_six_run) | [`reproduce_pythia_confirmatory`](reproducibility/notebooks/reproduce_pythia_confirmatory.ipynb) |
| KL effect-spread summary | [`derived/`](reproducibility/results/derived) | [`derived_stats.py`](reproducibility/scripts/derived_stats.py) |

### Setup at a glance

| Item | Details |
| --- | --- |
| Models | Qwen3-8B (layer 14) and Mistral-7B-v0.3 (layer 12), frozen FP16 weights, about 40% depth; three more depths in B1 |
| Data | Deterministic 64-token contexts from C4 validation, split into disjoint buckets by SHA-256 hash |
| Panels | B1: 512 updates × 15 receivers · B2, B3: 512 × 31 receivers · control panel: 96 × 8 (72 train / 24 held out) |
| Intervention | Final token, MLP output, natural displacement, not rescaled in the primary experiment |
| Score | Receiver-local Fisher quadratic, centered finite differences in FP16, audited against exact FP32 suffix JVPs |
| Replication | Six independently pretrained Pythia-70M runs (ordinary transplants) |

Model revisions are pinned in [`reproducibility/MODEL_REVISIONS.md`](reproducibility/MODEL_REVISIONS.md).

## Repository layout

```text
.
├── index.html                  # project page (GitHub Pages)
├── explainer.html              # plain-language visual walkthrough
├── static/                     # css, js, paper figures for both pages
├── reproducibility/
│   ├── README.md               # run instructions and scope of claims
│   ├── notebooks/              # GPU notebooks (Kaggle 2×T4)
│   ├── scripts/                # CPU audits and figure generation
│   ├── results/                # frozen CSV/JSON outputs
│   ├── requirements.txt        # pinned CPU environment
│   └── requirements-gpu.txt
├── CITATION.cff
├── LICENSE                     # code: MIT
└── LICENSE-SITE.md             # website: CC BY-SA 4.0 (adapted from Nerfies)
```

The site is static and needs no build step. To preview it locally, run `python -m http.server 8000` in the repository root and open `http://localhost:8000/`.

## Scope and limitations

- **Next-token behavior.** The main metric is forward KL between the native and intervened next-token distributions, not a benchmark of semantic steering success.
- **What was varied.** The crossed design varies the whole natural receiver branch, not the final-token residual vector in isolation from everything later attention can use.
- **Models.** Final-token MLP interventions in one Qwen3-8B and one Mistral-7B checkpoint. The six Pythia runs replicate ordinary transplants, not the crossed experiment.
- **FP32 audit.** The downstream suffix is recomputed in FP32 from states cached by the FP16 prefix. It validates receiver ordering and is not a full-model FP32 reproduction.
- **Receiver-specific maps.** They generalize to held-out *displacements for already observed receivers*, not to new receivers, and are not semantic operators.
- **Receiver-only baseline.** It is strong, especially in Mistral. The residual association remains positive after removing receiver effects, but superiority over the baseline is not established.
- **Lower dose.** Agreement at 0.1× dose does not show that crossed activations stay on the natural activation manifold.
- **Persistence.** Teacher-forced continuation is not free generation.

## Citation

```bibtex
@inproceedings{nehan2026transformer,
  title     = {Transformer {MLP} Transplants Depend on the Receiving State},
  author    = {Muhammed Nehan},
  booktitle = {The 7th Muslims in ML (MusIML) Workshop at NeurIPS 2026},
  year      = {2026},
  url       = {https://openreview.net/forum?id=tEGkJ4J3o7}
}
```

GitHub's **Cite this repository** button uses [`CITATION.cff`](CITATION.cff).

## License

Research scripts and notebooks: [MIT](LICENSE). Website source: [CC BY-SA 4.0, adapted from Nerfies](LICENSE-SITE.md). Model, dataset and third-party notices: [`reproducibility/THIRD_PARTY_NOTICES.md`](reproducibility/THIRD_PARTY_NOTICES.md). The frozen experimental outputs and research figures are not relicensed by the code license.
