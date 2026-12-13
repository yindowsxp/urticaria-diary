# 荨情记

慢性荨麻疹（CSU，慢性自发性荨麻疹）日常记录 App（Android），纯本地存储、不联网、无广告。

- 记录发作：风团/瘙痒评分（UAS）、胃痛烧心、部位、诱因、伴随症状、用药、备注
- 照片：拍照或相册，原图存手机，自动压缩缩略图
- 用药与生物制剂：服药流水、常用方案一键记录、注射后 28 天倒计时
- 提醒：每日服药多时段提醒、生物制剂注射前一天与当天两次提醒
- 饮食：每日记录易致敏食物类别，对照发作规律
- 统计：UAS7、周/月报告、诱因与部位排行、14 天趋势
- 控制评估：UCT 四题自评（近 4 周），每月提示，保留近 6 次趋势
- 就诊摘要：按“上次就诊以来 / 近 4 周 / 近 3 个月”整理趋势、用药、注射与照片，可导出图片给医生
- 导出：CSV 表格、TXT 周期报告、JSON 备份与恢复

## 预览

| 首页 | 记录 | 统计 | English |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/home.png" width="200"> | <img src="docs/screenshots/records.png" width="200"> | <img src="docs/screenshots/stats.png" width="200"> | <img src="docs/screenshots/home-en.png" width="200"> |

图片为演示数据，非真实患者记录。

## 安装

扫码打开安装页：<https://yindowsxp.github.io/urticaria-diary/> ，或在 Releases 下载最新 `荨情记-vX.Y.apk`，传到手机点击安装。首次使用请允许通知权限，并在系统设置中允许自启动、关闭省电限制，提醒才能准时送达。

<img src="docs/qr.png" width="140" alt="扫码打开安装页">

支持 Android 7.0（API 24）及以上。

## 构建

无需 Gradle，使用 JDK 17 与 Android SDK Build-Tools 34，构建方式见 `build.ps1` 脚本。

## 结构

```
assets/        界面（HTML/CSS/JS），运行于系统 WebView
java/          原生层：存储桥、提醒、照片压缩、导出
res/           图标与样式资源
AndroidManifest.xml
build.ps1      手工打包脚本
```

## 隐私

所有记录、照片仅保存在手机应用私有目录，不上传任何服务器；卸载应用会清除数据，建议定期在「设置 → 导出数据备份」留存 JSON。

## 免责声明

本 App 仅用于个人症状记录与就医参考，不构成医疗建议，不能替代医生的诊断和治疗。出现胸闷、呼吸困难、喉头水肿等严重过敏表现，请立即就医。

This app is for personal symptom tracking and reference only. It does not provide medical advice and is not a substitute for professional diagnosis or treatment. Seek emergency care for chest tightness, breathing difficulty or throat swelling.

## 许可证

[MIT License](LICENSE)

## English

**XunQingJi** — a local-first Android app for tracking chronic urticaria (hives), including CSU (chronic spontaneous urticaria). No network, no ads, all data stays on your phone.

- Attack log: wheal and itch scores (UAS 0–6), stomach pain / heartburn, body areas, triggers, other symptoms, medication and notes
- Photos: take a photo or pick from gallery, stored locally with compressed thumbnails
- Medication & biologics: dose log, one-tap medication plans, automatic 28-day injection countdown
- Reminders: multiple daily medication times; biologic reminders the day before and on injection day
- Food diary: one-tap logging of common trigger foods to compare with flare-ups
- Stats: UAS7 weekly score, weekly/monthly reports, trigger and area rankings, 14-day trend
- Control check: 4-item UCT self-assessment for the last 4 weeks, monthly prompt, last 6 results
- Visit summary: since last visit / last 4 weeks / last 3 months, exportable as an image for your doctor
- Export: CSV spreadsheet, TXT period report for your doctor, JSON backup and restore
- Bilingual UI: switch between 中文 and English in Settings → 语言 / Language

Install the latest `荨情记-vX.Y.apk` from Releases (Android 7.0 / API 24 or newer). Allow notifications and autostart so reminders arrive on time.

