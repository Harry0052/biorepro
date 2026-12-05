# BioRepro

**Live demo:** [https://harry0052.github.io/biorepro/](https://harry0052.github.io/biorepro/)

Secondary copy: [biorepro-demo.harrymalhi.chatgpt.site](https://biorepro-demo.harrymalhi.chatgpt.site/)

[![CI](https://github.com/Harry0052/biorepro/actions/workflows/ci.yml/badge.svg)](https://github.com/Harry0052/biorepro/actions/workflows/ci.yml)
[![Pages](https://github.com/Harry0052/biorepro/actions/workflows/pages.yml/badge.svg)](https://github.com/Harry0052/biorepro/actions/workflows/pages.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Python 3.11+ harness, with a static JavaScript demo and an optional R worker. The browser rebuilds the official 2022 U.S. life expectancy at birth from National Center for Health Statistics (NCHS) life tables. The local command reruns one small synthetic table, with Podman when a reviewed image is present and with host `Rscript` otherwise.

In the 2022 period life table, a girl was **2.98 times** as likely as a boy to reach age 100: **2,242.5** female survivors per 100,000, and **753.4** male survivors. The same tables print life expectancy at birth as **77.5 years**. Rebuilt in the browser from the probabilities of dying and the person-years, the total-population figure is **77.45694 years**, against the workbook cell **77.45695 years** (absolute residual **0.0000045 years**). Both round to 77.5. Source: Arias, Xu, and Kochanek, *United States Life Tables, 2022*, National Vital Statistics Reports 74(2), Tables 1–3. Public-domain U.S. government work. 303 age rows.

![BioRepro demo, with the age-100 finding and the rebuilt 77.5 years](docs/images/demo-desktop.png)

This is a period life table for a hypothetical cohort. It is not a forecast for a particular child, and it is not medical advice.

## Architecture

```mermaid
flowchart TD
  A[NCHS Tables 1 to 3 workbooks] --> B[Pinned CSV, 303 age rows]
  B --> C[Browser checks SHA-256]
  C --> D["Rebuild l, d, T, e from q, L, and radix 100,000"]
  D --> E[Compare with the published cells]
  E --> F[77.5 years and the age-100 ratio]
  G[Synthetic fixture] --> H{Engine}
  H -->|Reviewed image present| I[Rootless Podman, network off]
  H -->|Otherwise| J[Host Rscript]
  I --> K[Evidence packet]
  J --> K
```

The public page is static. It does not upload files or run R. Podman remains the isolated path for the synthetic fixture. Host `Rscript` is the fallback used by CI: it enforces the timeout and the output-size cap, and the evidence packet says that it does not create a network namespace or a memory cgroup.

## Browser demo

```bash
make demo
```

Open `http://127.0.0.1:8001`. The same files are what GitHub Pages serves from `/biorepro/`. Asset links are relative, so the page resolves its CSV next to itself.

```bash
make demo-test
```

That runs the Node.js tests. They check the pinned SHA-256, the rebuild of 77.5, 74.8, and 80.2 years, and the age-100 ratio.

## Local harness

The command-line fixture is synthetic on purpose: six workplace groups and a hand-calculated mean of daily steps. It is not the life table, and it is not a health study. Details are in `fixtures/office-wellness/ORACLE.md`.

Host R, which CI uses:

```bash
python3 -m venv .venv
.venv/bin/pip install -e ".[dev]"
sudo apt-get install -y r-base-core
.venv/bin/pytest -q
.venv/bin/biorepro demo --engine host --output outputs/demo
```

`outputs/demo/demo.json` should contain `"status": "pass"` and `"engine": "host"`.

Podman, when you want the container isolation:

```bash
scripts/build_worker.sh
.venv/bin/biorepro demo --engine podman --output outputs/demo
```

`--engine auto` uses that image when it is present and host `Rscript` otherwise. The memory-cgroup check runs only with Podman, because the host process cannot apply the same limit without risking R startup. `docs/validation.md` records what each path does and does not enforce.

## Project documents

- [Data sources](docs/data-sources.md) — NCHS citation, licence, row count, checksums
- [Validation](docs/validation.md) — residuals against the workbook, and the host-engine run
- [Architecture](docs/ARCHITECTURE.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)
- [Changelog](CHANGELOG.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)
