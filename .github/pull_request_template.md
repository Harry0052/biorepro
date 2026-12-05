## Summary

- What changed for a reader of the life table or the local harness?
- Which engine did you run (`host`, `podman`, or both)?

## Evidence

- [ ] `pytest` passed, or the skip reason is stated
- [ ] `node --test demo/tests/*.test.mjs` passed
- [ ] `biorepro demo --engine host` exited 0, or Podman was used and the evidence packet is described
- [ ] Any new number in the README or the demo is computed from `demo/data/life-table.csv` or from the synthetic oracle, and `docs/validation.md` matches it

## Data

Do not add patient-level rows. A new public extract needs a source, a licence, a row count, and a SHA-256 in `docs/data-sources.md`.
