# Validation

Checked on 4 December 2026. Two separate things are measured here. The browser rebuilds a published life table. The command-line demo reruns a synthetic steps table. A match is numerical agreement under a stated tolerance. It is not a clinical validation, and it is not a forecast for any person.

## Published life expectancy

Method, shared by `demo/core.mjs` and `biorepro/lifetable.py`:

1. Radix l₀ = 100,000.
2. Deaths and survivors from the official probability of dying only: dₓ = lₓ × qₓ and lₓ₊₁ = lₓ − dₓ. At age 100, qₓ is 1.
3. Person-years above each age: Tₓ is the sum of official Lᵧ for every age y at or above x. Separation factors are not a column in Tables 1–3, so Lₓ is an input.
4. Life expectancy eₓ = Tₓ / lₓ, using the rebuilt Tₓ and lₓ.
5. Compare rebuilt lₓ, dₓ, Tₓ, and eₓ with the workbook. The published expectancy column is not an input. A test sets that column to zero and the rebuilt total-population figure still rounds to 77.5.

The NCHS abstract prints 77.5, 74.8, and 80.2 years. The rebuild matches those one-decimal figures.

| Population | Rebuilt e₀ (years) | Workbook e₀ (years) | Absolute residual (years) | Largest |e| gap | Age of that gap | Cells outside 0.00002 years | Cells outside 0.000005 years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Total | 77.45694282 | 77.45694733 | 0.00000450 | 0.00001211 | 11 | 0 of 101 | 43 of 101 |
| Male | 74.80831975 | 74.80831909 | 0.00000066 | 0.00000881 | 2 | 0 of 101 | 5 of 101 |
| Female | 80.20082093 | 80.20082092 | 0.00000001 | 0.00000921 | 58 | 0 of 101 | 31 of 101 |

Root-mean-square gap in life expectancy: total 0.00000539 years, male 0.00000265 years, female 0.00000433 years.

The other rebuilt columns, at the report tolerance (0.05 survivors, 0.002 deaths, 0.5 person-years), also have zero cells outside tolerance. The largest absolute gaps observed were 0.032 survivors (female), 0.00112 deaths (total), and 0.249 person-years (male). Those are accumulated rounding along the recurrence, not a different published expectancy.

Report-precision comparisons: 3 populations × 101 ages × 4 columns = 1,212 cells, all inside the tolerances above.

Age-100 survivorship, read from the workbook and not rebuilt: female l₁₀₀ = 2,242.4814 per 100,000, male l₁₀₀ = 753.3729, ratio 2.9766, which rounds to 2.98. In the total table, l₈₁ = 52,170.1484, which is above half of the 100,000 radix, and l₈₂ = 49,235.3672, which is below half. Life expectancy at birth, 77.5 years, is the mean of a distribution that still has more than half of the cohort alive at age 81.

`node --test demo/tests/*.test.mjs` — 9 passed. `pytest` includes `tests/test_life_table.py`, which repeats the same recurrence in Python.

What this does not show:

- The 1.1-year increase from 2021. The report states it. These files do not include 2021.
- A reconstruction of qₓ from death certificates, population estimates, or Medicare. Those are upstream of the published probabilities.
- Separation factors. Lₓ is taken from the workbook.

## Synthetic fixture, host engine

The command-line example remains the synthetic office-wellness table. On this machine Podman was not installed. Rscript was 4.3.3, the same release the container recipe pins. CPython was 3.12.3.

```text
pytest -q
41 passed, 1 skipped in 2.95s
```

The skipped test is `test_memory_limit_is_not_a_numeric_disagreement`. It needs the Podman memory cgroup. The host engine does not apply that cap: a virtual-memory limit tight enough to imitate a 32 MiB cgroup also stops R from starting, so pretending otherwise would mislabel a startup failure.

```text
biorepro demo --engine host --output outputs/demo
```

Exit 0, `"status": "pass"`, `"engine": "host"`. The clean rerun matched the oracle. The perturbed oracle named only `walk_challenge` / `mean_steps`, absolute difference 0.25 against tolerance 0.01. The missing-column fixture was rejected and no worker was created. The host evidence file states that the run did not create a network namespace, a user namespace, or a memory cgroup. Timeout and output size were enforced.

CI on GitHub-hosted Ubuntu 24.04 installs `r-base-core` and runs that host path. It does not install Podman.

Podman is still available locally: `scripts/build_worker.sh`, then `--engine podman`. The argv tests still check `--network=none`, a non-zero uid, `--read-only`, `--cap-drop=ALL`, the timeout, and the memory flag. A previous container run, on 23 November 2026, is described in the git history of this file. It was not repeated for this pass.

## Limits that remain

- Rebuilding the container can change the apt-layer digest. The recipe check is the base layer, the base-digest label, and the Containerfile hash. The host path does not use an image, so `reference_digest_match` is null there.
- Host mode will run the reviewed script with the network stack of the machine. The script is base R with no network calls, and a manifest that asks for any network other than `none` is still rejected before a process starts. That is a policy check, not a network namespace.
- The life-table residual is descriptive. It is not a confidence interval.
