"""Assemble the offline catalogue and validate every record before packaging."""
import json
from photos import matcher
from presentation import advice_table, present
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "app/src/main/assets/recipes.json"
METHODS = set("炒煮炖蒸煎炸烤焖拌卤") | {"冲调","其他"}

def read(name):
    return json.loads((ROOT / "data" / (name + ".json")).read_text(encoding="utf-8-sig"))

def pack():
    dishes = read("fanfan") + read("htc") + read("hoc")
    index = read("catalogue")
    ingredients = read("ingredients")
    photo = matcher(ingredients)
    buying = advice_table()
    large = json.loads((ROOT / "docs/detail-images.json").read_text("utf8"))
    detail = {}
    for j, sheet in enumerate(large):
        assert sheet["file"] == f"detail{j}.webp" and (OUT.parent / sheet["file"]).exists()
        assert len(sheet["dishes"]) == 9
        for i, name in enumerate(sheet["dishes"]):
            assert name not in detail
            detail[name] = j*9+i
    by_id = {d["id"]: d for d in dishes}
    assert set(index) == set(by_id), "Update catalogue.json when adding recipes"
    seen = set()
    titles = set()
    for key, row in index.items():
        d = by_id[key]
        assert d["name"] == row["name"], key
        d["photo"] = row["photo"]
        d["pics"] = [photo(x) for x in d["ingredients"]]
        for pic in d["pics"]:
            assert pic >= 0 and (OUT.parent / f"i{pic//49}.webp").is_file(), (key, pic)
        if "merge" in row:
            dest = row["merge"]
            assert dest != key and "merge" not in index[dest]
            d["merge"] = dest
            by_id[dest].setdefault("aliases", []).append(d["name"])
        else:
            if "display" in row:
                d.setdefault("aliases", []).append(d["name"])
                d["name"] = row["display"]
            assert d["name"] not in titles, d["name"]
            titles.add(d["name"])
    for d in dishes:
        assert d["id"] not in seen and d["method"] in METHODS, d["name"]
        seen.add(d["id"])
        assert all(0 <= i < len(ingredients) for i in d["pics"]), d["name"]
        present(d, ingredients, buying)
        if d["name"] in detail:
            d["large"] = detail[d["name"]]
        assert d["steps"] and d["ingredients"] and d["name"].strip(), d["name"]
        assert all(isinstance(x, str) and x.strip() for x in d["ingredients"]), d["name"]
        for s in d["steps"]:
            assert s["text"].strip() and isinstance(s.get("seconds",0), int), d["name"]
            assert 0 <= s.get("seconds",0) <= 604800, (d["name"],s)
        if d["source"] != "ff":
            assert d["path"].endswith(".md") and ".." not in d["path"].split("/"), d["name"]
    assert set(detail) <= titles
    # Each visible dish has one source. Keep the atlas order in the asset manifest.
    sets = json.loads((ROOT / "docs/dish-images.json").read_text("utf8"))
    covers = sets["food"]
    assert len(covers) == len(set(covers)) == 9 and (OUT.parent / "food.webp").is_file()
    singles = [name for sheet in sets["sheets"] for name in sheet]
    assert len(singles) == len(set(singles)) == 576
    assert set(singles).isdisjoint(covers + list(detail))
    assert titles == set(covers + list(detail) + singles)
    expected = set()
    for d in dishes:
        if "merge" in d:
            continue
        if d["name"] in covers:
            d["cover"] = covers.index(d["name"])
        elif d["name"] not in detail:
            expected.add(f"dish{d['photo']}.webp")
    assert expected == {file.name for file in OUT.parent.glob("dish*.webp")}, "Check dish files"
    data = {"dishes":dishes}
    OUT.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    active = [d for d in dishes if "merge" not in d]
    print(f"{len(active)} recipes, {len(dishes)-len(active)} legacy, "
          f"{sum(len(d['steps']) for d in active)} cooking steps, "
          f"{sum('seconds' in s for d in active for s in d['steps'])} timers")
    return data
if __name__ == "__main__":
    pack()
