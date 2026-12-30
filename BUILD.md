# 在本地构建饭饭

饭饭的包名为 `com.cuoyobe.fanfan`，支持 Android 8.0（API 26）及以上，编译和目标 API 均为 35。构建脚本只使用 Python 标准库、JDK 和 Android SDK，安装完这些工具后即可离线打包。脚本从 `data/` 合并、校验菜谱，生成 `app/src/main/assets/recipes.json` 后打包，不会重新抓取上游。

## 准备工具

使用 Python 3.11 或更新版本、JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0。可在 Android Studio 的 SDK Manager 中选择相应版本，或运行 [sdkmanager](https://developer.android.com/tools/sdkmanager) 安装。

```sh
sdkmanager "platforms;android-35" "build-tools;35.0.0"
```

设置 `JAVA_HOME` 指向 JDK 根目录，`ANDROID_HOME` 指向 SDK 根目录。也可将两者分别放在与项目同级的 `jdk` 和 `sdk` 目录。未设置 `JAVA_HOME` 且没有同级 JDK 时，脚本会使用 `PATH` 中的 Java 工具。以下命令均在仓库根目录执行。

## 首次本地试装

为自己的测试包单独创建签名，随后复用同一目录。Windows 可直接运行下列命令。部分系统的 Python 命令为 `python3`。

```sh
python tools/build.py --signing-dir ../fanfan-test-key --init-key
python tools/build.py --signing-dir ../fanfan-test-key
```

`--init-key` 仅生成新密钥，已有文件时会停止。脚本在仓库外创建 PKCS#12 密钥库 `fanfan.p12` 和随机口令文件 `fanfan.pass`。两个文件都要保密，请将目录访问权限限制为本人，并另做加密备份。不要提交这些文件，也不要将其放入发行附件、日志或截图。

本地测试签名与官方签名不同，二者不能相互覆盖安装。建议在独立的测试设备或模拟器上试装，以保留常用设备上的收藏和进度。Android 覆盖安装要求可接受的签名身份，请保管好原始密钥。[Android 应用签名说明](https://developer.android.com/studio/publish/app-signing)

## 构建正式版本

发布维护者应使用保管的原始签名目录。以下命令假设该目录位于项目同级的 `signing`。如果目录缺失，先从加密备份还原两个文件。请勿为已发布的应用重新生成密钥。

```sh
python tools/build.py --signing-dir ../signing
```

脚本使用 [AAPT2](https://developer.android.com/tools/aapt2) 编译资源与清单，用 javac 编译 Java 8 源码，由 [D8](https://developer.android.com/tools/d8) 生成 DEX，再用 [zipalign](https://developer.android.com/tools/zipalign) 对齐并用 [apksigner](https://developer.android.com/tools/apksigner) 签名。签名后会检查对齐、签名、包名、版本、启动入口、基础资源与 ZIP 完整性。以脚本成功退出和本次输出的 SHA-256 为准，失败时旧构建文件可能仍在。

以 1.2.1 为例，构建成功后得到两个文件。

- `build/fanfan-1.2.1.apk` 是可安装的签名包。
- `build/fanfan-1.2.1.apk.sha256` 记录 SHA-256 和对应文件名。

首次发行签名证书的 SHA-256 指纹为 `bda9a16e4ca5db831a728fabba693b198bca0e93cc242b22b0a68b06cf5b2c3a`。在构建日志的 `Signer #1 certificate SHA-256 digest` 一行核对。每个不同的 APK 有各自的文件哈希，同一签名证书的指纹保持不变。

## 版本与发布检查

1. 同时更新根目录 `version.properties` 中的 `versionName` 和 `versionCode`。例如从 `1.0.0`、`1` 升至 `1.0.1`、`2`。版本名固定为三段数字，版本号为单调递增的正整数。
2. 核对菜谱和前端资源，运行仓库的测试，再用原始签名构建。核对证书指纹、APK 文件名和版本号。
3. 在测试设备上验证首次安装和覆盖升级。建议检查离线搜索、烹饪页、前后台计时、完成提醒、收藏与更新入口。若已安装 Android SDK Platform Tools，可执行 `adb install -r build/fanfan-1.2.1.apk`，将文件名换为待测版本。
4. 用与构建内容一致的提交创建 Git 标签，例如 `v1.2.1`。将同一次构建的 APK 与校验文件上传至正式 GitHub Release，并填写更新说明。保留历史发行版，版本有误时递增版本号重新发布。


## 目录与配图维护

新增或移除菜谱后，同时更新 `data/catalogue.json` 的 ID、名称、图集位置及必要的合并目标。按 49 格一张图为新食材补充 `data/ingredients.json` 和对应 WebP。运行 `python tools/pack.py` 检查缺图和重复名称。保留既有 ID，避免破坏历史进度。


## 可选的界面回归

先运行 `python tools/pack.py` 生成离线数据。如果本机已安装 `playwright-core`，可将环境变量 `CHROMIUM` 设为 Chromium 或 Edge 可执行文件的绝对路径，再执行 `node tests/interaction.cjs`。测试拦截页面请求，直接从本地资源目录读取文件。此项不参与 APK 打包。
