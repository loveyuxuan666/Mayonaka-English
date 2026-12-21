# 真夜英语 · iPhone

想直接使用，请在 iPhone 上用 Safari 打开 [真夜英语](https://loveyuxuan666.github.io/Mayonaka-English/)，点「分享 → 添加到主屏幕」，从桌面联网打开一次。到「我的」查看离线状态。建议安装后再开始练习，浏览器、主屏幕和独立 App 可能各有存档。

## 编译独立 App

使用 macOS、Xcode 16 或更新版本和 Python 3。在仓库根目录执行以下命令。

```sh
python3 scripts/portable.py ios
open ios/Mayonaka.xcodeproj
```

脚本从本项目 v1.7.1 的公开 APK 中读取 5,941 个发音文件，校验 SHA-256，只提取清单内的 MP3。可用 `--apk 路径` 传入已有的同版本 APK。界面和题库取自当前源码。修改界面后重新运行脚本。

选择 Mayonaka 和 iPhone 模拟器，按 ⌘R 运行。GitHub Actions 也会在改动 iOS 或共用资源时执行以下无签名编译。

```sh
xcodebuild -project ios/Mayonaka.xcodeproj -scheme Mayonaka -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath build/ios CODE_SIGNING_ALLOWED=NO build
```

目标系统为 iOS 16 及以上。若要在自己的 iPhone 上运行，请在 Xcode 的 Signing & Capabilities 里选择个人 Team，使用可注册的唯一 Bundle Identifier。模拟器构建不能直接装到手机。当前没有签名 IPA、TestFlight 或 App Store 版本。

## 功能和隐私

- Swift + WKWebView 从应用包加载课程，无需本机服务器。iPhone 可按周发送本地通知，通知权限只在保存已勾选的提醒时申请。
- 使用系统分享、手动邮件或复制日报。进度、草稿、音乐和主题保存在设备上。不同平台不自动同步。
- 可选 DeepSeek 直连，密钥保存在设备钥匙串，可在写作页移除。主动评分时会把本题和作文等信息发给 DeepSeek。准确范围见[隐私说明](../docs/PRIVACY.md)。
- 历年真题在外部浏览器打开。真题写作可将题干粘贴回应用，其他在线试题的成绩不会自动导入。
- 在实体 iPhone 上发布前还需验证文件选择、键盘、耳机、挂起恢复、通知和真实评分请求。
