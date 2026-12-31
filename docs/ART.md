# 配图说明

## v1.0.0

`app/src/main/assets/food.webp` 是使用内置 ImageGen 生成的九宫格示意图，经编码压缩后在界面裁切展示。图像不代表作者实拍或成品标准。未使用上游图片。

生成提示词如下。

Single photographic sprite atlas for an offline Chinese cookbook. A square divided exactly into a uniform 3 by 3 matrix of nine equal square food photographs, edge to edge no gutters or borders. No overlap between panels. Absolutely no text, numerals, labels, graphics or watermarks. Every square is a warm natural professional editorial food photograph, soft sunlight from a window, richly textured close-up, shot from slightly above, the dish centered, filling its square, in handmade pale ceramics on warm wood or linen, small natural variations in setting, fresh and delicious homestyle Chinese cooking. Top row, left to right: (1) vivid red juicy wedges of cooked fresh tomatoes stir-fried with large tender golden yellow scrambled egg curds, topped with a few chopped green scallions 西红柿炒鸡蛋, (2) glossy red-braised pork belly cubes 红烧肉 with layered fat and lean, (3) a whole steamed sea bass on an oval white plate with fine green onion and ginger shreds and soy sauce 清蒸鲈鱼. Middle row: (4) authentic mapo tofu 麻婆豆腐 with small tender tofu cubes in red spicy sauce with minced meat, (5) fluffy golden Chinese scrambled eggs with a few scallions, (6) golden steamed egg custard in a pale bowl with soy sauce and scallion garnish 鸡蛋羹. Bottom row: (7) spicy sour stir-fried finely shredded potato with red pepper slivers 酸辣土豆丝, (8) egg fried rice with separate grains, spring onion and small cubes of carrot, (9) chunky smashed cucumber salad with chopped garlic and chili in a dark vinaigrette 拍黄瓜. Precise triptych rows and columns with perfectly straight joins at 1/3 and 2/3.


## v1.1.0

内置 ImageGen 按顺序生成 14 张菜品图集与 13 张备料图集。每张为 7 × 7 网格，文件保存在 `app/src/main/assets/d0.webp` 至 `d13.webp`，以及 `i0.webp` 至 `i12.webp`。采用 WebP 质量 85，图集边长分别为 1,232 和 980 像素。保留上一版九道推荐菜的较高分辨率图。详见 [完整提示词](prompts.json)。

`data/catalogue.json` 按固定菜谱 ID 对应菜图。`data/ingredients.json` 记录备料格顺序，`tools/photos.py` 处理别名、分组前缀和同类用料。图片只帮助认识食材和菜品外观，不能用来判断食材是否新鲜、做熟或适合过敏人群。

步骤字体使用 [资源圆体 CN Medium 0.990](https://github.com/CyanoHao/Resource-Han-Rounded/releases/tag/v0.990) 的子集，重新命名为 FanFan Rounded，随包保留 [SIL OFL 1.1 与版权信息](../app/src/main/assets/ofl.txt)。未包含的字符回退至系统字体。

滑尺的纵深、刻线与按钮反馈参考 [SmartisanClock-Revived](https://github.com/Mangi-11/SmartisanClock-Revived) 的设计思路。界面以 CSS 和 JavaScript 独立实现，刻度仅显示当前计时进度。

## v1.2.0

沿用暖色近景的配图风格，增加两张九宫格图集，分别是 `detail0.webp` 和 `detail1.webp`。共 18 道菜，顺序见[详情图索引](detail-images.json)。加上首版的 9 张图，27 道菜可使用较大的原图。其余菜谱沿用原有图集，详情页按像素密度与可用宽度限制展示尺寸。

50 类动作和状态示意使用本地 SVG 和 CSS 绘制，包含金属、陶瓷和木质器具。没有引入第三方动图库。动效采用有限次循环，系统开启减少动态效果时展示静态示意。[设计与检查记录](MOTIONS.md)

## v1.2.2

核对 603 道成品图。首版和 v1.2.0 的三张九宫格保留，单格 418 × 418。原先 14 张 7 × 7 图集中展示的 576 道菜重新生成。旧图集退出 APK。食材图继续使用原有图集。

使用 ChatGPT 内置图像生成工具，按 [菜名顺序](dish-images.json) 每 16 道生成一张 4 × 4 正方形图集。从左到右、从上到下取图。画面要求为暖色自然窗光、浅木桌、浅色陶瓷餐具、突出菜品纹理的真实食物近景，无字无边框。按各行、列的亮度和色彩分界切分，留出接缝余量，独立编码为 WebP，质量 70。水煮牛肉单独生成，使用 900 × 900、质量 78 的 WebP。

文件名 `dish{photo}.webp` 使用 `data/catalogue.json` 中已有的图片编号。打包时按菜名验证每项归属，避免重复收录、漏图或混入备用文件。抽菜、详情页和列表共用同一文件。Android WebView 只需解码要显示的菜图。配图仅供参考，具体原料和份量以文字为准。

卤油用料依据 [CookLikeHOC 配料记录](https://github.com/Gar-b-age/CookLikeHOC/blob/4d8e06812f501b8369bb9f00804141462f22bf7c/配料/卤油.md)。原资料只列出部分成分，没有公开配方比例。
