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
        pack()
        rows = read("fanfan") + read("htc") + read("hoc")
        self.assertEqual([len(read(n)) for n in ['htc','hoc','hoc_reference']], [374,288,52])
        self.assertEqual(len({d['path'] for d in read('hoc') + read('hoc_reference')}), 340)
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
        self.assertEqual(sum(bool(s.get('seconds')) for x in shown for s in x['steps']), 1251)
        self.assertEqual(len({x['photo'] for x in shown}), 603)
        read_names = read('ingredients')
        for row in shown:
            self.assertTrue(all(0 <= v < len(read_names) for v in row['pics']), row['name'])
        for prefix, count in [('d',14),('i',13)]:
            for i in range(count):
                content = (root / f'app/src/main/assets/{prefix}{i}.webp').read_bytes()
                self.assertEqual(content[8:12], b'WEBP')
        from photos import matcher
        photo = matcher(read_names)
        for term, expect in [('酱汁部分 · 洋葱 2 个','洋葱'),('丸子部分 · 盐 3g','细盐'),
                             ('西红柿 1 个','西红柿'),('细盐 1 克','细盐'),('番茄酱 1 勺','番茄酱'),
                             ('鸡蛋 2 个','鸡蛋'),('生抽 5 克','生抽'),('鸡精 1 克','鸡精')]:
            self.assertEqual(read_names[photo(term)],expect)

    def test_quantities(self):
        dishes = {d['name']:d for d in read('htc')}
        eggs = dishes['西红柿炒鸡蛋']['steps']
        self.assertTrue(any('盐 1g' in s['text'] for s in eggs))
        self.assertTrue(any(s.get('seconds') == 420 for s in dishes['韩国麻药鸡蛋']['steps']))
        self.assertTrue(any(s.get('seconds') == 600 for s in dishes['清蒸鲈鱼']['steps']))
        for text, expected in [('蒸 7 分钟',420), ('小火 30 秒',30), ('煮半小时',1800),
                               ('30–40 分钟',1800),('七分熟',0),('1 分钟 30 秒',90),
                               ('1.5 小时',5400),('撒入盐 5 克',0)]:
            self.assertEqual(duration(text),expected,text)

if __name__=="__main__":
    unittest.main()
