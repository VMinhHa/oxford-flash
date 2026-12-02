"""Merge reviewed corrections into data/vi.json.
Usage: python3 -I scripts/apply_fixes.py fix-1.json [fix-2.json ...]
Each fix file is {"<id>": "<vi>"}; only ids already present in data/vi.json are applied."""
import json, sys

path = "data/vi.json"
vi = json.load(open(path, encoding="utf8"))
changed = 0
for f in sys.argv[1:]:
    for k, v in json.load(open(f, encoding="utf8")).items():
        v = v.strip()
        if k in vi and v and vi[k] != v:
            vi[k] = v
            changed += 1
json.dump(vi, open(path, "w", encoding="utf8"), ensure_ascii=False, indent=0)
print(f"applied {changed} fixes")
