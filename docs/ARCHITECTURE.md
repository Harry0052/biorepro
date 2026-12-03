# Architecture

```mermaid
flowchart TD
 A[Official NCHS XLSX tables] --> B[Fixed-sheet ETL and SHA-256 validation]
 B --> C[Versioned aggregate CSV and manifest]
 C --> D[Browser verification and typed age-row parse]
 D --> E[Two fixed ratios and per-cell tolerance audit]
 E --> F[Trace workbook cells and export CSV or JSON]
 G[Synthetic aggregate CLI fixture] --> H[Declares pinned artifacts and isolation]
 H --> I[Reviewed code in offline rootless worker]
 I --> J[CSV comparator and separate local evidence packet]
```

The public demo has static assets and no stateful API or arbitrary file upload.
The Linux worker is not exposed on the hosted Site. The optional Pages mirror
is declared in `.github/workflows/pages.yml` and activates only after the
owner configures Pages and sets `PUBLISH_GITHUB_PAGES=true`.
