#!/usr/bin/env python3
"""Run this after changing any file of the site:  python3 make-offline.py
It writes the list of files, with a fingerprint of each, into sw.js. Visitors then get the new version."""
import hashlib, json, pathlib, sys
root = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent
# The large listening files are not in the list. js/worker.js keeps them by itself after the first use.
folders = ['index.html', 'style.css', 'js', 'data', 'fonts', 'icons', 'firebase', 'audio', 'ort/ort.js', 'ort/ort-wasm.js', 'model/tokens.json']
files = {}
for name in folders:
    p = root / name
    for f in sorted(p.rglob('*')) if p.is_dir() else [p]:
        if f.is_file(): files[f.relative_to(root).as_posix()] = hashlib.sha256(f.read_bytes()).hexdigest()
version = hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()[:12]
sw = root / 'sw.js'; text = sw.read_text(); start, end = '/* files */', '/* end */'
a, b = text.index(start), text.index(end)
sw.write_text(text[:a] + f"{start}\nconst VERSION = '{version}';\nconst FILES = {json.dumps(files, indent=1)};\n" + text[b:])
print(version, len(files), 'files,', round(sum((root / f).stat().st_size for f in files) / 1e6, 1), 'MB')
