# Data sources

Elizabeth Arias, Jiaquan Xu, and Kenneth Kochanek. [*United States Life Tables,
2022*](https://www.cdc.gov/nchs/data/nvsr/nvsr74/nvsr74-02.pdf). National Vital
Statistics Reports 74(2), April 8, 2025. National Center for Health Statistics
(NCHS), National Vital Statistics System.

Tables 1–3 (total, male, female) are [public-domain U.S. federal publication
material](https://www.cdc.gov/nchs/products/citations.htm). The repository
preserves source attribution and does not imply CDC or NCHS endorsement.
The [pinned manifest](../demo/data/manifest.json) records exact workbook URLs,
SHA-256 checksums, sheet location, extracted cells and derived CSV checksum.
Access date: December 3, 2026.

```sh
python3 scripts/fetch_data.py
```

For offline regeneration, provide the three previously downloaded workbook
files with `--source-dir /path/to/sources`. Each workbook hash is validated
before parsing the fixed worksheet. The narrow extract preserves the
workbook's underlying stored decimals without converting them to the
printed PDF's smaller precision. It contains 303 aggregate age rows and
1,818 published numeric estimates, not personal records. No arbitrary
files, macros, formulas, linked sheets, web scripts, or original analysis
code are executed. Browser runs use a local static extract and compare its
bytes to a code-pinned hash before evaluating either ratio.
