"""Cross-check the life-table rebuild in Python. The browser uses the same recurrence."""

from pathlib import Path

from biorepro.lifetable import PRINTED_E0, column_error, construct, load

ROOT = Path(__file__).resolve().parents[1]
TABLE = ROOT / "demo" / "data" / "life-table.csv"


def test_extract_has_the_published_row_count():
    text = TABLE.read_text(encoding="utf-8")
    assert text.startswith("group,age,qx,lx,dx,Lx,Tx,ex\n")
    assert len(text.strip().splitlines()) == 304


def test_rebuilt_life_expectancy_matches_the_printed_report():
    groups = load(TABLE)
    for name, printed in PRINTED_E0.items():
        built = construct(groups[name])
        rebuilt = built[0]["rebuilt_ex"]
        published = built[0]["ex"]
        assert f"{rebuilt:.1f}" == printed
        assert f"{published:.1f}" == printed
        assert abs(rebuilt - published) < 1e-5
        error = column_error(built, "ex")
        assert error["max_abs"] < 2e-5


def test_survivors_deaths_and_person_years_stay_inside_the_report_tolerance():
    groups = load(TABLE)
    limits = {"lx": 0.05, "dx": 0.002, "Tx": 0.5}
    for rows in groups.values():
        built = construct(rows)
        for column, limit in limits.items():
            assert column_error(built, column)["max_abs"] < limit


def test_age_100_sex_ratio_and_the_age_81_cohort():
    groups = load(TABLE)
    female = groups["female"][100]["lx"]
    male = groups["male"][100]["lx"]
    ratio = female / male
    assert round(ratio, 2) == 2.98
    assert 2242 < female < 2243
    assert 753 < male < 754
    total = groups["total"]
    assert total[81]["lx"] > 50_000
    assert total[82]["lx"] < 50_000


def test_zeroing_published_expectancy_does_not_change_the_rebuild():
    groups = load(TABLE)
    for row in groups["total"]:
        row["ex"] = 0.0
        row["lx"] = 1.0
        row["dx"] = 0.0
        row["Tx"] = 0.0
    built = construct(groups["total"])
    assert f"{built[0]['rebuilt_ex']:.1f}" == "77.5"
    assert built[0]["ex"] == 0.0
