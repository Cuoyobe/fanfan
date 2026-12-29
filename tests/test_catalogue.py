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
