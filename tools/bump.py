"""Set the release version everywhere it appears: python3 tools/bump.py 1.0.9"""
from pathlib import Path
import json, re, sys

if len(sys.argv) != 2 or not re.fullmatch(r"\d+\.\d+\.\d+", sys.argv[1]):
    sys.exit("Usage: python3 tools/bump.py X.Y.Z")
new = sys.argv[1]
old = json.loads(Path("system.json").read_text(encoding="utf-8"))["version"]
if tuple(map(int, new.split("."))) <= tuple(map(int, old.split("."))):
    sys.exit(f"{new} must be higher than {old}")


def replace(name, before, after):
    path = Path(name)
    text = path.read_bytes().decode("utf-8")
    if before not in text:
        sys.exit(f"{name}: {before!r} not found")
    path.write_bytes(text.replace(before, after, 1).encode("utf-8"))


replace("system.json", f'"version": "{old}"', f'"version": "{new}"')
replace("system.json", f"/download/v{old}/", f"/download/v{new}/")
replace("README.md", f"# AD&D 2e Native {old}", f"# AD&D 2e Native {new}")
replace("SETUP.md", f"# AD&D 2e Native {old}", f"# AD&D 2e Native {new}")
replace("RELEASE.md", f"## AD&D 2nd Edition Native {old}", f"## AD&D 2nd Edition Native {new}")
replace("RELEASE.md", f"/blob/v{old}/SETUP.md", f"/blob/v{new}/SETUP.md")
print(f"{old} -> {new}. Describe the change in README.md and RELEASE.md.")
