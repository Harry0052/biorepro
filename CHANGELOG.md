# Changelog

## 0.2.0

- The browser rebuilds the 2022 U.S. life table from the official probabilities of dying, the official person-years, and a radix of 100,000, then compares survivors, deaths, person-years, and life expectancy with the NCHS workbook. Life expectancy at birth rounds to the published 77.5, 74.8, and 80.2 years.
- The first screen states a figure computed from those tables: at age 100, female survivorship was 2.98 times male survivorship.
- Podman is optional. `--engine host` runs the reviewed R script with `Rscript` and says, in the evidence packet, which isolation limits it does not enforce. `--engine auto` uses Podman when the reviewed image is present. CI uses the host path.
- GitHub Pages workflow publishes `demo/` with `configure-pages`, `upload-pages-artifact`, and `deploy-pages`.

## 0.1.0

First working release of the office-wellness reproduction harness.

- Manifest validation for the synthetic group-level fixture, including hashes, isolation policy, and schema checks.
- Typed endpoint comparison with absolute and relative tolerances. Missing values stay distinct from zeros.
- Rootless Podman rerun of the reviewed R script with networking disabled, a non-root user, read-only inputs, and timeout, memory, and output-size caps.
- `biorepro demo` writes a clean evidence packet, a perturbed-cell comparison, and the rejection of the missing-column fixture.
- Reference image digest `sha256:b2b0f3e7747a54ad426f7041c81decc7d82fe217ca335c19cf1def853f74cbd2` for the vetted build. A rebuild may differ in the apt layer; the base layer and Containerfile hash must still match.
