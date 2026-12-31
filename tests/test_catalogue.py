import json
import re
import sys
import unittest
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root/"tools"))
from import_htc import duration
from pack import read, pack

class CatalogueTest(unittest.TestCase):
    def test_offline_data(self):
        self.assertEqual(set(pack()), {"dishes"})
        rows = read("fanfan") + read("htc") + read("hoc")
        self.assertEqual([len(read(n)) for n in ['htc','hoc']], [374,288])
        self.assertEqual(len({d['path'] for d in read('hoc')}), 288)
        for d in rows:
            self.assertRegex(d["id"],r'^(ff|htc|hoc)-[a-z0-9]+$')
            for s in d['steps']:
                self.assertNotRegex(s['text'],r'^(加入|并放入|然后加入)$|加入青花椒 3 斤|<script')
                if 'seconds' in s:
                    self.assertIn(s['seconds'], range(1,604801))

    def test_release_index_and_photos(self):
        rows = pack()['dishes']
        shown = [x for x in rows if 'merge' not in x]
        self.assertEqual(len(shown), 603)
        self.assertEqual(len({x['name'] for x in shown}), 603)
        self.assertEqual(sum(len(x['ingredients']) for x in shown), 4715)
        self.assertEqual(sum(len(x['steps']) for x in shown), 9965)
        self.assertEqual(sum(bool(s.get('seconds')) for x in shown for s in x['steps']), 1244)
        self.assertEqual(len({x['photo'] for x in shown}), 603)
        ribs = next(d for d in shown if d['name'] == '糖醋排骨')
        warning = next(s for s in ribs['steps'] if s['text'].startswith("切勿采用中火"))
        self.assertNotIn("seconds", warning)
        self.assertEqual(warning['cue'], "inspect")
        read_names = read('ingredients')
        for row in shown:
            self.assertTrue(all(0 <= v < len(read_names) for v in row['pics']), row['name'])
        assets = root / 'app/src/main/assets'
        for i in range(13):
            self.assertEqual((assets / f'i{i}.webp').read_bytes()[8:12], b'WEBP')
        self.assertEqual(len(list(assets.glob('dish*.webp'))), 576)
        self.assertFalse(list(assets.glob('d[0-9]*.webp')))
        for d in shown:
            if 'cover' in d or 'large' in d:
                continue
            content = (assets / f"dish{d['photo']}.webp").read_bytes()
            self.assertEqual(content[8:16], b'WEBPVP8 ')
            width = int.from_bytes(content[26:28], 'little') & 0x3fff
            height = int.from_bytes(content[28:30], 'little') & 0x3fff
            self.assertEqual(width, height)
            self.assertGreaterEqual(width, 280)
        from photos import matcher
        photo = matcher(read_names)
        for term, expect in [('酱汁部分 · 洋葱 2 个','洋葱'),('丸子部分 · 盐 3g','细盐'),
                             ('西红柿 1 个','西红柿'),('细盐 1 克','细盐'),('番茄酱 1 勺','番茄酱'),
                             ('鸡蛋 2 个','鸡蛋'),('生抽 5 克','生抽'),('鸡精 1 克','鸡精')]:
            self.assertEqual(read_names[photo(term)],expect)

    def test_shopping_and_display(self):
        from presentation import readable
        self.assertEqual(readable("加入1g盐"), "加入一克盐")
        self.assertEqual(readable("10 mL、0.5–1g、2.5kg、15s、3cm、⅛ cup"), "10毫升、0.5–1克、2.5千克、15秒、3厘米、⅛杯")
        rows = pack()["dishes"]
        self.assertEqual(sum("large" in d for d in rows if not d.get("merge")),18)
        for d in rows:
            self.assertEqual(len(d["ingredients"]),len(d["buying"]))
            self.assertTrue(all(d["buying"]))
            for step in d["steps"]:
                self.assertNotIn("tip",step)
                self.assertNotRegex(step["text"],r"挑选|购买|选购|摊主|保质期|去菜市场")
            for text in d["ingredients"]+[s["text"] for s in d["steps"]]:
                self.assertNotRegex(text,r"(?i)[0-9¼½⅛]\s*(?:kg|mg|ml|g|cm|mm|l|s|cc|cup|w|°c|°f)(?![a-z])")

    def test_quantities(self):
        dishes = {d['name']:d for d in read('htc')}
        eggs = dishes['西红柿炒鸡蛋']['steps']
        self.assertTrue(any('盐 1g' in s['text'] for s in eggs))
        self.assertTrue(any(s.get('seconds') == 420 for s in dishes['韩国麻药鸡蛋']['steps']))
        self.assertTrue(any(s.get('seconds') == 600 for s in dishes['清蒸鲈鱼']['steps']))
        for text, expected in [('蒸 7 分钟',420), ('小火 30 秒',30), ('煮半小时',1800),
                               ('30–40 分钟',1800),('七分熟',0),('一分为二',0),('不再十分黏手',0),('肥瘦三七分',0),
                               ('两分(0.6厘米)厚的片',0),('切勿采用中火长时间炖煮 20 分钟',0),('1 分钟 30 秒',90),
                               ('1.5 小时',5400),('撒入盐 5 克',0)]:
            self.assertEqual(duration(text),expected,text)

if __name__=="__main__":
    unittest.main()
