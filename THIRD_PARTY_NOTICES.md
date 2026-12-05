# Third-party notices

- [NCHS 2022 U.S. life tables](docs/data-sources.md): U.S. government work, public domain. Citation retained. 303 data rows.
- Ubuntu worker base, used only when the optional Podman image is built: upstream package licences, pinned in the worker documentation, pulled rather than vendored.
- [R](https://www.r-project.org/Licenses/): GPL. The optional container installs pinned `r-base-core`. The host fallback uses whatever `Rscript` is on `PATH`. R is not copied into this source tree.
- [pytest](https://github.com/pytest-dev/pytest): MIT, test-only, not vendored.
- The public browser demo has no third-party scripts, fonts, or analytics. It uses the browser’s Web Crypto and the files in `demo/`.
