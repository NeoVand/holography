#!/usr/bin/env python3
"""Build the course, verify media and serve a private local preview. Python 3.9+."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import sys
import tempfile
import zipfile

from teaching_kit import write_kit

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "site"
MEDIA = ROOT / "media"
OUTPUT = ROOT / "_site"
MANIFEST = json.loads((MEDIA / "manifest.json").read_text(encoding="utf-8"))
BLOCK = 1024 * 1024


def check(condition, detail):
    if not condition:
        raise ValueError(detail)


def valid_path(root, relative):
    p = root / relative
    check(root.resolve() in p.resolve().parents, "Unsafe path " + str(relative))
    return p


def hash_file(path):
    result = hashlib.sha256()
    with path.open("rb") as f:
        for buf in iter(lambda: f.read(BLOCK), b""):
            result.update(buf)
    return result.hexdigest()


def import_media(folder):
    """Optional preparation for the edition without the original video bytes."""
    for film in MANIFEST["films"]:
        path = valid_path(folder, film["file"])
        check(path.is_file(), f"Missing {path}. Provide the directory containing both original MP4s.")
        check(path.stat().st_size == film["bytes"] and hash_file(path) == film["sha256"],
              f"{path.name} does not match the full-quality original. Nothing has been changed.")
    for film in MANIFEST["films"]:
        with (folder / film["file"]).open("rb") as f:
            for part in film["chunks"]:
                data = f.read(part["bytes"])
                check(hashlib.sha256(data).hexdigest() == part["sha256"], "Input changed during import")
                target = valid_path(MEDIA, part["file"])
                target.parent.mkdir(exist_ok=True)
                target.write_bytes(data)
        print("Prepared", film["file"])


def assemble(film, destination=None):
    """Rejoin raw bytes in manifest order, checking every piece and the final MP4."""
    total = 0
    whole = hashlib.sha256()
    for part in film["chunks"]:
        path = valid_path(MEDIA, part["file"])
        hint = "Restore the missing media folder."
        if film["file"].endswith(".mp4"):
            hint += " You may also run python3 tools/course.py import-media PATH_TO_FILMS"
        check(path.is_file() and not path.is_symlink(), f"Missing media/{part['file']}. {hint}")
        check(path.stat().st_size == part["bytes"], f"Wrong size for {path}. {hint}")
        check(0 < part["bytes"] <= MANIFEST["chunk_bytes"], f"Bad chunk size for {path}")
        piece = hashlib.sha256()
        with path.open("rb") as chunk:
            for buf in iter(lambda: chunk.read(BLOCK), b""):
                whole.update(buf)
                piece.update(buf)
                total += len(buf)
                if destination is not None:
                    destination.write(buf)
        check(piece.hexdigest() == part["sha256"], f"Corrupt media/{part['file']}. {hint}")
    check(total == film["bytes"] and whole.hexdigest() == film["sha256"],
          "Original file integrity check failed for " + film["file"])
    print(f"Verified {film['file']}  {total:,} bytes  SHA-256 {whole.hexdigest()}")


def prepare_practice(staging):
    """Add online views while preserving the hash-checked standalone edition."""
    lab = (staging / "Holography-Lab.html").read_text(encoding="utf-8")
    check(all(lab.count(tag) == 1 for tag in ("</head>", "<body>", "<header>", "</header>")),
          "Missing practice insertion point")
    # Online, reuse the course fonts and keep the offline sidebar's styles
    # (including its mobile hide rule) away from the shared navigation.
    lab = re.sub(r"(?m)^@font-face\{.*\}\n", "", lab)
    lab = re.sub(r"(?m)^([ \t]*)nav\b", r"\1.shell nav", lab)
    lab = lab.replace("</head>", '<link rel="icon" href="assets/mark.svg">\n'
                                 '<link rel="stylesheet" href="space.css">\n'
                                 '<link rel="stylesheet" href="exercises.css">\n'
                                 '<link rel="stylesheet" href="navigation.css">\n'
                                 '<script defer src="navigation.js"></script>\n'
                                 '<script type="module" src="practice.js"></script>\n</head>')
    lab = lab.replace("<body>", '<body>\n<header class="coursebar" data-page="practice">'
                                '<a href="./">Home</a><a href="./#experiments">Experiments</a></header>')
    lab = re.sub(r"<header>.*?</header>", '<div class="practice-intro"><h1>Practice</h1>'
                 '<span id="position"></span><span class="pips" id="pips" aria-hidden="true"></span></div>',
                 lab, flags=re.S)
    lab = lab.replace("The holography lab", "Practice · Holography")
    lab = lab.replace("Twenty interactive experiments", "Twenty interactive exercises")
    lab = lab.replace("A complete offline companion to Parts I and II.", "Study the related film chapters in steps.")
    lab = lab.replace("Skip to the experiment", "Skip to the exercise").replace("Reset this experiment", "Reset this exercise")
    lab = lab.replace("an experiment", "an exercise").replace("'Experiment '", "'Exercise '")
    # The 3D guide adds an earlier disclosure. Only update the answer button.
    lab = lab.replace("document.querySelector('summary')", "$('worked').querySelector('summary')")
    (staging / "practice.html").write_text(lab, encoding="utf-8")


def prepare_materials(staging):
    """Restore the supplied offline editions and equation PNGs with their exact bytes."""
    check(not any(p.is_symlink() for p in SOURCE.rglob("*")), "Links in site are not supported")
    shutil.copytree(SOURCE, staging)
    prepare_practice(staging)
    for item in MANIFEST["resources"]:
        with valid_path(staging, item["file"]).open("xb") as out:
            assemble(item, out)
    eq = MEDIA / "equations.zip"
    check(hash_file(eq) == MANIFEST["equations_sha256"], "Changed equation archive")
    with zipfile.ZipFile(eq) as pack:
        check(len(pack.namelist()) == 918, "Equation count mismatch")
        for member in pack.infolist():
            check(re.fullmatch(r"(foundations|holography)/[0-9]{3}-[123]\.png", member.filename)
                  and member.file_size < 1024**2, f"Invalid equation entry {member.filename}")
            out = valid_path(staging / "assets" / "equations", member.filename)
            out.parent.mkdir(exist_ok=True, parents=True)
            with out.open("xb") as f:
                f.write(pack.read(member))


LABS = ("collapse", "entanglement", "reconstruction", "code", "information")


def prepare_stories(staging):
    for lab in LABS:
        source = ROOT / "tools" / ("film_" + lab + ".json")
        story = json.loads(source.read_text(encoding="utf-8"))
        caption = (staging / "labs" / (lab + ".vtt")).read_text(encoding="utf-8")
        check(len(story) == caption.count(" --> ") == 6, f"Six scenes expected in {lab}")
        for shot in story:
            check(all(line.replace("|", "") in caption for line in shot["lines"]),
                  f"Caption and storyboard disagree in {lab}")
        shutil.copyfile(source, staging / "labs" / (lab + ".json"))


def verify_course(staging):
    """Check every reference used by the chapter index and both study routes."""
    for path in SOURCE.rglob("*"):
        check(not path.is_symlink(), f"Symlink found in site at {path}")
        if path.is_file():
            check(path.stat().st_size < 50 * 1024**2, f"Large file outside media/ at {path}")
            if path == SOURCE / "orbits" / "tour.mp4" or path in {SOURCE / "labs" / (lab + ".mp4") for lab in LABS}:
                with path.open("rb") as clip:
                    check(clip.read(8)[4:] == b"ftyp", f"Invalid lab film at {path}")
            else:
                check(path.suffix.lower() not in {".bin", ".mp4", ".zip"}, f"Unexpected file at {path}")
    for name in ("index.html", "lab.css", "lab.js", "physics.js", "render.js", "pair.js",
                 "math.otf", "math-license.txt", "tour.mp4", "tour.vtt", "paper.pdf",
                 "paper.tex", "holonomy.tex", "pair.tex", "detectors.js", "supplement.pdf",
                 "worksheet.pdf", "supplement.tex", "worksheet.tex", "students.pdf", "students.tex"):
        asset = staging / "orbits" / name
        check(asset.is_file() and asset.stat().st_size > 0, f"Missing {asset.name} from orbit lab")
    for name in ("index.html", "shell.css", "shell.js", "scene.js",
                 *(lab + ext for lab in LABS for ext in (".js", ".mp4", ".vtt", ".json"))):
        asset = staging / "labs" / name
        check(asset.is_file() and asset.stat().st_size > 0, f"Missing experiment asset {name}")
    for name, digest in MANIFEST["originals"].items():
        check(hash_file(valid_path(staging, name)) == digest, f"Changed course file {name}")
    for name in ("index.html", "home.css", "home.js", "first-steps.js", "first-steps.css",
                 "sky.js", "studio.css", "watch.html", "player.js", "record.js", "study.js",
                 "methods.html", "methods.css", "methods.js",
                 "player.css", "assets/mark.svg", "assets/lora.ttf", "assets/mono.ttf",
                 "assets/inter.ttf", "assets/inter-bold.ttf", "assets/FONT-LICENSES.txt"):
        check((staging / name).is_file(), f"Missing {name}")
    catalog = json.loads((staging / "assets/catalog.js").read_text(encoding="utf-8")
                         .split("=", 1)[1].strip().rstrip(";"))
    lab = (staging / "Holography-Lab.html").read_text(encoding="utf-8")
    for name in ("practice.html", "practice.js", "exercises.css", "navigation.js",
                 "navigation.css", "space.js", "space.css"):
        check((staging / name).is_file(), f"Missing {name}")
    anchors = set(re.findall(r"id:'([a-z]+)',name:", lab))
    check(len(anchors) == 20, "Lab index is incomplete")
    check(len(catalog) == len(MANIFEST["films"]) == 2, "Both films are required")
    for i, name in enumerate(("foundations", "holography")):
        ref = catalog[i]
        src = staging / "assets" / name
        part = json.loads(src.with_suffix(".json").read_text(encoding="utf-8"))
        check(src.with_suffix(".webp").exists(), f"Missing {name} cover")
        course, cues = part["course"], part["cues"]
        chapters, lessons = course["chapters"], course["lessons"]
        check(ref["part"] == i+1 and ref["film"] == "media/" + MANIFEST["films"][i]["file"],
              f"Film URL mismatch for {name}")
        check(len(lessons) == ref["lessons"] == (152,154)[i], f"Lesson count for {name}")
        check(len(chapters) == len(ref["chapters"]) == (19,20)[i], f"Chapter count for {name}")
        check([k for c in chapters for k in c["lessons"]] == list(range(len(lessons))),
              f"Broken lesson index for {name}")
        for j, ch in enumerate(chapters):
            entry = ref["chapters"][j]
            check(entry["id"] == j and entry["title"] == ch["title"], f"Bad chapter {j}")
            check(ch["lab"] in anchors and 1 <= ch["page"] <= 250, f"Bad chapter links {j}")
            check(ch["test"][2] in ch["lessons"], f"Bad review link {j}")
            check(all(0 <= other < len(catalog[1-i]["chapters"]) for other in ch["see"]),
                  f"Bad prerequisite at {name} chapter {j}")
        for k, lesson in enumerate(lessons):
            check(k in chapters[lesson["ch"]]["lessons"], f"Bad chapter reference at lesson {k}")
            check(len(lesson["steps"]) == 3 and lesson["start"] < lesson["end"] <= course["frames"],
                  f"Bad timeline at lesson {k}")
            for step in lesson["steps"]:
                check(valid_path(staging, step["image"]).is_file(), f"Missing {step['image']}")
        srt = valid_path(staging, ref["captions"]).read_text(encoding="utf-8-sig")
        check(srt.count(" --> ") == len(cues) == (1359,1467)[i], f"Caption count for {name}")
        check(all(0 <= a < b <= course["frames"]/course["fps"] and text.strip()
                  for a,b,text in cues), f"Bad caption in {name}")
        print(f"Verified {name} with {len(lessons)} lessons and {len(cues)} cues")


def build():
    check(not OUTPUT.is_symlink(), "Refusing to publish through a symlink")
    # Assemble in isolation. A failed build leaves the previous preview untouched.
    with tempfile.TemporaryDirectory(prefix=".course-build-", dir=ROOT) as tmp:
        staging = Path(tmp) / "site"
        prepare_materials(staging)
        prepare_stories(staging)
        write_kit(staging / "orbits" / "teaching-kit.zip")
        verify_course(staging)
        for film in MANIFEST["films"]:
            target = valid_path(staging / "media", film["file"])
            with target.open("xb") as out:
                assemble(film, out)
        size = sum(p.stat().st_size for p in staging.rglob("*") if p.is_file())
        check(size < 1_000_000_000, "Site exceeds the GitHub Pages size budget")
        if OUTPUT.exists():
            check((OUTPUT / ".course-output").is_file(), "Move the existing _site directory first")
            shutil.rmtree(OUTPUT)
        (staging / ".course-output").touch()
        staging.rename(OUTPUT)
    print(f"Built {size/1e6:.1f} MB at {OUTPUT}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("verify", help="Check source and media without building")
    sub.add_parser("build", help="Create the static site in _site")
    preview = sub.add_parser("preview", help="Build and preview at a project subpath")
    preview.add_argument("--port", type=int, default=8000)
    pack = sub.add_parser("import-media", help="Recreate media pieces from the two original films")
    pack.add_argument("folder", type=Path)
    args = parser.parse_args()
    if args.action == "import-media":
        import_media(args.folder.expanduser().resolve())
    elif args.action == "verify":
        with tempfile.TemporaryDirectory(prefix=".course-build-", dir=ROOT) as tmp:
            staging = Path(tmp) / "site"
            prepare_materials(staging)
            prepare_stories(staging)
            write_kit(staging / "orbits" / "teaching-kit.zip")
            verify_course(staging)
        for film in MANIFEST["films"]:
            assemble(film)
    else:
        build()
        if args.action == "preview":
            from preview import serve
            serve(OUTPUT, args.port)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"Course build failed. {error}")
