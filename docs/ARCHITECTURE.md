# Architecture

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

The public demo is the `demo/` directory. GitHub Pages publishes that directory at `/biorepro/`. Fetches are relative to the module URL, so the same files work from the site root on a local server and from the project path on Pages.

The life-table rebuild does not call R and does not accept an uploaded script. The synthetic fixture is a separate path. `auto` prefers the reviewed Podman image and otherwise uses host `Rscript`. The evidence packet names which one ran.
