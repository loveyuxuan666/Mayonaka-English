# 真夜英语 · Mayonaka English

**[直接打开网页版](https://loveyuxuan666.github.io/Mayonaka-English/)**　·　[下载安卓 APK 和米塔主题包](https://github.com/loveyuxuan666/Mayonaka-English/releases/tag/v1.7.1)　·　[iOS 工程与编译方法](ios/README.md)

一款为大学英语四、六级备考做的跨平台练习工具。每天用一首歌的时间，先看预习卡，再练十道题。合上应用后，下一次还可以从未完成的题目继续。

<p align="center">
  <img src="docs/home.png" width="29%" alt="首页和今日练习">
  <img src="docs/practice.png" width="29%" alt="闯关练习">
  <img src="docs/dot.png" width="29%" alt="可选学习监督">
</p>

## 用 iPhone 开始练习

<img src="docs/Mayonaka-QR.png" align="right" width="132" alt="扫描打开真夜英语网页版">

1. 用相机扫码，或在 Safari 打开上方「直接打开网页版」。
2. 点「分享 → 添加到主屏幕」，如有「作为网页 App 打开」请保持开启。
3. 从桌面图标打开，保持联网，直到「我的」显示「离线练习已就绪」。之后可离线练习，访问在线真题仍需网络。

请先安装再开始练习。浏览器标签页、主屏幕应用和原生 App 可能各自保存记录，切换平台不会自动迁移。清理浏览器数据可能移除存档。

| 功能 | 网页 / PWA | iOS 独立工程 | Android |
| --- | --- | --- | --- |
| 词汇、听力、阅读、写译、闯关 | 支持 | 支持 | 支持 |
| 单词发音 | 设备英语语音 | 内置 | 内置 |
| 课表 | 导出 .ics 后导入日历 | 本地通知 | 本地通知 |
| 学习日报 | 分享、复制或手动邮件 | 分享、复制或手动邮件 | 另支持自动汇报 |
| 写作评分 | 复制请求，导入助手回复 | 另支持 DeepSeek 直连 | 另支持 DeepSeek 直连 |
| 在线真题 | 浏览器打开，写作题干可粘贴 | 同网页版 | 应用内做题和记录成绩 |

米塔主题包下载后请保留 ZIP 格式，进入「主题 → 界面主题包 → 导入 ZIP」选择文件并应用。iOS 工程以 iOS 16 为最低目标，尚无已签名的 iPhone 安装包。

## 从哪里开始

- **今天练什么**　首页选择四级或六级，从「练前学习」进入。两级各有 43 关，练习进度独立。每关 10 题，答对 7 题过关。
- **只练一个题型**　从专项训练进入单词、听力、阅读或写译。听力支持逐句复听，写作支持本机草稿、AI 批改与自评，翻译支持对照自评。技巧课提供分步示例。
- **复盘**　错题本和生词本保存在本机。可选的「我的 Dot」会生成当日累计日报。默认不自动发送。详见[学习监督和隐私](docs/PRIVACY.md)。
- **换主题**　用浏览器打开 [theme-maker.html](theme-maker.html)，选颜色和配图，导出 ZIP 后在应用的「主题 → 界面主题包」中导入。也可以在电台选择自己的本地音乐。

日常练习可离线完成。历年真题入口使用第三方在线页面，需要网络。应用内的 60% 反馈线用于专项练习，不折算为四六级考试成绩。

## 本机预览网页版

安装 Python 3，在仓库根目录运行以下命令。

```sh
python3 scripts/portable.py web
python3 -m http.server 8080 --bind 127.0.0.1 --directory build/pages
```

打开 `http://127.0.0.1:8080/`。构建会从本项目签名校验过的 v1.7.1 APK 提取听力和例句。已有公开版 APK 时可加 `--apk 路径`。部署时只发布 `build/pages` 的内容，使用 HTTPS。GitHub Pages 读取 `gh-pages` 分支，部署前请重新生成并检查文件。源文件在 `main` 分支。

离线测试使用 Playwright。安装后运行 `python3 -m playwright install webkit` 和 `python3 tests/portable.py webkit`，也可以用 `python3 tests/portable.py edge` 测试已安装的 Edge。测试会关闭临时服务器，检查断网重开、续答、草稿、音频和布局。

## 构建 Android 安装包

适用于 Windows，目标设备为 Android 8.0 及以上。采用 Java 和本地 WebView，构建使用 PowerShell 脚本。

1. 准备 PowerShell 7.4 或更高版本、JDK 21、Python 3.12 和 Android SDK。确保 `pwsh`、`java`、`javac`、`jar`、`keytool`、`python` 在 PATH 中。
2. 在 SDK 管理器安装 Android 35 平台和 Build-Tools 35.0.0，将 `ANDROID_HOME` 指向 SDK 根目录。也可以给脚本指定 `-SdkRoot` 和 `-BuildToolsVersion`。
3. 在 Windows 安装英语（美国）语音包。进入项目根目录，在 PowerShell 中执行以下命令。

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
.\build.ps1
```

首次生成 5,941 段发音和听力素材需要时间。中断后再次运行会跳过已有文件。如果已有完整的同版本练习音频，可改用 `.\build.ps1 -AudioSource 'E:\my-clips'`。该目录应直接包含 [朗读清单](scripts/speech.json) 中各个键对应的同名 MP3。

安装包生成在 `outputs/Mayonaka-English.apk`。首次构建会在 `keys/` 创建本机签名材料，请妥善备份，切勿提交。后续覆盖安装需要相同签名。此源码版使用单独的应用标识 `me.mayonaka.cet.community.local`，不会覆盖已安装的大众版或个人版。

## 测试

安装 Microsoft Edge，在构建完成后从项目根目录运行以下命令。

```powershell
python -m pip install -r requirements-test.txt
python test_community.py
python tests/theme_and_ui.py
python tests/writing.py
```

测试从 APK 中提取前端，检查资源清单、四种屏幕宽度、汇报方式、主题制作、解包和答题反馈。AI 写作评分、发信和设备存储均使用模拟接口测试，不会发送邮件或产生 API 费用。实际设备的通知、文件选择和邮件送达还需要真机验证。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `app/` | 题库、界面、学习记录、主题与日报 |
| `web/` | PWA 安装、离线缓存、设备媒体与导入工具 |
| `ios/` | Xcode 工程、Swift 容器、本地通知和评分 |
| `android/` | WebView 容器、音频、文件选择、提醒和可选的邮件发送 |
| `scripts/` | 语音生成脚本和朗读清单 |
| `server/` | 可选的[单用户中转服务](server/README.md)，普通练习无需部署 |
| `theme-maker.html` | 离线主题包制作器 |

## 来源与致谢

由项目作者设计学习流程与体验，Codex 协助编程、素材制作与测试。感谢 ECDICT 项目、四六级学习资料的整理者和使用反馈者。曲名用于标识主题。本项目与考试机构、艺人、老师及列出的助手平台没有隶属关系。素材来源、第三方许可和本地构建差异见[素材说明](docs/ASSETS.md)。

## 写作评分

从「专项训练 → 写译」打开作文，或在真题写作页点「去写作」。首次进入真题需联网读取题目。草稿、最近一次批改和对应原稿保存在本机。写作分数采用 15 分制练习参考分，不能直接换算成正式考试成绩。每题首次完成计入练习篇数，修改后可复评。

- 在「设置密钥」里填写自己的 DeepSeek API Key。Android 通过 Keystore 保护密钥，iOS 通过钥匙串保存密钥，可在「管理密钥」里移除。点击「发送给 DeepSeek 评分」后，应用会通过 HTTPS 向 DeepSeek 提交评分要求、请求编号、级别、题目、词数和作文，费用由自己的 API 账户承担。请勿在作文里写入隐私信息。
- 也可展开「使用自己的 AI 助手」，复制请求发给助手，粘贴完整 JSON 导入。复制的内容含作文，会进入系统剪贴板。
- 自评无需密钥。学习日报只统计写译篇数，不包含作文、密钥或评语。评分请求失败时不会自动重试。

参考 [考试大纲](https://cet.neea.edu.cn/html1/folder/16113/1588-1.htm) 和 [DeepSeek 接口说明与价格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)。
