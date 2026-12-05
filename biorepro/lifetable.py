"""Rebuild published U.S. life-table columns from q(x), L(x), and the radix.

The browser demo uses the same recurrence. Published l, d, T, and e are
comparison targets, not inputs. This is the arithmetic of a life table, not
a re-estimate from raw deaths.
"""

from __future__ import annotations

import csv
import math
from pathlib import Path

RADIX = 100_000
PRINTED_E0 = {"total": "77.5", "male": "74.8", "female": "80.2"}
COLUMNS = ("lx", "dx", "Tx", "ex")


def load(path: Path) -> dict[str, list[dict[str, float]]]:
    groups: dict[str, list[dict[str, float]]] = {"total": [], "male": [], "female": []}
    with path.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            groups[row["group"]].append(
                {"age": int(row["age"]), **{key: float(row[key]) for key in ("qx", "lx", "dx", "Lx", "Tx", "ex")}}
            )
    for name, rows in groups.items():
        rows.sort(key=lambda item: item["age"])
        if [item["age"] for item in rows] != list(range(101)):
            raise ValueError(f"{name} does not contain ages 0 through 100")
    return groups


def construct(rows: list[dict[str, float]]) -> list[dict[str, float]]:
    survivors = [float(RADIX)]
    deaths: list[float] = []
    for age in range(100):
        died = survivors[age] * rows[age]["qx"]
        deaths.append(died)
        survivors.append(survivors[age] - died)
    deaths.append(survivors[100] * rows[100]["qx"])
    person_years = [0.0] * 101
    person_years[100] = rows[100]["Lx"]
    for age in range(99, -1, -1):
        person_years[age] = person_years[age + 1] + rows[age]["Lx"]
    built = []
    for age, row in enumerate(rows):
        built.append(
            {
                "age": age,
                "rebuilt_lx": survivors[age],
                "rebuilt_dx": deaths[age],
                "rebuilt_Tx": person_years[age],
                "rebuilt_ex": person_years[age] / survivors[age],
                "lx": row["lx"],
                "dx": row["dx"],
                "Tx": row["Tx"],
                "ex": row["ex"],
            }
        )
    return built


def column_error(built: list[dict[str, float]], column: str) -> dict[str, float]:
    diffs = [row[f"rebuilt_{column}"] - row[column] for row in built]
    abs_diffs = [abs(value) for value in diffs]
    worst = max(range(101), key=lambda index: abs_diffs[index])
    return {
        "max_abs": abs_diffs[worst],
        "rmse": math.sqrt(sum(value * value for value in diffs) / len(diffs)),
        "worst_age": worst,
    }
