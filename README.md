# 荨情记 XunQingJi

**记不清上次发作是什么时候？就诊时翻照片、想用药，却说不清这几周的变化？**

荨情记把每天几次点选变成 UAS7 趋势、UCT / DLQI / AECT 评估和带曲线图的 PDF 就诊报告。记录、用药与提醒放在一起，复诊时不用再临时回忆；数据保存在本机，无广告，仅在「检查更新」时联网获取最新版本信息，不发送任何记录。

## 下载与安装

<a href="https://github.com/yindowsxp/urticaria-diary/releases/latest"><img src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%E6%9C%80%E6%96%B0_APK-Android_7.0%2B-2FA79E?style=for-the-badge&logo=android" alt="下载最新 APK"></a>

也可以扫码打开安装页，或在 [Releases](https://github.com/yindowsxp/urticaria-diary/releases/latest) 下载最新 APK：

<img src="docs/qr.png" width="140" alt="扫码打开安装页">

1. 用手机浏览器下载 APK，点击文件并按系统提示允许本次安装；旧版本可在签名一致时直接覆盖升级，建议先备份。
2. 首次打开后允许通知。需要提醒时，在「提醒 → 提醒可靠性」检查通知、精确闹钟和电池状态，并按手机品牌进入自启动设置。
3. 支持 **Android 7.0（API 24）及以上**。国产 ROM 的自启动与省电策略可能导致提醒延迟，不能只靠授予通知权限。

## 功能

- **快速记录**：风团与瘙痒评分（UAS 0–6）、胃痛烧心、部位、诱因、伴随症状、用药和备注；无症状可一键打卡，首页显示本周 UAS7 已记录天数。
- **照片与关联因素**：拍照或从相册添加皮疹照片；天气、睡眠时长与质量、经期状态均为选填，可观察个人记录中的诱因与发作共现。
- **用药与生物制剂**：服药流水、常用方案一键记录、多时段服药提醒、生物制剂注射周期与提前提醒。
- **不打扰的记录提醒**：默认 21:00，可修改或关闭；当天已记录则不再提醒，未记录可稍晚补提醒一次；同时间的服药与记录合并为一条通知。
- **提醒可靠性**：使用精确闹钟并在开机或应用更新后重新注册；提供品牌自启动、电池与精确闹钟设置入口，以及测试通知。
- **统计与关联观察**：UAS7、14 天趋势、周/月报告、诱因与部位排行、用药频次，以及天气、睡眠、经期和诱因的同记录日对比；共现不代表因果。
- **专业评估**：UCT（4 题）、DLQI（10 题）和 AECT（4 题），保存历史分数并纳入就诊摘要。
- **血管性水肿独立记录**：部位、严重度、持续时间、处理与备注；舌或喉头肿胀等情况显示立即急诊 / 拨打 120 警示。
- **就诊与导出**：按就诊以来、近 4 周或近 3 个月生成摘要，导出含趋势图的 PDF、长图、TXT 和 CSV。
- **完整备份与迁移**：把记录和照片打包到用户指定目录，可每日自动备份、保留最近 7 份，并可设置密码加密；另有不含照片的 JSON 文本备份。
- **隐私与双语**：可选设备生物识别 / 锁屏凭据应用锁；支持中文与 English。

## 界面预览

| 快速记录 | 发作与血管性水肿 |
|:---:|:---:|
| <img src="docs/screenshots/home.png" width="260" alt="首页快速记录"> | <img src="docs/screenshots/records.png" width="260" alt="发作与血管性水肿记录"> |
| **首页 · 每日评分与本周进度**：快速评分、无症状打卡和今日用药集中在一屏。 | **记录 · 发作与水肿分开管理**：保留诱因、症状和照片，血管性水肿单独记录。 |

| 用药与注射 | 提醒可靠性 |
|:---:|:---:|
| <img src="docs/screenshots/meds.png" width="260" alt="用药与生物制剂"> | <img src="docs/screenshots/reminders.png" width="260" alt="提醒与系统可靠性检查"> |
| **用药 · 服药流水与注射周期**：常用方案可一键套用，生物制剂自动推算下次日期。 | **提醒 · 设置引导与自检**：合并记录 / 服药通知，并提供自启动、电池、精确闹钟入口。 |

| UAS7 趋势与关联 | UCT / DLQI / AECT |
|:---:|:---:|
| <img src="docs/screenshots/stats.png" width="260" alt="UAS7 周评分与周期报告"> | <img src="docs/screenshots/assessments.png" width="260" alt="UCT DLQI AECT 量表"> |
| **统计 · UAS7 周评分与周期报告**：查看评分、发作变化和就诊所需的趋势数据。 | **量表 · 三类标准自评**：保存 UCT、DLQI、AECT 分数，复诊时无需临时回忆。 |

| PDF 就诊报告 | 应用锁与隐私 |
|:---:|:---:|
| <img src="docs/screenshots/visit.png" width="260" alt="含趋势图的 PDF 就诊摘要"> | <img src="docs/screenshots/settings.png" width="260" alt="应用锁与隐私设置"> |
| **就诊摘要 · 一键导出 PDF**：汇总趋势、用药、量表、水肿和照片，便于医生查看。 | **设置 · 应用锁与导出**：可用设备身份验证保护记录，也可导出 CSV 或 JSON。 |

| 自动完整备份 | English |
|:---:|:---:|
| <img src="docs/screenshots/backup.png" width="260" alt="含照片的自动加密备份"> | <img src="docs/screenshots/home-en.png" width="260" alt="English home screen"> |
| **备份 · 含照片、可加密**：保存到指定目录，支持每日自动备份与换机恢复。 | **English interface**：在「设置 → 语言 / Language」切换中英文。 |

图片均为演示数据，非真实患者记录；备份、应用锁和提醒等系统能力图片仅展示界面。

## FAQ

### 数据存在哪里？会上传吗？

记录保存在应用私有存储中，照片保存在应用私有照片目录。应用不含广告或统计 SDK，也不主动上传记录；网络权限仅用于「检查更新」拉取最新版本信息。手机系统自身的整机 / 云备份行为由系统设置决定。

### 换手机怎么迁移？

旧手机进入「设置 → 完整备份与迁移」，选择目录并点「立即备份」，把生成的 `.xqjbackup` 文件复制到新手机；新手机安装应用后，从同一面板选择该文件恢复。加密备份需要原密码。恢复会替换当前记录、合并备份照片，不会删除备份未包含的现有照片。恢复后请重新检查备份目录、自动备份和加密状态。

### 卸载会丢数据吗？

**会。** 卸载通常会删除应用私有记录与照片。卸载、清除应用数据或换机前，请先做完整备份并确认文件已保存在其他目录或设备。普通「导出数据备份」只是不含照片的 JSON 文本，不等于完整备份。

### 收不到提醒怎么办？

在「提醒 → 提醒可靠性」逐项检查：允许通知、允许自启动 / 后台运行、关闭省电限制，并允许精确闹钟。可发送测试通知，正常情况下约 10 秒后到达；未允许精确闹钟或系统限制后台运行时可能延迟。重启或覆盖更新后，应用会重新注册提醒。

### 自动备份和加密怎么工作？

选择目录并开启「每日自动备份」后，应用按设定时间打包记录与照片，默认保留最近 7 份。加密备份使用密码保护，遗忘密码可能无法恢复，请妥善保存；未加密备份应按敏感健康文件保管。手机丢失时，只有已复制到其他设备或位置的备份才能用于恢复。

### 关联统计能证明诱因吗？

不能。它只比较个人已记录日期中的共现与评分，未填写不代表因素不存在，无记录日期也不会被当成无症状，不能据此自行停药或确诊。

## 构建

无需 Gradle，使用 JDK 17 与 Android SDK Build-Tools 34。签名密码通过用户环境变量 `URTICARIA_KS_PASS` 提供，构建步骤见 [build.ps1](build.ps1)。

## 结构

```text
assets/        界面（HTML/CSS/JS），运行于系统 WebView
java/          原生层：存储桥、提醒、备份、应用锁、照片与导出
res/           图标与样式资源
docs/          安装页与演示截图
AndroidManifest.xml
build.ps1      手工打包脚本
```

## 隐私

应用数据默认保存在本机。请定期使用「完整备份与迁移」保存记录和照片，并将重要备份复制到其他安全位置；仅导出 JSON 不会包含照片。

## 免责声明

本 App 仅用于个人症状记录与就医参考，不构成医疗建议，不能替代医生的诊断和治疗。出现胸闷、呼吸困难、舌或喉头肿胀等情况，请立即急诊或拨打 120。

This app is for personal symptom tracking and reference only. It does not provide medical advice and is not a substitute for professional diagnosis or treatment. Seek emergency care for chest tightness, breathing difficulty, or tongue / throat swelling.

## 许可证

[MIT License](LICENSE)

## English

**Can’t remember when the last flare started, or how symptoms changed before a visit?** XunQingJi turns quick daily entries into UAS7 trends, UCT / DLQI / AECT scores and a PDF visit summary with charts. It is a local-first Android app with no ads and no app network permission.

**[Download the latest APK](https://github.com/yindowsxp/urticaria-diary/releases/latest)** — Android 7.0 / API 24 or newer. Allow notifications, autostart / background running and exact alarms for reliable reminders.

- Quick UAS scoring, symptom-free check-in, attack details, photos, optional weather / sleep / menstrual fields and personal association views.
- Medication plans, dose logs, biologic cycles, merged daily log / medication reminders, boot rescheduling and reminder self-test.
- UAS7 trends, weekly / monthly reports, UCT, DLQI, AECT and separate angioedema records with emergency warnings.
- PDF / image / TXT / CSV exports for clinical visits; full backups include photos, support a user-selected directory, daily scheduling, retention of seven copies and optional password encryption.
- Optional device biometric / screen-lock app protection and a Chinese / English interface.

**Data & transfer:** records and photos stay in app-private storage. Uninstalling or clearing app data normally deletes them. Use **Settings → Full backup & transfer** before switching phones or uninstalling. Plain JSON backup excludes photos; a full `.xqjbackup` restores records and merges photos. Keep encrypted-backup passwords safe and verify backup settings after a transfer.
