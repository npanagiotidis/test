from pathlib import Path
import json, hashlib, re, zipfile
base = "https://github.com/npanagiotidis/adnd2e-native/releases"
out = Path("out")
out.mkdir(exist_ok=True)
m = json.loads(Path("system.json").read_text(encoding="utf-8-sig"))
v = m["version"]
if m["id"] != "adnd2e-native" or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", v):
    raise ValueError("Check system ID and version")
if m["manifest"] != base+"/latest/download/system.json" or m["download"] != f"{base}/download/v{v}/system.zip":
    raise ValueError("Manifest and release tag disagree")
if any(m["compatibility"].get(key) != "14" for key in ("minimum", "verified", "maximum")):
    raise ValueError("Review Foundry compatibility before changing release targets")
manifest = json.dumps(m, indent=2, ensure_ascii=False).encode()
(out/"system.json").write_bytes(manifest)
with zipfile.ZipFile(out/"system.zip","w",zipfile.ZIP_DEFLATED) as z:
    z.writestr("system.json",manifest)
    for pattern in ["*.hbs","scripts/*.mjs","styles/*.css","lang/*.json","artwork/**/*","README.md","SETUP.md","RELEASE.md"]:
        for p in sorted(Path(".").glob(pattern)):
            if p.is_file():
                z.write(p,p.as_posix())
with zipfile.ZipFile(out/"system.zip") as z:
    names=set(z.namelist())
    if len(names)!=len(z.namelist()) or z.testzip() is not None or json.loads(z.read("system.json"))!=m:
        raise ValueError("Corrupt ZIP, duplicate entry or wrong manifest")
    required=set(m["esmodules"]+m["styles"]+[lang["path"] for lang in m["languages"]])
    required.update(["record.hbs","item.hbs","README.md","SETUP.md","RELEASE.md"])
    for path in Path("scripts").glob("*.mjs"):
        required.add(path.as_posix())
        for module in re.findall(r"""["'](\./[a-zA-Z0-9_./-]+\.mjs)["']""",path.read_text(encoding="utf-8")):
            required.add((path.parent/module).as_posix())
    missing=required-names
    if missing:
        raise ValueError(f"Missing package resources {sorted(missing)}")
    for path in required:
        if not z.getinfo(path).file_size or z.read(path)!=Path(path).read_bytes():
            raise ValueError(f"Empty or mismatched package resource {path}")
print(f"Verified package {v}, {len(names)} files")
(out/"sha256.txt").write_text(hashlib.sha256((out/"system.zip").read_bytes()).hexdigest(),encoding="ascii")
