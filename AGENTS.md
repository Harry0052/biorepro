# BioRepro development

- Public browser lab: `make demo` and `make demo-test`.
- Rebuild official aggregate extract: `python3 scripts/fetch_data.py`.
- Python CLI and vetted container tests: see the README; retain the offline runner restrictions.
- Keep this project restricted to statistical table reproduction, without personal records,
  live experimentation, arbitrary executable inputs, or medical recommendations.
- Before a pull request run targeted tests, `git diff --check`, and verify the entry point.
