"""Build cooking copy separately from shopping advice. Keep saved step indexes stable."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UNITS = dict(g="克", kg="千克", mg="毫克", ml="毫升", cc="毫升", l="升",
             mm="毫米", cm="厘米", s="秒", min="分钟", w="瓦", cup="杯",
             **{"°c":"摄氏度", "℃":"摄氏度", "°f":"华氏度", "℉":"华氏度", "°":"度"})
UNIT = re.compile(r"([\d⅛¼½¾])\s*(" + "|".join(sorted(UNITS, key=len, reverse=True)) + r")(?![a-z])", re.I)
ONE = re.compile(r"(?<![\d./~～\-–—至])1\s*(克|毫升)(?!\s*[/~～\-–—至])")

def readable(text):
    text = re.sub(r"（\s*(\d+)）\s*g", r"\1克", text)
    text = UNIT.sub(lambda m: m[1]+UNITS[m[2].lower()], text)
    text = re.sub(r"(\d)\s+(千克|毫升|毫克|克|厘米|毫米|升|摄氏度)", r"\1\2", text)
    text = ONE.sub(r"一\1", text)
    return re.sub(r"(?<=\d)\s*[xX]\s*(?=\d)", "×", text)

# Match the actual preparation, e.g. canned tomatoes do not need a ripeness test.
def advice_table():
    advice = {}
    for line in (ROOT / "data/buying.txt").read_text("utf8").splitlines():
        names, note = line.split("|")
        for name in names.split():
            assert name not in advice, name
            advice[name] = note
    return advice

def buying(line, name, table, soft_egg):
    item = line.split("·")[-1].strip()
    if soft_egg and name == "鸡蛋":
        return "这道菜可能保留半熟蛋，请认准巴氏杀菌蛋。普通鸡蛋要彻底做熟。"
    for special in ("水浸金枪鱼", "番茄罐头", "番茄汤膏", "番茄膏", "低筋面粉", "白砂糖", "藏红花",
                    "宽面条", "白鱔", "湿木耳", "木耳丝", "鲜木耳", "腊肠", "熟玉米", "豆腐皮"):
        if item.startswith(special):
            return table[special]
    if re.match(r"^(预制|即食|熟制|炸熟|调理|熟卤)", item) and name not in ("熟白切鸡","碱水面"):
        return table["预制菜"]
    if re.match(r"^[^ ，（]{1,10}(汤底料|汤料|风味酱|调味汁|调味粉|酱汁|调味料|基料|酱料)", item):
        return table["浓缩调料"]
    if "淀粉" in item[:10] and name == "土豆":
        return table["淀粉"]
    return table[name]

# These entries used to instruct the cook to go shopping mid-recipe.
# Rephrase in place rather than deleting or renumbering a saved step.
EDITS = {
    "htc-aa59c235ffc2": {6:"去掉腌制时放入的姜片。"},
    "htc-801600c707bb": {26:"用勺子轻轻推着翻，不要用力搅拌。"},
    "htc-9dff14f76013": {1:"倒入约60摄氏度的纯净水，用量为蛋液体积的 1 到 1.5 倍。"},
    "htc-e403ba22275a": {5:"将杨枝甘露装入小杯，趁凉享用。"},
    "htc-378f9d2c3a56": {2:"用捣棒轻压杯底的柠檬约 10 次。"},
    "htc-45ad36b6133c": {2:"备好量杯，接下来用它逐一量取配料。",5:"倒入15毫升伏特加。"},
    "htc-677f373658d2": {0:"从500毫升椰汁中量出300毫升，倒进适合冷冻的浅盒。",
        1:"盖上盒盖，放入冰箱冷冻至少 10 小时。", 2:"取出浅盒，检查椰汁是否已冻实。",
        3:"稍稍回温，等到叉子能刮动表面。",4:"用叉子把椰汁刮成细冰沙，盛入杯中。"},
    "htc-a5ad40355b76": {0:"去掉残留的鱼鳞、鱼鳃及内脏，清理鱼腹血污。"},
    "htc-575da7e2ff66": {2:"去除鱼鳃和内脏，刮掉鱼鳞和表面黏液。"},
    "htc-6a4a7145b136": {1:"备好切块的鸭肉，姜和五花肉切片，蒜瓣剥皮。"},
    "htc-18f5ac325209": {0:"在冷水锅中放入剁好的猪蹄。"},
    "htc-558559ec84a0": {1:"把排骨分成大小相近的小块，检查切口有无碎骨。"},
    "htc-12b1c244a100": {0:"检查处理好的乳鸽，去掉残留的内脏。"},
    "htc-73a12a8bea38": {0:"将鸡腿去骨。"},
    "ff-boil": {0:"准备一口能把两枚鸡蛋平放在锅底的小锅。"},
    "htc-6417780c575c": {1:"检查虾背，挑掉残留的虾线。"},
    "htc-2e80c786dc11": {0:"检查鲤鱼的鱼鳞、鱼鳃和内脏是否已清理干净。",7:"把五花肉切成约 4 厘米见方的片。"},
    "htc-d22fb95d6bed": {0:"清理鱼鳃和内脏，去掉腹腔里的血污。"},
    "htc-dacc0e7e690a": {1:"等猪皮稍微放凉，方便接下来刷洗。",2:"用干净的食品刷刷去猪皮表面的焦黑部分。"},
    "htc-96dd22806c80": {25:"想配面吃，就把粗面剂子放到案板上。"},
    "htc-6401f4adb586": {7:"做肉眼牛排时，将厨房剪刀竖直插入中间的结缔组织。"},
    "htc-dccabcb0d4a4": {0:"检查田螺，剔除破壳和已经死亡的。"},
    "htc-dba23a8f0c47": {5:"轻转炒锅，让油铺满锅底。",14:"把宽面和配菜翻炒均匀。",15:"关火，把羊排和宽面一起盛出。"},
    "htc-a086e2764c0a": {1:"检查剖开的猪前蹄，去掉残毛和碎骨。"},
    "htc-48dd3251882e": {1:"如果是生腊肠，按包装说明先蒸熟。熟制品按说明复热。"},
    "htc-5b50c173e66f": {1:"检查切好的羊排，去掉断面上的碎骨。"},
    "htc-4541e6c817a9": {1:"检查猪肘表面，去掉残毛。",2:"用干净的食品刷清理猪肘表皮。"},
    "htc-945e60912113": {0:"将白鱔放在处理生鱼的案板上。",1:"将白鱔切成约 5 厘米的段。",2:"检查鱼腹，清除残留内脏。"},
    "htc-36958538b5b1": {1:"只有脚掌部分的鸡爪，对半切开即可。"},
    "htc-580927b6ab1e": {0:"先用电饭煲煮好米饭。"},
    "htc-5097e0e1af4e": {1:"剪开包装，把日本豆腐轻轻滑到案板上。"},
    "hoc-49e6b40eb6f6": {0:"备好蒸架和夹子，确认蒸架能放稳。"},
    "htc-2130948c0fd2": {0:"用流水洗净西红柿",2:"把西红柿切成不超过 4 厘米的小块",
                         4:"加入一克盐，余下的盐留到最后",5:"想减轻蛋腥味，可以滴入一毫升醋",
                         7:"倒入 8 毫升食用油，用中火加热",8:"油面出现轻微波纹时，倒入蛋液"},
}

# Exact lines that have no unambiguous verb, including quantity-only steps,
# exceptions and reminders. Fields are scene, original sentence, optional
# correction and optional focus word (e.g. a target texture instead of a verb).
def read_cues():
    cues = {}
    for row in (ROOT / "data/step-cues.txt").read_text("utf8").splitlines():
        scene, text, *extra = row.split("|")
        assert text not in cues and len(extra) <= 2 and scene.isalpha(), row
        copy, focus = (extra + ["", ""])[:2]
        assert focus in (copy or text), row
        cues[text] = (scene, copy or text, focus)
    return cues

CUES = read_cues()

def present(d, names, table):
    raw = d["ingredients"]
    steps = d["steps"]
    for i, text in EDITS.get(d["id"], {}).items():
        steps[i]["text"] = text
    warnings = []
    for s in steps:
        s["text"] = readable(s["text"])
        if s["text"] in CUES:
            s["cue"], s["text"], focus = CUES[s["text"]]
            if focus:
                s["focus"] = focus
        # Recheck already imported records without changing saved step positions.
        if s.get("seconds") and (s["text"].startswith("切勿采用中火") or
                (re.search(r"一分为|十分黏手|两分[（(]|肥瘦三七分", s["text"])
                 and not re.search(r"秒|分钟|小时", s["text"]))):
            s.pop("seconds", None)
        # Upstream tips are unstructured and often attached to unrelated actions.
        note = s.pop("tip", "")
        if note.startswith(("含酒精", "蚕豆病", "炭火烧烤", "需保留生或半熟", "使用正规渠道")):
            warnings.append(note)
        if note.startswith("带骨鸡块"):
            warnings.append(note)
    if warnings:
        d["warning"] = " ".join(dict.fromkeys(warnings))
    soft_egg = any(w.startswith("需保留") for w in warnings)
    d["buying"] = [buying(x, names[i], table, soft_egg) for x,i in zip(raw, d["pics"])]
    d["ingredients"] = [readable(x) for x in raw]
    for key in ("notes", "intro", "warning"):
        if d.get(key):
            d[key] = readable(d[key])
