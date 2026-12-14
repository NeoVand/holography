"""Build a portable teaching and replication archive from a fixed file list.

Usage from the repository root
  python3 tools/teaching_kit.py destination.zip
The command leaves an existing archive alone. Pages builds use a fresh directory.
"""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
ORBIT = (
    "paper.pdf", "supplement.pdf", "students.pdf", "worksheet.pdf",
    "paper.tex", "supplement.tex", "pair.tex", "holonomy.tex",
    "worksheet.tex", "students.tex", "physics.js", "pair.js", "render.js", "detectors.js"
)
TOOLS = ("test_orbits.mjs", "test_paper.mjs", "test_pair.py", "verify_manuscript.py", "teaching_kit.py")
DATA = ("measurements.ipynb", "peaks.csv", "sweep.csv", "summary.json")
FILES = ("SUBMISSION.md", "research/README.md", *("site/orbits/"+x for x in ORBIT),
         *("tools/"+x for x in TOOLS), *("research/"+x for x in DATA))


def kit_payloads():
    contents = {}
    for name in FILES:
        path = (ROOT / name).resolve(strict=True)
        if path != ROOT / name or not path.is_file():
            raise ValueError(f"Invalid archive member {name}")
        contents[name] = path.read_bytes()
    summary = json.loads(contents["research/summary.json"])
    sweep = list(csv.DictReader(io.StringIO(contents["research/sweep.csv"].decode())))
    profiles = list(csv.DictReader(io.StringIO(contents["research/peaks.csv"].decode())))
    if len(sweep) != 1891 or summary["grid_points"] != len(sweep) or len(profiles) != 181:
        raise ValueError("Incomplete teaching data")
    if sum(bool(row["oblique_K"]) for row in sweep) != summary["cross_checks"] or summary["cross_checks"] != 12:
        raise ValueError("Missing oblique checks")
    if json.loads(contents["research/measurements.ipynb"])["nbformat"] != 4:
        raise ValueError("Expected Jupyter notebook format 4")
    contents["START-HERE.md"] = contents["research/README.md"]
    contents["SHA256SUMS"] = "".join(
        f"{hashlib.sha256(contents[name]).hexdigest()}  {name}\n"
        for name in sorted(contents)).encode()
    return contents


def write_kit(destination):
    payloads = kit_payloads()
    with ZipFile(destination, mode="x") as archive:
        for name, data in sorted(payloads.items()):
            # Fixed metadata and order. No local timestamps or absolute paths.
            item = ZipInfo(name)
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(destination) as archive:
        for name, expected in payloads.items():
            if archive.read(name) != expected:
                raise ValueError(f"Kit verification failed for {name}")
    print(f"Verified teaching kit with {len(payloads)} files")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    write_kit(parser.parse_args().destination)

