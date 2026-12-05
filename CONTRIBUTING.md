# Contributing

Issues and pull requests are welcome. Keep changes small and say which behavior they affect.

## Local check

Python 3.11 or newer, and R (`Rscript` on `PATH`):

```bash
python3 -m venv .venv
.venv/bin/pip install -e ".[dev]"
.venv/bin/python -m compileall -q biorepro tests
.venv/bin/pytest -q
node --test demo/tests/*.test.mjs
.venv/bin/biorepro demo --engine host --output outputs/demo
```

`outputs/demo/demo.json` should report `"status": "pass"`. One pytest is skipped when the Podman image is absent. That test checks the memory cgroup.

Optional container path, on Linux with rootless Podman:

```bash
scripts/build_worker.sh
.venv/bin/biorepro demo --engine podman --output outputs/demo
```

`make demo` serves the browser page at `http://127.0.0.1:8001`.

Pre-commit hooks are listed in `.pre-commit-config.yaml`. Install them with `pre-commit install` if you use the tool.

## Rules

- The life-table page uses the pinned NCHS extract. Do not replace it with invented rows. A new public file needs a source, a licence, a row count, and a SHA-256 in `docs/data-sources.md`, and the measured error in `docs/validation.md`.
- The shipped command-line example stays synthetic and aggregate. Do not add patient-level rows, identifiers, or credentials.
- A new fixture needs a manifest, SHA-256 hashes, an allowlisted entry point, and an oracle a reviewer can recompute.
- If you change `deploy/Containerfile` or the analysis script, update the manifest hashes in the same change.
- Numerical agreement is agreement with the oracle or the workbook under the declared tolerance. Do not describe it as clinical validation.
- Do not claim the host engine has Podman’s network namespace or memory cgroup.

## Licences

This repository is MIT. Do not vendor GPL R or the Ubuntu root filesystem into git. The worker image installs them at build time. R on the host is the same situation: it is installed by the system, not copied into this tree.
