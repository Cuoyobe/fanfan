# 饭饭 · fanfan

**从买菜到上桌，一次只做一步。** 饭饭是一个离线中文菜谱 Android 应用。挑选一道菜，勾好材料，再跟着屏幕上的那一个动作做。

[下载 Android 安装包](https://github.com/Cuoyobe/fanfan/releases/latest)　·　[版本记录](CHANGELOG.md)　·　[构建指南](BUILD.md)　·　[代码审查与验证](docs/REVIEW.md)

<p align="center">
  <img src="docs/screens/home.png" width="23%" alt="首页与做法分类">
  <img src="docs/screens/buy.png" width="23%" alt="鸡蛋挑选建议">
  <img src="docs/screens/salt.png" width="23%" alt="加入一克盐">
  <img src="docs/screens/pour.png" width="23%" alt="将蛋液倒入锅中">
</p>

## 试做一道菜

1. 在首页点「炒菜」或搜「番茄炒蛋」。可用空格组合食材，比如「鸡蛋 葱」，也可以搜「去腥」或「蒸」。也可以点底部第二栏「今天吃什么」，筛选食材、做法、少步骤或收藏。按「停！」选定当前菜，再点「就吃这个」。
2. 打开详情，点灯泡查看选购建议。加入清单后能在「清单」里按菜勾选。食材已经齐了就点「直接烹饪」。
3. 做完当前动作，点底部「完成，下一步」。左下角回退，右上角查看目录。退出时会记住进度，回到首页可继续。一次保留一道正在做的菜。
4. 有时间要求时，点「开始」。可暂停、继续或每次增减半分钟。时间到了会提示检查火候，确认后再继续。可试「家常水煮蛋」的 7 分钟计时。
5. 出锅后点「完成，开饭！」，查看礼花并记录做过的菜。喜欢的菜可以点爱心收藏。

## v1.2.0 的内容

**看清动作，再看用量。** 比如「加入一克盐」，橙色标出「加入」，绿色标出「盐」。选购建议只在备料相关页面出现。做菜时，只有当前操作需要的技巧才会显示。

全部制作步骤使用 50 类动作和状态示意。计时卡会缩小动画，给时钟留出位置。图形用于说明动作，具体用料、时间和火候看文字。[查看计时页](docs/screens/timing.png) · [查看动效检查记录](docs/MOTIONS.md)

| 来源 | 可跟做菜谱 | 整理方式 |
| --- | ---: | --- |
| [HowToCook](https://github.com/Anduin2017/HowToCook/tree/7263e6ed9a0defd0227151532afbd09a5cffa458) | 371 | 排除示例模板，按操作和调料拆分。部分分支选用一条家庭做法，重点菜谱人工细化。[上游许可](docs/HowToCook-UNLICENSE.txt) |
| [CookLikeHOC](https://github.com/Gar-b-age/CookLikeHOC/tree/4d8e06812f501b8369bb9f00804141462f22bf7c) | 230 | 依据菜名、食材、用量与工艺事实独立编写。批量折算和成品复热在菜谱中说明。另有 52 条放在「我的 → 配料与商品索引」。 |
| 饭饭原创 | 2 | 家常炒鸡蛋、家常水煮蛋 |

共 **603 道**，按 12 类做法浏览，含 9,965 个制作步骤、1,244 个预设计时和 16 种随步骤出现的技巧。菜谱和 4,715 条备料都有离线配图。同类食材可共用照片，混合材料和酱包用示意图，名称和用量以文字为准。

原始 664 条中，两个来源有 15 对完全同名的菜，例如西红柿炒鸡蛋、酸辣土豆丝。结合食材、做法和份量比对，一共合并 61 条。旧名仍可搜索，已开始的旧做法仍能继续。[合并清单](docs/MERGES.md)

「今天吃什么」每轮打乱候选顺序，近期选过的菜排到后面。按住「停！」就暂停换图，松手确认。少步骤筛选保留不超过 10 个操作步骤、预设计时合计不超过 20 分钟的菜，实际耗时受备料和火候影响。

菜谱可从详情打开对应版本的原文。上游没有公开的复合调料比例不作推算。部分菜品需要成品或半成品。饭饭与上述项目及餐饮品牌没有官方关系，未使用其品牌标识或实拍图。[配图制作说明](docs/ART.md)

## 安装和更新

- **从 v1.0.0 或 v1.1.0 升级**　若提示「下载或校验失败」，请从[最新发行页](https://github.com/Cuoyobe/fanfan/releases/latest)直接下载 APK 覆盖安装一次，保留本机记录。v1.1.1 已修复 Android 10 的签名读取问题。
- 支持 Android 8.0 及以上，建议使用已更新的 Android System WebView。请从 [GitHub Releases](https://github.com/Cuoyobe/fanfan/releases) 下载 `fanfan-版本号.apk`，按系统提示安装。随附的 `.apk.sha256` 是校验文件。
- 在「我的 → 检查更新」手动访问 GitHub 最新正式版。发现更新时会询问是否下载，核对 SHA-256、包名、版本和签名后交给 Android 确认安装。不会自动安装。若网络访问受限，可在发行页手动下载同签名的新版覆盖安装。
- 无需注册。没有广告、分析 SDK 或后台检查更新。收藏、清单、抽菜结果、做菜记录和进度只保存在本机，卸载或清除应用数据会丢失。
- 第一次计时可能向你申请通知权限。烹饪页会保持亮屏。静音、免打扰、后台限制、系统省电及强制停止应用可能影响提醒；重要计时请保持应用在前台。使用明火时请勿离开。

## 使用边界

原菜谱格式不一，部分复合动作和「适量」仍需结合锅具、原料及口味自行判断。计时范围通常从下限提醒，时间到不代表一定熟透。留意过敏原与预制食品包装说明。关于食材熟度与鸡蛋选择可参考 [FoodSafety.gov 温度表](https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures) 和 [FDA 鸡蛋指南](https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety)。

## 开发与审查

原生 Java 管理定时、通知、更新和外部链接。系统 WebView 渲染随 APK 分发的本地页面，菜谱、样式与图片均在包内。构建不依赖远程页面或第三方 Android 库。详见 [BUILD.md](BUILD.md)。

```sh
python -m unittest discover -s tests
node --test tests/kitchen.test.cjs
python tools/build.py --signing-dir ../signing
```

使用已有的 `data/` 即可构建。如要重建菜谱，先将两个上游仓库检出至表中指定的版本，然后在本仓库运行下列命令。CookLikeHOC 的整理表由人工维护，更新时需要复核新增工艺。

```sh
python tools/import_htc.py ../htc
python tools/import_hoc.py --check-source ../hoc
python tools/pack.py
```

报告菜谱问题时，请附上菜名、来源、步骤序号和预期操作，方便核对。
