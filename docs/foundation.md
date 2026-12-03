# Foundations

- **Python standard library** and **pytest** remain the local harness and
  test stack. An application with one reviewed entry point needs neither
  a workflow scheduler (Snakemake) nor dependency downloads during a run.
- **R** remains the pinned worker runtime. **Rootless Podman** retains
  the existing network-disabled execution configuration. The worker
  does not accept arbitrary packages, images, or scripts. A generic
  Rocker image was not substituted for the explicitly reviewed base.
- **Standard browser APIs** are sufficient for an independent replay of two
  fixed ratios on a published statistical table. Web Crypto verifies bytes
  before the data is parsed. Native `node:test` covers the deterministic
  browser engine without introducing runtime dependencies. This browser
  lab does not run R or reproduce the offline synthetic worker's isolation test.
- The output differences are descriptive error measures, not tests of
  population differences or confidence bounds on life expectancy.
