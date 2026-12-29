"""Assemble the offline catalogue and validate every record before packaging."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "app/src/main/assets/recipes.json"
METHODS = set("炒煮炖蒸煎炸烤焖拌卤") | {"冲调","其他"}

def read(name):
    return json.loads((ROOT / "data" / (name + ".json")).read_text(encoding="utf-8-sig"))

def pack():
    dishes = read("fanfan") + read("htc") + read("hoc")
    ref = read("hoc_reference")
    seen = set()
    for d in dishes:
        assert d["id"] not in seen and d["method"] in METHODS, d["name"]
        seen.add(d["id"])
        assert d["steps"] and d["ingredients"] and d["name"].strip(), d["name"]
        assert all(isinstance(x, str) and x.strip() for x in d["ingredients"]), d["name"]
        for s in d["steps"]:
            assert s["text"].strip() and isinstance(s.get("seconds",0), int), d["name"]
            assert 0 <= s.get("seconds",0) <= 604800, (d["name"],s)
        if d["source"] != "ff":
            assert d["path"].endswith(".md") and ".." not in d["path"].split("/"), d["name"]
    data = {"dishes":dishes, "reference":ref}
    OUT.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"{len(dishes)} recipes, {len(ref)} references, {sum(len(d['steps']) for d in dishes)} cooking steps")
if __name__ == "__main__":
    pack()
