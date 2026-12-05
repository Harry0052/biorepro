"""Extract three fixed NCHS life-table workbooks into an auditable local bundle."""
from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Publications/NVSR/74-02/"
REPORT = "https://www.cdc.gov/nchs/data/nvsr/nvsr74/nvsr74-02.pdf"
SOURCES = {
    "total": (1, "04e961f8668f1e863ca5bcd53586eec4b65735c89eb1a4301361f71d35a9d0fd"),
    "male": (2, "3b4be1cd02973474d59a30a3cceb0fe8bae88add78ff478b79ca7c9105b2e227"),
    "female": (3, "d00c7ddf1b945918c67126f03f77a89e8ea9168500195e94679b4ab43ed412ed"),
}
NS = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
COLUMNS = "qx lx dx Lx Tx ex".split()
HEADER = ["group", "age", *COLUMNS]
BYTE_LIMIT = 256_000


def sha(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def parse(payload: bytes) -> list[list[str]]:
    with ZipFile(io.BytesIO(payload)) as book:
        strings = ET.fromstring(book.read("xl/sharedStrings.xml"))
        shared = ["".join(t.text or "" for t in v.findall(".//x:t", NS))
                  for v in strings.findall("x:si", NS)]
        sheet = ET.fromstring(book.read("xl/worksheets/sheet1.xml"))
    output = []
    for row in sheet.findall("x:sheetData/x:row", NS):
        values = {}
        for cell in row.findall("x:c", NS):
            raw = cell.findtext("x:v", namespaces=NS)
            if raw is not None:
                column = re.sub(r"\d+$", "", cell.attrib["r"])
                values[column] = shared[int(raw)] if cell.get("t") == "s" else raw
        number = int(row.attrib["r"])
        if number == 3 and [values.get(c) for c in "BCDEFG"] != COLUMNS:
            raise ValueError("Unexpected NCHS column headings")
        if number not in range(4, 105):
            continue
        age = len(output)
        label = f"{age}–{age + 1}" if age < 100 else "100 and over"
        if values.get("A") != label:
            raise ValueError("Unexpected age band")
        decimals = [Decimal(values[c]) for c in "BCDEFG"]
        if not all(value.is_finite() and value >= 0 for value in decimals):
            raise ValueError("Invalid demographic statistic")
        if not (0 <= decimals[0] <= 1 and 0 < decimals[1] and decimals[2] <= decimals[1]):
            raise ValueError("Inconsistent probability or counts")
        output.append([str(age), *[format(n, "f") for n in decimals]])
    if len(output) != 101:
        raise ValueError("Unexpected age row count")
    return output


def ingest(source_dir: Path | None, output: Path) -> None:
    output.mkdir(parents=True, exist_ok=True)
    csv_buffer = io.StringIO(newline="")
    writer = csv.writer(csv_buffer, lineterminator="\n")
    writer.writerow(HEADER)
    manifest = {"report": REPORT, "year": 2022, "archive": {}, "row_count": 303,
                "license": "U.S. federal government work; standard NCHS attribution applies."}
    for group, (index, expected_hash) in SOURCES.items():
        filename = f"Table{index:02}.xlsx"
        url = BASE + filename
        if source_dir is None:
            with urlopen(url, timeout=45) as req:
                payload = req.read(BYTE_LIMIT + 1)
        else:
            payload = (source_dir / filename).read_bytes()
        if len(payload) > BYTE_LIMIT or sha(payload) != expected_hash:
            raise ValueError(f"Source size or hash validation failed for {filename}")
        writer.writerows([group, *row] for row in parse(payload))
        manifest["archive"][group] = {"url": url, "sha256": expected_hash,
                                      "path": "xl/worksheets/sheet1.xml", "cells": "A4:G104"}
    payload = csv_buffer.getvalue().encode()
    manifest["extract_sha256"] = sha(payload)
    (output / "life-table.csv").write_bytes(payload)
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--source-dir", type=Path)
    cli.add_argument("--output", type=Path, default=ROOT / "demo/data")
    options = cli.parse_args()
    ingest(options.source_dir, options.output)
