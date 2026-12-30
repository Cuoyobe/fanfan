"""Rebuild data/htc.json from the Markdown dishes in an Anduin2017/HowToCook checkout.

Usage: python tools/import_htc.py [../htc]
Only the Python standard library is needed. Output is sorted and independent
of local checkout location, OS and timestamps. Upstream: 7263e6ed9a0d.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATEGORY = {
    "aquatic": "水产", "breakfast": "早餐", "condiment": "调味料", "dessert": "甜品",
    "drink": "饮品", "meat_dish": "荤菜", "semi-finished": "半成品",
    "soup": "汤粥", "staple": "主食", "vegetable_dish": "素菜",
}
# A recipe may use more than one cooking method. Assign the main one for
# browsing. Looking at ingredients alone would classify many fried eggs as soup.
TAGS = {
    "炒": """咖喱炒蟹 响油鳝丝 蒜香黄油虾 美式炒蛋 山西炒西红柿酱 简易版炒糖色
        冷吃兔 孜然牛肉 小炒肉 小米辣炒肉 尖椒炒牛肉 山西过油肉 洋葱炒猪肉 蒜苔炒肉末 蚂蚁上树 辣椒炒肉 香干肉丝
        鱼香肉丝 麻辣香锅 黄瓜炒肉 农家一碗香 回锅肉 姜炒鸡 宫保鸡丁 小炒鸡肝 小炒黄牛肉 尖叫牛蛙 干煸仔鸡
        瘦肉土豆片 茭白炒肉 荷兰豆炒腊肠 血浆鸭 豆豉鲮鱼油麦菜 贵州辣子鸡 青椒土豆炒肉 香干芹菜炒肉 鱼香茄子
        麻婆豆腐 黑椒牛柳 黔式腊肠娃娃菜 半成品意面 牛油火锅底料 可乐炒饭 炒年糕 炒河粉 炒馍 蛋炒饭 扬州炒饭
        炒凉粉 炒意大利面 炒方便面 印度土豆花菜 松仁玉米 清炒花菜 炒土豆和胡萝卜蒸菜 炒茄子 炒青菜 素炒豆角
        蒜蓉西兰花 西红柿炒鸡蛋 酸辣土豆丝 金钱蛋 鸡蛋火腿炒黄瓜 包菜炒鸡蛋粉丝 地三鲜 小炒藕丁 干锅花菜 手撕包菜
        拔丝土豆 椒盐玉米 榄菜肉末四季豆 洋葱炒鸡蛋 炒滑蛋 菠菜炒鸡蛋 蒜蓉炒芹菜 蒜蓉空心菜 虎皮青椒 蚝油三鲜菇
        西葫芦炒鸡蛋 韭菜炒蛋 反沙芋头 雪花酥""",
    "煮": """水煮鱼 小龙虾 白灼虾 完美水煮蛋 桂圆红枣粥 水煮玉米 溏心蛋 牛奶燕麦 温泉蛋 糖醋汁 葱油 蒜香酱油
        草莓酱 蔗糖糖浆 咖啡椰奶冻 酸奶意式奶冻 龟苓膏 冬瓜茶 印度奶茶 奶茶 酸梅汤 泰国手标红茶 冰粉
        杀猪菜 水煮肉片 番茄红酱 咖喱肥牛 奶酪培根通心粉 无骨鸡爪 水煮牛肉 猪皮冻 速冻水饺 速冻馄饨 速冻汤圆
        奶油蘑菇汤 小米粥 生汆丸子汤 番茄牛肉蛋花汤 白萝卜丝清汤 皮蛋瘦肉粥 米粥 紫菜蛋花汤 西红柿鸡蛋汤
        金针菇汤 黄瓜皮蛋汤 勾芡香菇汤 朱雀汤 手工水饺 汤面 煮泡面加蛋 螺蛳粉 醪糟小汤圆 凉粉 意式肉酱面
        日式咖喱饭 日式肥牛丼饭 老友猪肉粉 西红柿鸡蛋挂面 陕西油泼面 蚝油生菜 上汤娃娃菜 白灼菜心
        西红柿豆腐汤羹 话梅煮毛豆 鸡蛋花 韩国麻药鸡蛋""",
    "炖": """肉蟹煲 酱炖蟹 阳朔啤酒鱼 鲤鱼炖白菜 鳊鱼炖豆腐 乡村啤酒鸭 带把肘子 猪肉烩酸菜 白菜猪肉炖粉条
        萝卜炖羊排 虎皮肘子 啤酒鸭 土豆炖排骨 巴基斯坦牛肉咖喱 广式萝卜牛腩 徽派红烧肉 枝竹羊腩煲 柱候牛腩
        湖南家常红烧肉 红烧猪蹄 南派红烧肉 简易红烧肉 老妈蹄花 西红柿土豆炖牛肉 西红柿牛腩 酱排骨 香辣鸡爪煲
        山药南瓜炖鸡汤 罗宋汤 腊八粥 排骨山药玉米汤 排骨苦瓜汤 昂刺鱼豆腐汤 玉米排骨汤 羊肉汤 菌菇炖乳鸽
        银耳莲子粥 陈皮排骨汤 茄子炖土豆 金针菇日本豆腐煲""",
    "蒸": """微波葱姜黑鳕鱼 清蒸生蚝 清蒸鲈鱼 葱油桂鱼 蒜蓉虾 微波炉荷包蛋 微波炉蒸蛋 蒸水蛋 蒸花卷 胡萝卜甜糕
        冬瓜桑拿鸡 商芝肉 粉蒸肉 肉饼炖蛋 腐乳肉 豉汁排骨 冬瓜酿肉 梅菜扣肉 清蒸鳜鱼 豉汁蒸白鱔 香菇滑鸡 蒸卤面
        鲜肉烧卖 河南蒸面条 煮锅蒸米饭 电饭煲蒸米饭 清蒸南瓜 微波炉鸡蛋羹 蒸箱鸡蛋羹 鸡蛋羹""",
    "煎": """干煎阿根廷红虾 芥末黄油罗氏虾 蛏抱蛋 香煎翘嘴鱼 黄油煎虾 太阳蛋 手抓饼 煎饺 燕麦鸡蛋饼 蛋煎糍粑
        煎烤羊排 牛排 芥末罗氏虾 香煎五花肉 滕州菜煎饼 照烧鸡腿饭 肉蛋盖饭 蛋包饭 韭菜盒子 中式馅饼 烙饼
        芝麻烧饼 茄子肉煎饼 油醋爆蛋 葱煎豆腐 脆皮豆腐 蒲烧茄子 莴笋叶煎饼""",
    "炸": """糖醋鲤鱼 苏格兰蛋 炸鲜奶 咕噜肉 小酥肉 椒盐排条 糖醋里脊 老式锅包肉 荔枝肉 醉排骨 炸薯条
        鹰嘴豆炸饼 印度葫芦丸子 炸洋葱花""",
    "烤": """烤鱼 微波炉蛋糕 空气炸锅面包片 戚风蛋糕 无厨师机蜂蜜面包 烤箱版巴斯克芝士蛋糕 烤蛋挞 玛格丽特饼干
        红柚蛋糕 英式司康 魔芋蛋糕 意式烤鸡 烤鸡翅 甜辣烤全翅 奥尔良风味烤鸡腿 淄博烧烤 空气炸锅脆皮现腌炸鸡
        懒人蛋挞 空气炸锅羊排 空气炸锅鸡翅中 利提巧卡 印度烤饼 基础牛奶面包 披萨饼皮 空气炸锅照烧鸡饭 烤茄子""",
    "焖": """红烧鱼 红烧鱼头 红烧鲤鱼 油焖大虾 葱烧海参 意式香肠北非蛋 可乐鸡翅 红烧鸡翅 葱烧鸡腿 黄油鸡 黄焖鸡
        新疆大盘鸡 桂林十八酿 湘祁米夫鸭 澳门湿版免治牛肉饭 田螺酿 糖醋排骨 羊排焖面 青椒酿 印度焖饭 咸肉菜饭
        微波炉腊肠煲仔饭 电饭煲三文鱼炊饭 豆角焖面 家常日本豆腐 水油焖蔬菜 红烧茄子 陕北熬豆角 红烧冬瓜""",
    "拌": """金枪鱼酱三明治 鸡蛋三明治 油酥 炸串酱料 油泼辣子 凉拌鸡丝 口水鸡 姜葱捞鸡 凉皮 炸酱面 热干面
        猪油拌饭 红芸豆拌饭 老干妈拌面 葱油拌面 酸辣蕨根粉 麻油拌面 麻辣减脂荞麦面 火腿饭团 酱拌荞麦面 韩式拌饭
        鲣鱼海苔玉米饭 凉拌油麦菜 凉拌豆腐 凉拌金针菇 凉拌黄瓜 皮蛋豆腐 雷椒皮蛋 乾隆白菜 凉拌木耳 凉拌莴笋
        糖拌西红柿 芹菜拌茶树菇""",
    "卤": "茶叶蛋 卤菜 台式卤肉饭 酱牛肉",
    "冲调": """B52轰炸机 Mojito莫吉托 可乐桶 杨枝甘露 牛油果拉西 酸梅汤（半成品加工） 长岛冰茶 奇异果菠菜特调 柠檬水
        海边落日 百香果橙子特调 砂糖椰子冰沙 耙耙柑茶 菠萝咖啡特调 金汤力 金菲士""",
    "其他": "吐司果酱 奥利奥冰淇淋 提拉米苏 芋泥雪媚娘 草莓冰淇淋 酒酿醪糟",
}
METHOD = {name: tag for tag, names in TAGS.items() for name in names.split()}

# One concrete route through alternate methods instead of asking the cook
# to perform every variant in succession. Entries with "|" are separate pages.
RECIPES = {
    "炒滑蛋": (
        "鸡蛋 4 个|牛奶 30ml|食用油 10ml|盐少许（可选）|黑胡椒少许（可选）",
        "准备一只干净的大碗，把 4 个鸡蛋逐个打入碗中|倒入牛奶 30ml|倒入食用油 5ml，剩下的留给平底锅|"
        "用筷子打散，搅到看不出成块蛋白|平底锅里倒入剩余的食用油 5ml|中火加热约 30 秒，油面轻轻流动即可|"
        "转小火，慢慢倒入蛋液|让蛋液静置 5 秒|用锅铲从锅边向中心轻推，让生蛋液流到锅底|"
        "继续轻推，蛋液全部凝固、中心达到 71℃ 后关火|盛入盘中|按口味撒少许盐（可选）|撒少许黑胡椒（可选）",
    ),
    "西红柿炒鸡蛋": (
        "西红柿 1 个（约 180g）|鸡蛋 2 个|食用油 8ml|盐 1.5–2g|糖 0–2g（可选）|葱花 0–10g（可选）|醋 1ml（可选）",
        "用流水把西红柿洗干净|切掉硬蒂|切成边长不超过 4cm 的小块|把 2 个鸡蛋逐个打入碗中|"
        "加入盐 1g，余下的盐留到最后|想减轻蛋腥味，可以滴入醋 1ml|打散蛋液，搅至颜色均匀|"
        "锅中倒入食用油 8ml|中火热油，油面出现轻微波纹时倒入蛋液|翻炒到鸡蛋结块、表面淡黄|"
        "先关火，把鸡蛋盛到碗中|用锅里剩下的油，中火炒西红柿块|用锅铲轻压西红柿，翻炒约 20 秒，至软烂出汁|"
        "倒回炒好的鸡蛋|翻炒至蛋块全部凝固、裹满番茄汁|加入余下的盐 0.5–1g|喜欢甜口可加入糖，最多 2g|"
        "撒入葱花，最多 10g（可选）|翻匀至熟透，关火装盘",
    ),
    "清蒸鲈鱼": (
        "鲈鱼 1 条（请店家去鳞、鳃和内脏）|香葱 3 根|生姜 1 块|食用油 10ml|蒸鱼豉油 15ml|料酒 10ml（可选）|盐 5–10g",
        "洗净葱姜|把姜的一半切片，另一半切丝|葱白切段|葱绿切丝，放入冷开水中浸泡备用|"
        "确认鱼鳃、内脏已经去除，清理腹腔内的血污和黑膜|用厨房纸吸干鱼身水分|在鱼两侧较厚的位置各斜划几刀|"
        "用盐薄薄抹匀鱼身内外|可在鱼身淋料酒 10ml|放入冰箱冷藏腌制 10 分钟|"
        "取出鱼，擦掉多余腌汁|把姜片塞入鱼腹|塞入一半葱白，剩余葱白铺在蒸盘上|"
        "将鱼架在葱白上，蒸盘留出流水的空间|蒸锅加足水，大火烧至持续冒蒸汽|"
        "戴隔热手套放入蒸盘，盖好锅盖|大火蒸 10 分钟，厚鱼酌情延长|检查鱼肉最厚处达到 63℃，熟透后关火|"
        "用夹具取出蒸盘，倒掉盘中腥汁|移去蒸过的葱姜，换干净盘子装鱼|淋上蒸鱼豉油 15ml|"
        "铺上姜丝|铺上沥干水的葱丝|小锅中倒入食用油 10ml|把油加热至能激发葱香，关火|将油小心淋到葱姜丝上",
    ),
    "酸辣土豆丝": (
        "", "把土豆 240g 去皮|切成粗细均匀的细丝|用清水洗掉表面淀粉|锅中水烧开，土豆丝焯水 10 秒|捞出沥干|"
        "葱切成葱花，葱白与葱绿分开放|将 4 瓣蒜拍碎切末，分成两份|把 3 个干辣椒切成小段|将半个青椒切丝|将半个红椒切丝|"
        "锅中倒入 10–15ml 食用油，小火加热|放入葱白|放入一半蒜末|放入干辣椒段，炒出香味|"
        "放入青红椒丝，快速翻炒几下|放入土豆丝，翻炒至变色|沿锅边加入生抽 5ml|加入陈醋 10ml|放入另一半蒜末|"
        "撒入盐 2g，快速炒匀至熟|出锅前撒入葱绿|翻匀，关火装盘",
    ),
    "韩国麻药鸡蛋": (
        "", "把青葱 15g 切成葱花|把辣椒 15g 切成圈|取一只小锅，倒入酱油 4 汤匙|"
        "加入清水 4 汤匙|加入味淋 2 汤匙|加入白糖 2 汤匙|加热酱汁至沸腾，关火放凉|将辣椒圈放入凉透的酱汁|"
        "另起一锅，把水烧开|用漏勺将鸡蛋轻轻放入沸水|煮 7 分钟。普通鸡蛋请继续煮到蛋黄和蛋白都凝固|"
        "捞出鸡蛋，放入冰水中冷却|剥去蛋壳|将鸡蛋浸入凉透的酱汁|淋上芝麻油 5ml|撒上葱花|加盖，放入冰箱冷藏 1–2 小时入味",
    ),
    "鸡蛋羹": (
        "", "在碗里打入 2 个鸡蛋|把蛋液打散|放入盐 3g|加入白醋 2ml 去腥（可选）|"
        "加入蛋液体积 1–1.5 倍的 70℃ 温水|不断搅匀|把蛋液过滤到耐热蒸碗，撇去气泡|"
        "蒸锅中加入清水 300–500ml，确保足够全程蒸制|水烧开后放入蒸碗|在碗上倒扣一只小碟，盖紧锅盖|"
        "中火蒸 10 分钟|关火，盖着锅盖再焖 5 分钟|确保蛋羹中心凝固、达到 71℃，夹出蒸碗|"
        "淋上香油 2–4ml|加生抽 8ml，趁热食用",
    ),
    "溏心蛋": (
        "鸡蛋 1 个（做溏心需选巴氏杀菌蛋）|清水（没过鸡蛋 2cm）",
        "将蛋单层铺在锅底，留出空隙|倒入冷水，水面高出蛋约 2cm|开盖加热，至水面开始翻动|"
        "关火，立刻盖上锅盖|静置 6 分钟。普通蛋需继续煮至蛋黄、蛋白完全凝固|捞出鸡蛋，用冷水冲凉 1 分钟|剥去蛋壳",
    ),
    "完美水煮蛋": (
        "", "A 锅加水 1500ml，保持沸腾|B 锅加水 1500ml，保持在 30℃|"
        + "|".join(f"第 {i}/16 轮，{'放入 A 锅的沸水中煮' if i==1 else ('将鸡蛋转至 A 锅沸水中煮' if i%2 else '将鸡蛋转至 B 锅温水中浸泡')} 2 分钟"
                   for i in range(1,17))
        + "|在 B 锅再静置 30 秒|普通蛋须再煮至蛋黄、蛋白都凝固|放入冰水冷却 30 秒|从较钝的一端敲开蛋壳，沿蛋膜剥开",
    ),
    "太阳蛋": (
        "鸡蛋 1 个|盐 1g|食用油 5ml",
        "将食用油 5ml 倒入平底锅，转动锅身铺匀|小火加热|把鸡蛋打入小碗|从碗边将蛋轻轻滑入锅中|"
        "撒上盐 1g|小火加盖，煎到蛋黄、蛋白都凝固|关火，用锅铲把蛋移入盘中",
    ),
    "微波炉荷包蛋": (
        "", "将鸡蛋逐个打入微波炉专用大碗|用筷子彻底打散蛋黄和蛋白，避免整颗蛋受热爆裂|"
        "加入饮用水 35ml|加入盐 0.8g|加入芝麻油 3ml，搅匀|盖上有排气孔的微波专用盖，切勿密封|"
        "按设备说明分段加热，每次 20 秒，间隔搅拌，直到蛋液凝固、中心达到 71℃|静置后用隔热手套取出，开盖时避开蒸气",
    ),
    "茶叶蛋": (
        "", "把鸡蛋放入锅中，加冷水没过鸡蛋|大火烧开，约煮 8 分钟，煮熟后关火|捞出鸡蛋，过冷水|"
        "用勺背轻敲蛋壳，让表面布满细裂纹|把鸡蛋放回锅中|加入八角 4g|加入香叶 0.5–1g|加入桂皮 3g|"
        "加入茴香 5g|加入冰糖 15g|加入红茶 20g|加入生抽 15g|加入老抽 25g|加入食盐 3g|加清水没过鸡蛋|"
        "大火煮开|转中小火煮 15 分钟|关火，捞出料渣，让鸡蛋在汤汁里稍浸入味",
    ),
    "蛋炒饭": (
        "熟米饭 500ml|鸡蛋 1 个|火腿肠 2 根|黄瓜 30g（可选）|胡萝卜 30g（可选）|食用油 12ml|盐 4–6g（酌量）|胡椒粉 8g（酌量）|香葱 1 根|生抽 10ml",
        "用锅铲把熟米饭拨散|火腿肠切丁|黄瓜切丁（可选）|胡萝卜切丁（可选）|香葱切碎|将鸡蛋的蛋白、蛋黄分到两只碗中|"
        "分别搅匀，先不加盐|锅中倒入一半食用油，中火热锅|倒入蛋白，炒至凝固后盛出|倒入剩余的油|"
        "放入蛋黄，炒至凝固|转中小火，加入火腿丁|加入胡萝卜丁和黄瓜丁，翻炒 10 秒|倒回蛋白，翻炒 5 秒|"
        "倒入米饭，开大火翻炒|用铲背捣散饭团，炒到每粒米都裹上蛋|转小火，按口味少量加盐|"
        "按口味撒胡椒粉|淋生抽 10ml|继续翻炒到米饭彻底热透|撒上香葱，翻炒 10 秒|关火，装碗",
    ),

    "鱼香肉丝": (
        "里脊肉 200g|胡萝卜 100g|青椒 100g|干木耳 5g|生抽 10ml|料酒 5ml|蛋清 1 个|淀粉 10g|醋 15ml|白糖 10g|盐 1g|生姜 20g|葱 20g|大蒜 2 瓣|豆瓣酱 15g|食用油 20ml|清水 40ml",
        "洗净干木耳，放入冰箱冷藏泡发 4 小时|木耳再次洗净，切成小块|青椒洗净去蒂，切丝|胡萝卜洗净切丝|"
        "将胡萝卜丝焯水|姜切末|蒜切末|葱切成 5mm 长的小段|将里脊肉切成细丝|"
        "取腌料碗，加入生抽 5ml|加料酒 5ml|加淀粉 5g|加水 20ml|加蛋清 1 个，搅匀|"
        "将肉丝和腌料抓匀，冷藏腌制 15–30 分钟|取干净的调味碗，加生抽 5ml|加醋 15ml|加白糖 10g|"
        "加盐 1g|加淀粉 5g|加水 20ml，搅成鱼香汁|热锅，加食用油 15ml|下腌好的肉丝，快速划散，炒至变白盛出|"
        "锅中再加食用油 5ml|下葱段|下姜末|下蒜末|加入豆瓣酱 15g 炒香|加入焯好的胡萝卜丝，翻炒 20 秒|"
        "放入青椒丝|放入木耳，翻炒 2 分钟|倒回肉丝，炒至完全熟透|搅匀鱼香汁再倒入锅中|快速翻匀至汤汁变稠，关火盛盘",
    ),
    "米粥": (
        "大米 100ml|清水 1000ml|食用油 10ml（可选）",
        "淘洗大米|可把 10ml 食用油与米拌匀|拌油后可冷藏 10 分钟|把米倒入锅中|加入清水 1000ml|"
        "开大火加热，约 3 分钟内留意锅边，沸腾前转小火|保持微沸煮约 20 分钟，不时搅动防止糊底和溢锅|米粒开花、粥变黏稠后关火",
    ),
    "B52轰炸机": (
        "", "准备干净的利口酒杯和吧勺，远离火源|杯底倒入甘露咖啡酒 10ml|"
        "沿吧勺背缓缓倒入爱尔兰百利甜酒 10ml，保持分层|沿勺背慢慢倒入伏特加 10ml，形成最上层，保持冷饮",
    ),
    "简易版炒糖色": (
        "冰糖或白砂糖 50g|清水 100ml", "把大块冰糖提前敲碎|在干净的厚底锅中加清水 100ml|加入糖 50g|"
        "中火加热至糖完全溶解，守在锅边观察|糖液变浅褐色时转小火，轻晃锅身使其受热均匀|"
        "呈红茶色时立即关火移开热源，避免余热烧焦。不要用手触碰、尝味或往热糖浆里倒水",
    ),
    "油泼辣子": (
        "", "把 2 瓣蒜剁碎|将 1 个小米椒切碎|锅中倒入花生油 150ml|按喜好加入沥干的香料和小葱|"
        "小火加热，炸出香味后关火，捞净香料|取耐热干燥的深碗，放入干辣椒面 100g|放入熟白芝麻 15g|"
        "放入盐 5g|加入五香粉 10g（可选）|加入研碎的草蔻 1 个（可选）|"
        "油温降到约 150℃ 后，用长柄勺分次少量浇入干料，保持距离，待气泡平息再继续|"
        "放凉后拌入蒜末|拌入小米椒|拌入白醋 5ml|酌量加糖，拌匀后现做现吃",
    ),
    "桂林十八酿": (
        "青椒或其他可填馅的蔬菜|猪肉馅（肥瘦 3:7）|调味汁（用量参见「青椒酿」）|食用油少许",
        "以青椒为例，洗净后切去蒂部|去籽，挖空中间，保留完整外皮|把调味好的猪肉馅塞入青椒|"
        "平底锅加少许食用油|肉馅朝下入锅，煎至定型|翻面煎出虎皮纹|加入调味汁焖煮至猪肉馅中心达到 71℃|"
        "收浓汤汁，关火装盘",
    ),
    "芝麻烧饼": (
        "面粉 330g|酵母粉 3g|白糖 3g|温水 180g|食用油 40g（另备少量烙饼用）|盐 2g|十三香 4g|白芝麻少许",
        "将面粉 300g 倒入盆内|加入酵母粉 3g|加入白糖 3g|倒入温水 180g|加食用油 20g，揉成面团|醒面 10 分钟|"
        "另取小碗加入面粉 30g|加入盐 2g|加入十三香 4g|加食用油 20g，调匀成油酥|面团擀成长方形|抹匀油酥|"
        "从一头卷起，分成 7 份|每份对折后收口|表面沾水，裹上芝麻|擀成圆饼|电饼铛预热，刷油|"
        "放入饼坯，表面刷油|盖上盖子选大饼档，烙到两面金黄、内部熟透后取出",
    ),
}

# Quantities specified only in the operation section, or computed from a
# variable in the upstream recipe. Materialize a single batch for the checklist.
FIXED = {
    "油酥": "面粉约 7.7g（每张饼）|油 10ml|盐 0.5g",
    "红烧茄子": "青茄子约 0.7 个|青辣椒半个|洋葱约 0.3 个|面粉 105g|酱油 5g|食用油 505ml|西红柿 1 个|大葱半颗|大蒜 3 瓣|鸡蛋 1 个|淀粉约 26g|盐约 8g",
    "脆皮豆腐": "老豆腐 1 块|鸡蛋 2 个|玉米淀粉 50g|生抽 20g|蚝油 10g|老抽 5g|白糖 10g|清水 200ml|食用油 18ml",
    "半成品意面": "半成品意面及酱料 520g|清水 50ml",
    "速冻水饺": "速冻水饺 7–10 个|水（约水饺体积的两倍）",
    "速冻馄饨": "速冻馄饨 12–20 个|清水约 600ml|盐、鸡精、胡椒粉、香油（无调料包时）|香菜（可选）",
    "牛奶燕麦": "牛奶 280ml|鸡蛋 1 个|燕麦 40g|饮用水 200ml|食用油少许|椒盐 3g（可选）",
    "水油焖蔬菜": "叶菜类蔬菜 300–500g|水 150ml|盐 3g|蚝油 3ml（可选）|食用油 2ml",
    "生汆丸子汤": "前腿肉 1 斤|盐 6g|胡椒粉 2g|土豆淀粉 40g|葱姜花椒水|蛋清 1 个|熟豆油|木耳|黄花菜|小香葱|粉丝|鸡粉|香油|香菜",
    "龟苓膏": "龟苓膏粉 25g|冷水 120ml|开水 500ml|白砂糖 100g",
    "微波炉腊肠煲仔饭": "米 200ml|腊肠 1 根|鸡蛋 1 个|红萝卜 1 个|盐 5g|油 15ml|生抽 10ml|香葱 1 根|青菜|水 400ml",
    "凉皮": "凉皮 300g|面筋|芝麻酱 30g|黄瓜 100g|绿豆芽 50g|蒜 10g|盐 4g|鸡精 2g|生抽 5g|老抽 1g|香油 1g|蚝油 2g|香醋 5g",
    "羊排焖面": "带皮羊排 500g|青椒 2 个|甜椒 2 个|大葱|花椒|干辣椒|生姜 4 片|白砂糖|老抽|盐|油|宽面条",
    "炸薯条": "速冻薯条 400g（主食份，作小食约 100g）",
    "微波炉蛋糕": "鸡蛋 1 个|面粉 15g|泡打粉 2.5g|糖 10–15g|盐 1g|黄油约半个鸡蛋大小|巧克力或香蕉（可选）|坚果、饼干碎等配料（可选）",
    "水煮玉米": "带皮玉米 1 个|水（没过玉米）|盐 2g|糖少许（可选）",
    "猪皮冻": "猪皮 1kg|水 4kg|盐 13g|味精 10g|鸡精 15g|生抽 50ml|老抽 20ml|葱 20g|姜片 20g|八角 10g|花椒 5g",
    "溏心蛋": RECIPES["溏心蛋"][0],
    "酒酿醪糟": "糯米 800g|甜酒曲（按包装说明配比）|清水 720g（蒸饭）|凉开水 600g（发酵）|温开水 20ml",
}
EXTRA = {
    "咖喱炒蟹": "生粉", "酱炖蟹": "小葱", "意式香肠北非蛋": "面包|帕马森干酪（可选）|欧芹（可选）|干辣椒碎（可选）",
    "金枪鱼酱三明治": "芝士片（可选）|火腿片（可选）", "葱油": "香菜（可选）", "牛油果拉西": "薄荷叶或坚果碎（可选）",
    "乡村啤酒鸭": "小米椒", "小酥肉": "植物油", "山西过油肉": "料酒|陈醋|花椒粉|鸡精", "番茄红酱": "干罗勒或百里香",
    "腐乳肉": "香葱", "萝卜炖羊排": "白芷", "蒜苔炒肉末": "食盐", "蚂蚁上树": "小葱", "豉汁排骨": "葱花|白芝麻",
    "黄焖鸡": "食用油|味精（可选）", "紫菜蛋花汤": "葱花|清水 1.5L|油 5ml|香油|虾仁（可选）",
    "罗宋汤": "蔬菜高汤", "金针菇汤": "鸡蛋（可选）", "印度烤饼": "芝麻（可选）", "印度焖饭": "番茄",
    "炸酱面": "蒜（可选）", "蒸卤面": "食用油", "鲜肉烧卖": "高汤或浓汤宝", "凉拌油麦菜": "盐",
    "酸辣蕨根粉": "蕨根粉|小米辣（可选）|蒜（可选）|葱（可选）", "炒土豆和胡萝卜蒸菜": "蒜",
    "炒茄子": "菜籽油或花生油", "葱煎豆腐": "青辣椒", "金针菇日本豆腐煲": "盐",
    "上汤娃娃菜": "葱 3g|姜 10g|蒜 10g|盐|糖|淀粉|蚝油|味精|食用油|水 300g",
    "地三鲜": "葱 5g|蒜 15g|姜 5g|生抽 10ml|糖 10g|水 80ml|豆瓣酱 15ml|食用油 165–180ml",
    "椒盐玉米": "食用油", "烤茄子": "辣椒", "中式馅饼": "胡萝卜", "日式咖喱饭": "咖喱块 115g|熟米饭|食用油|花椰菜、培根或煎蛋（可选）",
    "日式肥牛丼饭": "味淋 40g|酱油 30g|蚝油 20g|糖 5g|老抽 5g（可选）|水或出汁 250g|大米 160ml|食用油|温泉蛋（可选）",
    "炒凉粉": "大蒜", "炒意大利面": "菜籽油", "烙饼": "食用油", "西红柿鸡蛋挂面": "葱|青椒",
    "鲣鱼海苔玉米饭": "熟米饭", "昂刺鱼豆腐汤": "料酒 5ml", "空气炸锅鸡翅中": "罗勒碎（可选）", "农家一碗香": "姜片",
    "枝竹羊腩煲": "料酒|蚝油|葱段|洋葱或红葱头", "淄博烧烤": "芝麻盐", "澳门湿版免治牛肉饭": "黄油|小葱|黑胡椒|米饭",
    "老妈蹄花": "料酒|白芷|盐|小米椒|香醋|花椒油|油泼辣子（可选）", "老式锅包肉": "味精",
    "贵州辣子鸡": "豆瓣酱|酒糟", "香干芹菜炒肉": "大蒜|花椒（可选）|鸡精（可选）",
    "烤鱼": "绿豆芽|火锅底料半包|豆瓣酱 15–20g|熟花生米|白芝麻|香菜|孜然粉|白糖 5g|生抽 5ml",
    "戚风蛋糕": "柠檬汁或白醋（可选）", "排骨苦瓜汤": "盐|白胡椒|水 1800ml",
    "水煮鱼": "热水 150ml", "凉拌鸡丝": "料酒|凉开水",
    "可乐鸡翅": "食用油少许", "香煎五花肉": "酱油 8g|盐 1g|味精 1g|料酒 10g|姜 2 片|大蒜 2 瓣|豆瓣酱",
    "香煎翘嘴鱼": "豆瓣酱|青椒|鸡精|十三香|陈醋", "煎饺": "食用油 10–15ml|清水|黑芝麻|葱花",
    "鸡蛋羹": "温水（蛋液体积的 1–1.5 倍）", "尖椒炒牛肉": "蒜|尖椒|食用油",
    "温泉蛋": "冰水|昆布酱油（可选）|香葱（可选）", "香辣鸡爪煲": "料酒|油|生抽|老抽|辣椒面（可选）|五香粉|盐|鸡精",
    "炒年糕": "鸡蛋（可选）|青菜（可选）", "冷吃兔": "兔肉（按实际斤数计算调料）",
}


BULLET = re.compile(r"^\s*(?:[-+*]|\d+[.、])\s+")
RAW = {"牛油火锅底料", "烤箱版巴斯克芝士蛋糕", "无厨师机蜂蜜面包"}


def plain(line: str) -> str:
    """Remove presentation syntax, preserving link captions and scale formulas."""
    line = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", line)
    line = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", line)
    line = re.sub(r"[\U00010000-\U0010ffff☕️]|\\|/per\b", "", line).replace(chr(96), "")
    line = re.sub(r"\*\s*份数|份数\s*\*", "", line)
    line = re.sub(r"(?<=[\d数倍])\s*\*\s*(?=\w)", " × ", line)
    line = line.replace("**", "").replace("*", "").strip(" _。;；，,")
    line = line.replace("耗油", "蚝油").replace("无菌鸡蛋", "巴氏杀菌鸡蛋")
    return re.sub(r"\s+", " ", line).strip()


from recipes_htc import REVIEWED
RECIPES.update(REVIEWED)
FIXED["冷吃兔"] = (
    "兔肉 1 斤|盐 2 克|味精 1 克|蚝油 5 克|料酒 10 克|食用油 按锅大小分批炸制，液面不超锅高三分之一|"
    "大蒜 半头|生姜 与蒜等重|葱 15 克|干辣椒 按口味|青花椒 约三分之一小碗（按口味减少）|"
    "八角 1 粒|桂皮 一小块|香叶 5 片|山奈 一小块|白蔻 2 颗|小茴香 15 克|白芝麻 25 克"
)
RECIPES["凉拌鸡丝"] = (
    "鸡胸肉 200 克|麻油 5 毫升|生抽 4 毫升|香醋 4 毫升|白糖 3 克|盐 2 克|姜 20 克|料酒 20 毫升|饮用水 足量",
    "生姜切片|冷藏解冻后的鸡胸肉放入锅中|加水没过鸡肉|加入姜片|倒入料酒 20 毫升|大火煮开|转中火撇去浮沫|"
    "煮 5–7 分钟后开始检查|测鸡胸最厚处，继续煮到中心温度至少 74℃|用干净夹子取出，摊凉到不烫手|顺纹理撕成细丝|"
    "另取干净的碗，加入麻油 5 毫升|加入生抽 4 毫升|加入香醋 4 毫升|加入白糖 3 克|加入盐 2 克|搅拌至糖盐溶解|倒入鸡丝，拌匀即食"
)


def ingredients_for(name: str, raw: str, calc: str) -> list[str]:
    fixed = RECIPES.get(name, ("", ""))[0] or FIXED.get(name)
    if fixed:
        return fixed.split("|")
    lines = (raw if name in RAW else calc).splitlines()
    result = []
    group = ""
    for line in lines:
        line = line.strip()
        if line in ("计量说明：", "### 工具"):
            break
        if line.startswith("|"):
            cells = [plain(item) for item in line.strip("|").split("|")]
            if cells[0] == "原料" or "-" in cells[0]:
                continue
            if name == "戚风蛋糕":
                result.append(f"{cells[0]} {cells[2]}（6 寸）")
            else:
                result.append(f"{cells[0]} {cells[1]}{cells[2]}")
            continue
        if line.startswith(("### ", "**")) or line in ("- **酵头**", "- **面团**", "可选（巧克力味）", "可选（洒在顶部）"):
            group = plain(line.lstrip("*#- ")).rstrip("：:")
            if group in ("原料", "香料", "主料", "辅料"):
                group = ""
            continue
        if not BULLET.match(line):
            continue
        item = plain(BULLET.sub("", line))
        if item in ("调味品", "小料", "必须配料", "进阶配料", "可选配料",
                    "酒（任选其一）：", "草莓糖浆:", "冰淇淋底料:") or item.endswith("部分："):
            group = item.strip("：:")
            continue
        if item.startswith(("单人，", "基于茉莉绿茶版本准备", "其中青菜体积", "老油 ??", "粉碎机", "白酒(52%VOL)")):
            continue
        if item.startswith("老油 ?"):
            item = "整形香料 150g（下列香料混合）"
        item = re.sub(r"(的?数量|的?用量为|量(?= ?=))[:：]?", " ", item)
        item = item.replace(" = ", " ").replace("#不喜可不加", "（可选）").replace(" or ", "或")
        item = re.sub(r" +", " ", item).strip()
        if name == "炸酱面" and "选择了" in item:
            item = "挂面 150g 或普通面条 250g"
        if name == "杀猪菜" and item.startswith("蘸料"):
            result.extend("蘸料 · " + s for s in item[3:].split("、"))
            continue
        if group:
            item = group + " · " + item
        result.append(item)
    if name in EXTRA:
        result.extend(EXTRA[name].split("|"))
    return list(dict.fromkeys(result))


# Ranges alert at the lower bound. Keep the entire range in the instruction,
# so the cook can judge doneness and extend time if necessary.
DIGITS = "零一二三四五六七八九"
NUMBER = r"(?:\d+(?:\.\d+)?|半|[零一两二三四五六七八九十]+)"
RANGE = r"(?:\s*(?:[-—–~～]+|至|到)\s*" + NUMBER + r")?"
UNIT = r"(?:个?\s*小时|分钟?|秒钟?|[sS](?![a-zA-Z])|[mM][iI][nN]|[hH](?![a-zA-Z]))"
TIME = re.compile(r"(?<![.\d])(" + NUMBER + ")" + RANGE + r"\s*(" + UNIT + r")(?!之[一二三四五六七八九十]|熟|量|成|米|内钟)")
QTY = r"\d+(?:\.\d+)?(?:/\d+)?" + RANGE + r"\s*(?:毫升|千克|克|kg|[gG]|[mM][lL]|[lL]|[汤茶大]匙|勺|小?勺|个|片|根|瓣|粒|颗|斤|只|段|匙|滴|条|袋|罐|块)"
AMOUNT = re.compile(QTY)


def number(text: str) -> float:
    if text == "半":
        return 0.5
    if text[0].isascii():
        return float(text)
    text = text.replace("两", "二")
    if "十" in text:
        a, _, b = text.partition("十")
        return (DIGITS.index(a[-1]) if a else 1) * 10 + (DIGITS.index(b[0]) if b else 0)
    return DIGITS.index(text[0])


def duration(text: str) -> int:
    text = text.replace("个半小时", ".5小时").replace("1 分半", "1.5 分")
    for m in TIME.finditer(text):
        unit = m[2].replace(" ", "").lower()
        scale = 3600 if "时" in unit or unit == "h" else 60 if unit in ("分", "分钟", "min") else 1
        seconds = round(number(m[1]) * scale)
        if seconds <= 0 or seconds > 604800:
            continue
        if re.search(r"(?:每隔?|间隔|超过|不要超过|剩余|提前|倒数)\s*$", text[:m.start()]):
            continue
        if re.search(r"(?:切勿|禁止|不要|请勿|不可)[^，。；,]*$", text[:m.start()]):
            continue
        if unit == "分" and (re.match(r"(?:之|钟|熟|批|次|大小|等|进行|为|黏|粘|[（(])", text[m.end():])
                              or (m[1] == "三七" and text[:m.start()].endswith("肥瘦"))):
            continue
        if re.match(r"(?:之?后|过去了|时取出)", text[m.end():]) and m.start() == 0:
            continue
        more = TIME.match(text, m.end() + len(text[m.end():]) - len(text[m.end():].lstrip()))
        if more and ("秒" in more[2] and scale == 60 or "分" in more[2] and scale == 3600):
            seconds += round(number(more[1]) * scale / 60)
        return seconds
    return 0


def step(text: str, tip: str = "") -> dict:
    item = {"text": text}
    seconds = duration(text)
    if seconds:
        item["seconds"] = seconds
        if re.search(r"\d\s*(?:[-—–~～]+|至|到)\s*\d+\s*" + UNIT, text):
            tip = (tip + " " if tip else "") + "从时间范围的下限开始提醒，请检查状态，必要时继续。"
    if tip:
        item["tip"] = tip
    return item


# Preserve the matched recipe's meaning but avoid reproducing unsafe or
# incompatible instructions verbatim (notably hot oil, eggs, and poultry).
REPLACE = {
    "放室温自然解冻 5 小时": "提前放冰箱冷藏室解冻", "常温静置至少": "冷藏静置至少",
    "室温(20°C - 25°C)静置腌制": "冷藏腌制", "泡一晚上": "放冰箱冷藏泡发",
    "约 1-2 天，具体时间需结合气温与阳光": "不要室外晾晒",
    "放置一夜更加入味": "及时分装冷藏，隔夜后充分加热再食用",
    "提前一晚清水浸泡": "提前一晚用清水冷藏浸泡", "浸泡一夜": "冷藏浸泡一夜",
    "浸泡在冷水中 3 小时以上": "放在冰箱里用冷水浸泡 3 小时",
    "不要开盖保温，自然冷却并浸泡一晚上（这样会更入味）": "按说明彻底泄压再开盖，分装后尽快冷藏入味",
    "用喷火枪去除毛囊": "请店家清理干净猪毛", "很可能": "可能",
    "用手感受花卷的表面温度": "用食物温度计检查花卷中心是否热透",
    "用右手拿着湿抹布": "戴干燥隔热手套", "用右手拿着抹布": "戴干燥隔热手套",
    "自来水": "饮用水", "无情铁手": "夹子", "国内的热油": "锅内的热油",
    "7 成热（刚刚开始冒烟）": "适宜油炸的温度", "油需要烧到冒烟": "油热即可",
    "大先热锅到微微冒烟": "先热锅", "等油温到冒烟": "待油热", "热锅到微微冒烟": "热锅",
    "烧热至冒烟后": "烧热后", "冒烟后放入": "油热后放入", "烧至微微冒烟": "烧热",
    "当能看到锅里的油冒出一丝烟时": "油热时", "待能从油中看到冒出一丝烟时": "油热时",
    "大火让油温升高至轻微冒烟": "油热后", "油轻微冒烟后下入": "油热后下入",
    "七成热（微微冒烟）": "约 170℃", "约 200-240 度": "以温度计测至约 170℃ 为准",
    "油温升高到 200 摄氏度": "油温升高到 175 摄氏度", "200 度的热油": "热油",
    "油温升至 200℃（七成热）": "将油温升至 175℃", "180-200 ℃": "约 170℃",
    "有青烟，": "", "（有白烟冒出）": "", "待锅里冒烟": "锅热后",
    "用旺火烧至八成熟（约 200 度，油表有大量青烟，油状平静）": "加热至约 170℃",
    "将肉块皮朝下投入": "将肉块表面擦干后皮朝下轻放入锅", "炒至微微发糊": "炒出香味",
    "焙干至微微发糊": "焙干至出香味", "提前查看": "先查看", "作为 UI 点缀": "点缀",
    "并用手": "并用干净的手", "不确定是否熟了，可以试吃下": "不确定是否熟透时请继续加热",
    "水波蛋或半熟煎蛋": "全熟煎蛋", "（心急的小伙伴可以提早拿出来）": "",
    "（如图 4, 5, 6）": "", "（见附 4）": "", "煮沸后即可盛盘": "煮熟后即可盛盘",
    "（面粉 / 20）克": "5g", "（面粉 / 4）克": "26g", "（5）g": "5g", "（3）g": "3g",
    "（份数 × 5）g": "5g", "（份数 × 3）g": "3g", "放等待": "等待",
    "拍照技术有限, 味道还是很不错的": "", "1 分半钟": "1.5 分钟", "一分钟半": "1.5 分钟",
    "取出杯子（烫手啊啊啊啊↑）并拍朋友圈就可以吃了": "确认熟透，用隔热手套取出杯子",
    "听到“滋啦”声即可": "注意防止油飞溅", "（温度 20~30）": "（温度 20–30℃）",
    "热油，油需要烧到冒烟": "热油，油热即可", "微微冒烟": "油热",
    "若是从冷冻柜里取出，需要提前": "若是冷冻的，需要提前",
}
STOP_AT = {
    "回锅肉": "### 简易版本", "宫保鸡丁": "### 稍加复杂", "青椒酿": "### 虾滑",
    "金菲士": "如果有雪克瓶", "半成品意面": "### 方法二", "排骨苦瓜汤": "使用电压力锅",
    "日式咖喱饭": "### 3.冷藏", "日式肥牛丼饭": "### 3.冷藏", "酒酿醪糟": "9. 发酵结束后",
    "牛油火锅底料": "### 作为底料",
}
SKIP_SECTION = {
    "牛奶燕麦": "燕麦烹饪快速方法", "戚风蛋糕": "空气炸锅特别操作指南",
    "卤菜": "保存卤水",
}


def route(name: str, body: str) -> str:
    if name in STOP_AT:
        body = body.split(STOP_AT[name])[0]
    if name in SKIP_SECTION:
        body = re.sub("### " + SKIP_SECTION[name] + r".*?(?=### |\Z)", "", body, flags=re.S)
    if name == "牛油火锅底料":
        body = body.replace("八成热(240±10°C)", "约 165℃").replace("放入 " + chr(96) + "白酒" + chr(96) + " 炒散", "关火")
        body = body.replace("（老油） 此刻放入 颗粒香料", "加入洗净、沥干水分的整形香料 150g，中小火翻炒出香味")
        body += "\n8. 关火，将底料分装至耐热容器，尽快冷却后冷藏或冷冻"
    if name == "酒酿醪糟":
        body = body.replace("8g 安琪甜酒曲", "按包装说明计量的甜酒曲").replace("600g 清水", "600g 凉开水")
        body = body.replace("盖上盖子或保鲜膜密封好", "使用食品发酵专用容器，按说明预留排气空间")
        body += "\n9. 有霉斑或异常时整批丢弃，正常成品立即冷藏，尽快食用"
    if name == "微波葱姜黑鳕鱼":
        body = body.replace("密封袋", "微波炉专用碗").replace("袋内", "碗内").replace("袋子", "碗").replace("袋中", "碗中")
        body = body.replace("封好微波炉专用碗", "盖上留有排气孔的微波专用盖").replace("190℃", "160℃")
    if name == "微波炉腊肠煲仔饭":
        body = body.replace("磕入鸡蛋", "淋上彻底打散的蛋液").replace("盖上盖", "盖好微波炉专用盖并留出排气孔")
    if name == "卤菜":
        body = body.replace("，加入 150ml 热水，搅拌均匀备用", "时立刻离火，切勿向热糖液加水")
    if name == "红芸豆拌饭":
        body = re.sub(r"^2\. .*?使用高压锅.*$", "2. 丢掉泡豆的水，换足量新水，大火滚煮至少 10 分钟", body, flags=re.M)
    if name == "鹰嘴豆炸饼":
        body = re.sub(r"^\d+\. .*?使用高压锅.*$", "", body, flags=re.M)
    if name == "香煎翘嘴鱼":
        body = re.sub(r"^3\. .*晾晒.*$", "3. 取出腌好的鱼，保持低温，切勿在室外晾晒", body, flags=re.M)
    if name == "虎皮肘子":
        body = re.sub(r"^2\. 如有火焰喷枪.*$", "2. 购买时请商家处理干净猪毛", body, flags=re.M)
        body = re.sub(r"^3\. 如无火焰喷枪.*$", "", body, flags=re.M)
    if name == "羊排焖面":
        body = re.sub(r"^7\. .*", "7. 另起锅按包装说明将宽面煮熟，沥干备用", body, flags=re.M).replace("以及面皮", "以及宽面")
    if name == "土豆炖排骨":
        body = body.replace("40 分钟后打开锅盖", "打开锅盖")
    if name == "炒青菜":
        body = body.replace("计算好的清水", "70ml 清水")
    if name == "苏格兰蛋":
        body = re.sub(r"^6\. 油温.*$", "", body, flags=re.M)
    return body


ACTION = re.compile(
    r"^(?:然后|之后|随后|最后|再|同时|并且|并|接着|接下来|继续|立刻|先|后|迅速|缓慢|慢慢|迅速地|快速|均匀|轻轻|一起|立即|依次|分别|中途|此时|现在|趁热|再次|出锅前|将锅内的|转为?中小火)*"
    r"(?:把|将|[放倒加下投调淋撒盛取舀移铺拌滴装]入|放[至在到]|加入?|倒[至上出掉]|打入|撒上?|淋上|挤入|"
    r"捞|冲洗|清洗|淘洗|洗净|刷|剪|擦|切|去[皮蒂除籽壳]|剁|翻[面炒拌动]|[煸搅拌炒打调]匀|搅拌|滑散|炒|"
    r"蒸|焖|炖|煮|熬|煎|炸[至制熟]|大火|中[大小]?火|小火|转[大小中]|[起关开]火|[开盖揭]盖|盖[上好]|"
    r"烤|预热|收汁|撇|沥|尝|捣|倒入|装[碗盘]|出锅|盛[出盘]|浸泡|腌制?|静置|冷藏|冷冻|等待|晾凉|"
    r"舀出|擀|揉|压|用[刀筷锅刮勺]|取出|倒扣|铺上|换|挤|夹[出入]|打[散发]|准备)"
)
ADD = re.compile(r"^(.{0,17}?(?:放入|倒入|加入|下入|调入|淋入|撒入|撒上|放入|倒进|拌入|下锅|加|下|放|混合))\s*[:：]?\s*(.+)")
SPICE = re.compile(
    r"^(?:少许|全部|剩余的?|剩下的?|准备好的|切好的|切碎的|适量|一半的?|小?半|一小?撮|精制|生|熟|食用|调味料|干|新鲜|研磨)*"
    r"(?:盐|姜|[小大青香]葱|葱|大蒜|蒜|生姜|花椒|青花椒|干辣椒|辣椒|小米[辣椒]|食盐|糖|白糖|白砂糖|冰糖|料酒|味淋|"
    r"醋|香醋|陈醋|白醋|老抽|生抽|酱油|蚝油|鸡精|味精|胡椒|白胡椒|黑胡椒|八角|香叶|桂皮|鸡粉|香油|"
    r"芝麻油|植物油|食用油|水|温水|清水|纯净水|豆瓣酱|郫县豆瓣酱|芝麻|白芝麻|淀粉|玉米淀粉|香菜|豆豉|黑芝麻|牛奶|面粉|鸡蛋|蛋白|蛋黄)"
    r"(?:粉|粒|末|沫|丝|碎|片|段|泥|圈|蓉|瓣|花|酱|油|水|叶|结|白|根|绿|精|茸|丁|条|酱油|皮|尖)?$"
)
TRAILING = re.compile(r"(快速翻炒|翻炒|搅拌|搅匀|拌匀|炒匀|炒香|爆香|炒至|煸炒|腌制|调味|一起炒|搅和|烧开|煮开|煮沸|熬煮|烧至|加热|煮至|拌均匀|装盘|焖煮|拌好|备用|烧热|混合|炒出)")


def split_outer(text: str, separators: str) -> list[str]:
    """Do not break a decimal, a substitution or a parenthetical explanation."""
    depth, start, parts = 0, 0, []
    for i, c in enumerate(text):
        if c in "（(【“「《":
            depth += 1
        elif c in "）)】”」》":
            depth = max(0, depth - 1)
        elif depth == 0 and c in separators:
            if i > start and text[start:i].strip():
                parts.append(text[start:i].strip())
            start = i + 1
    if text[start:].strip():
        parts.append(text[start:].strip())
    return parts


def measure_map(items):
    result = {}
    for item in items:
        item = item.split(" · ")[-1].strip()
        pair = re.match(r"^([\u4e00-\u9fff]{1,10})\s*[:：]?\s*(" + QTY + ")", item)
        if pair:
            key, qty = pair.groups()
        else:
            pair = re.fullmatch(r"(" + QTY + r")\s*(?:的)?([\u4e00-\u9fff]{1,10})", item)
            if not pair:
                continue
            qty, key = pair.groups()
        if "可选" in item:
            qty += "（可选）"
        result[key] = None if key in result else qty
    return result


def is_ingredient(s: str, amounts: dict) -> bool:
    value = re.sub("（.*?）|\\(.*?\\)", "", s)
    value = AMOUNT.sub("", value).strip(" ：:约的")
    extra = ("小豆蔻", "肉桂棒", "丁香", "五香粉", "南腐乳", "黄豆酱", "山奈", "白蔻", "小茴香",
             "卤料包", "洋葱", "山药", "肉末", "萝卜干", "酸豆角", "麻油", "生粉", "水煮蛋",
             "拍碎的生姜", "浓奶油", "甜炼乳", "香草精", "蒜蓉辣酱", "味极鲜酱油", "精盐", "熟猪油")
    return bool(value and (value in amounts or value in extra or SPICE.match(value)))


def seasonings(sentence, amounts):
    """Expand unambiguous additive lists. Leave alternatives (或、任选) intact."""
    match = ADD.match(sentence)
    if not match:
        return [sentence]
    prefix, foods = match.groups()
    if "任选" in foods or "或" in foods:
        return [sentence]
    equal = re.fullmatch(r"(.+?)各\s*("+QTY+r")", foods)
    if "各" in foods and not equal:
        return [sentence]
    parts = split_outer(equal[1] if equal else foods, "、，,和与及+")
    if len(parts) < 2:
        return [sentence]
    ending = []
    if re.match(r"^(?:用手|充分|彻底|再|开大火|烧开|沸腾后|翻炒|焯|搅拌)", parts[-1]):
        ending.append(parts.pop())
        parts[-1] = parts[-1].removesuffix("后")
    if equal:
        parts = [s+" "+equal[2] for s in parts]
    tail = TRAILING.search(parts[-1])
    if tail:
        ending.insert(0, parts[-1][tail.start():])
        parts[-1] = parts[-1][:tail.start()].strip()
    if not all(is_ingredient(p, amounts) or (AMOUNT.search(p) and len(p) < 15) for p in parts):
        return [sentence]
    repeat = "可选加入" if "可选" in prefix else "加入"
    return [prefix + parts[0]] + [repeat + p for p in parts[1:]] + ending


def clauses(line, amounts):
    for sentence in split_outer(line, "。；;！!"):
        group = []
        for fragment in split_outer(sentence, "，,"):
            if not group:
                group.append(fragment)
                continue
            before = group[-1]
            new_action = ACTION.match(fragment) or (TIME.search(fragment) and TIME.search(before))
            if new_action and len(before) >= 2 and not re.search(
                r"(?:如果|否则|若|时|后|然后|直到|当|^大火|^小火|^中小火|^中火|^可选|^注意|^建议|^期间|^最后|^随后|^小心|^接着|^此时|^同时|^下面|^开火|^待.{1,16}|^如.{0,8})$",
                before,
            ) and not re.search(r"^(?:直至|以|使其|不要|确保|防止|避免|直到|约|大约|以免|或)", fragment):
                group.append(fragment)
            else:
                group[-1] += "，" + fragment
        for piece in group:
            yield from seasonings(piece, amounts)


def parse_steps(name: str, body: str, ingredients: list[str]) -> list[dict]:
    if name in RECIPES:
        return [step(t) for t in RECIPES[name][1].split("|")]
    amounts = measure_map(ingredients)
    output = []
    for original in route(name, body).splitlines():
        line = original.strip()
        if not line or line.startswith(("#", "!", "---", ">1.", ">2.", ">3.", ">当", "拍照技术", "图片")):
            continue
        text = plain(BULLET.sub("", line.lstrip("> ")))
        for old, new in REPLACE.items():
            text = text.replace(old, new)
        if not text or text.startswith(("夸赞一下", "操作如下", "建议在此之前", "在烧水的时候可以", "这一步针对", "两分钟快速", "烹饪基本", "这一步可以省略", "酵头是预", "食材预处理很", "虾滑酿青椒", "如果使用明火", "如果有煤气灶", "如果没有烤箱", "如果没有微波炉", "这里的糖醋汁", "建议，不确定", "注：本过程适用", "完成啦", "Enjoy", "开始享受", "开心的享", "享用", "如果您", "酿心", "柠檬的处理", "正式调配")):
            continue
        text = re.sub(r"第\s*\d+\s*步(?:中的?|的)?", "之前准备的", text)
        text = text.replace("按照上一步计算好的", "适量的")
        if output and (line.startswith(">") or text.startswith(("注意", "注：", "提示", "建议", "tips:", "切记", "若不", "ps：", "此时应", "视觉特征", "小贴士", "为了"))):
            output[-1]["tip"] = (output[-1].get("tip", "") + " " + text).strip()
            continue
        for part in clauses(text, amounts):
            if len(part) < 2 or re.fullmatch("备菜[:：]?|制作|准备|烹饪|完成|[.…。]+", part):
                continue
            if output and part.startswith(("注意", "切记", "如图", "防止", "否则", "此时可以看到", "目的是", "这是因为", "不需要", "以免", "（注意")):
                output[-1]["tip"] = (output[-1].get("tip", "") + " " + part).strip()
                continue
            output.append(step(part))
    # Remove orphan Markdown list headers, and handle context-dependent exceptions.
    output = [s for s in output if s["text"] not in ("然后加入", "加入", "并放入")]
    for s in output:
        t = s["text"].replace("$pm 5$", "±5").replace("times ", "× ").replace("$","")
        t = t.replace("油温 8 成热时下入兔肉", "约 170℃ 时分批放入已吸干表面水分的兔肉")
        t = t.replace("炒至油温 8 成热", "加热至约 170℃，不要让油冒烟")
        t = t.replace("220℃（八成热）", "约 180℃，不要让油冒烟")
        t = t.replace("一直烧油直到听到油炸声", "加热至约 170℃，不要烧至冒烟")
        if name == "冷吃兔":
            t = t.replace("小葱/大葱/洋葱洗净，洋葱切成小块", "洗净葱，切段。所有待炸调料都要彻底沥干")
            t = t.replace("小葱/大葱/洋葱", "葱段").replace("炸至兔肉微微焦黄时捞出兔肉", "炸到兔肉熟透、表面微黄后捞出")
            t = t.replace("升高油温", "保持适中油温，避免冒烟").replace("开大火保持适中油温，避免冒烟", "保持中火")
            t = t.replace("加入青花椒", "加入青花椒，约三分之一小碗，可酌减")
        t = t.replace("比例=>", "比例为 ").replace("倒入#2 配好的料汁","倒入先前调好的料汁")
        t = t.replace("收汁到下图后", "汤汁收浓后").replace("味极鲜酱油酱油", "味极鲜酱油")
        if "速度大约是 1 秒钟" in t:
            s.pop("seconds", None)
        if "高压锅" in t:
            s["tip"] = "按设备说明加水和控量。必须完全泄压、安全锁落下后才能开盖，不能强行开盖。"
        if t.startswith("15 分钟之后，把高压锅"):
            t = "关火并等待高压锅完全泄压，确认安全锁落下后开盖，将熟透的猪蹄和汤转入炒锅"
        s["text"] = t
    # Only inline an entire amount when not divided across separate additions.
    full = " ".join(s["text"] for s in output)
    for current in output:
        match = ADD.match(current["text"])
        if not match:
            continue
        prefix, ingredient = match.groups()
        amount = amounts.get(ingredient)
        if amount and full.count(ingredient) == 1 and not re.search(r"少许|适量|剩|半|部分", prefix):
            current["text"] = prefix + ingredient + " " + amount
    if name == "荔枝肉":
        for i, item in enumerate(output):
            if item["text"] == "加入生粉 10 g 香醋":
                output[i:i+1] = [step("加入生粉 10g"), step("加入香醋 2ml")]
                break
    return output


def convert(file: Path, base: Path) -> dict:
    path = file.relative_to(base).as_posix()
    name = file.stem
    intro, raw, calc, body, _ = re.split("^## [^\n]*\n", file.read_text(encoding="utf-8-sig"), flags=re.M)
    ingredients = ingredients_for(name, raw, calc)
    steps = parse_steps(name, body, ingredients)
    result = {
        "id": "htc-" + hashlib.sha256(path.encode()).hexdigest()[:12],
        "source": "htc", "path": path, "name": name, "category": CATEGORY[file.relative_to(base).parts[1]],
        "method": METHOD[name], "ingredients": ingredients, "steps": steps,
    }
    sentences = [plain(l).split("。")[0] for l in intro.splitlines() if l and l[0] not in "!#[>-" and not l.startswith("预估")]
    if sentences and 10 <= len(sentences[0]) <= 88 and not re.search(r"研究|营养|补充|富含|功效|点燃|杀菌|疾病|健康|卡路里|无菌|有益|维生素|微波炉|热量|免疫", sentences[0]):
        result["intro"] = sentences[0] + "。"
    if name in ("溏心蛋", "完美水煮蛋", "温泉蛋", "韩国麻药鸡蛋", "提拉米苏"):
        steps[0]["tip"] = "需保留生或半熟质地时，选择明确标注已巴氏杀菌的蛋。普通鸡蛋应彻底煮熟。"
    if name in ("B52轰炸机", "长岛冰茶", "Mojito莫吉托", "可乐桶", "金汤力", "金菲士", "海边落日"):
        steps[0]["tip"] = "含酒精，仅限成年人。远离火源，饮酒后不要驾驶。"
    if name == "淄博烧烤":
        steps[0]["tip"] = "炭火烧烤必须在通风良好的室外进行，禁止在室内使用炭火。"
    if name == "太阳蛋":
        result["notes"] = "为避免整蛋微波加热爆裂，改用平底锅煎制。"
    if name == "微波炉荷包蛋":
        result["notes"] = "为避免蛋黄爆裂，本版将整蛋改成打散的蛋液。"
    if name in ("田螺酿", "血浆鸭", "尖叫牛蛙"):
        steps[-1]["tip"] = "使用正规渠道购买的食材，彻底加热至熟透，生熟分开处理。"
    if not steps or not ingredients:
        raise ValueError("Missing key recipe fields in " + path)
    return result


def build(base: Path, destination: Path):
    files = sorted((base / "dishes").rglob("*.md"), key=lambda p: p.as_posix())
    if not files:
        raise ValueError(f"No recipes found at {base.resolve()}")
    rows = [convert(p, base) for p in files if "template" not in p.relative_to(base).parts]
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n]\n",
                           encoding="utf-8", newline="\n")
    print(len(rows), "recipes,", sum(len(r["steps"]) for r in rows), "steps,",
          sum("seconds" in s for r in rows for s in r["steps"]), "timers")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", nargs="?", type=Path, default=ROOT.parent / "htc")
    parser.add_argument("--output", type=Path, default=ROOT / "data/htc.json")
    args = parser.parse_args()
    build(args.checkout, args.output)
