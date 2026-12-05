# Data sources

## Published life tables

Elizabeth Arias, Jiaquan Xu, and Kenneth Kochanek. [*United States Life Tables, 2022*](https://www.cdc.gov/nchs/data/nvsr/nvsr74/nvsr74-02.pdf). National Vital Statistics Reports 74(2), April 8, 2025. National Center for Health Statistics.

The abstract states: “In 2022, the overall expectation of life at birth was 77.5 years.” It also states that life expectancy at birth was 74.8 years for males and 80.2 years for females. Those one-decimal figures are what the browser checks after rebuilding the workbook cells. The 1.1-year increase from 76.4 in 2021 is the report’s comparison. This repository does not contain the 2021 tables and does not recompute that change.

Tables 1–3 (total, male, female) are U.S. government work and are in the public domain under 17 U.S.C. § 105. NCHS asks authors to cite the report. This project is not a CDC or NCHS product and does not speak for either agency.

| Item | Value |
| --- | --- |
| Extract | `demo/data/life-table.csv` |
| Data rows | 303 (101 ages × 3 populations) |
| Numeric values | 1,818 (six columns × 303 rows: qₓ, lₓ, dₓ, Lₓ, Tₓ, eₓ) |
| Header row | 1, not counted in the 303 |
| Licence | U.S. government work, public domain |
| Extract SHA-256 | `76fa513d898b3ec53ff4a2687b49abb7183568db356b9729a68f64b148a350c4` |
| Workbooks fetched | 3 December 2026 |

Workbook checksums, sheet, and cells are in [`demo/data/manifest.json`](../demo/data/manifest.json).

| Population | File | SHA-256 |
| --- | --- | --- |
| Total | [Table01.xlsx](https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Publications/NVSR/74-02/Table01.xlsx) | `04e961f8668f1e863ca5bcd53586eec4b65735c89eb1a4301361f71d35a9d0fd` |
| Male | [Table02.xlsx](https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Publications/NVSR/74-02/Table02.xlsx) | `3b4be1cd02973474d59a30a3cceb0fe8bae88add78ff478b79ca7c9105b2e227` |
| Female | [Table03.xlsx](https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Publications/NVSR/74-02/Table03.xlsx) | `d00c7ddf1b945918c67126f03f77a89e8ea9168500195e94679b4ab43ed412ed` |

Regenerate the extract from those workbooks, or from a directory that already holds them:

```sh
python3 scripts/fetch_data.py
python3 scripts/fetch_data.py --source-dir /path/to/workbooks
```

The script checks each workbook hash before reading sheet 1, cells A4:G104. It does not run workbook macros or formulas. The CSV keeps the stored workbook decimals rather than the one-decimal figures printed in the PDF.

The browser rebuild uses only qₓ, Lₓ, and a radix of 100,000. Published lₓ, dₓ, Tₓ, and eₓ are comparison targets. The workbooks do not include the separation factors that produced Lₓ, so person-years stay an input. Raw death counts, census population, and Medicare records are described in the report and are not in this repository.

## Synthetic command-line fixture

`fixtures/office-wellness` is an original synthetic example: six group rows and a pooled mean of daily steps. Generation seed `20261123`. It has no DOI because it is not a published dataset. It is not used by the life-table page. The hand calculation is `fixtures/office-wellness/ORACLE.md`. The fixture is released with this repository under the MIT licence.
