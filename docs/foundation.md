# Foundations

- **Python standard library** and **pytest** are the local harness and its tests. The life-table recurrence is also implemented in Python so the published 77.5-year result is checked without a browser.
- **JavaScript**, with no runtime dependencies, is the public demo. Web Crypto checks the CSV bytes before the recurrence runs. Node’s built-in test runner covers that file.
- **R** is the reviewed calculator for the synthetic fixture. **Podman** is optional. When the reviewed image is absent, the same `analyze.R` entry point runs under `Rscript` on the host. CI uses that host path and does not install Podman.
- The browser does not run R, and the host path does not claim the container’s network namespace or memory cgroup.
