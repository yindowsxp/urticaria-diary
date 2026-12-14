# 独立审查报告：荨情记 v1.13.0 正确性与隐私修复

- 审查对象：`correctness-privacy-remediation-20261214` 规格（R1–R17、W1–W5）
- 审查方式：独立只读代理逐条核对代码 + 维护者抽查高风险路径（相机/相册 URI、清空联动、补报去重、关锁验证、PDF 路径、APK 清单）
- 审查结论：**PASS**（无 BLOCKER / MAJOR；存在 3 项 MINOR 说明，均不影响验收项）

## 一、逐条验收结论

| 验收项 | 结论 | 代码证据 |
|---|---|---|
| R1 UAS7 缺日不按 0、不足 7 天不分级 | PASS | `assets/app.js` L339–375 仅累加有记录日；L1607–1609 显示"不完整 x/7（缺日不计为 0）"；Web 测试"UAS7 缺日不算 0 且标记不完整" |
| R2 满 7 天显示 `/42` 并按 0/≤15/16–27/≥28 分级 | PASS | `uas7Grade` 切点；Web 测试"UAS7 记满 7 天后按标准切点分级" |
| R3 UCT 第 4 题为标准"加用药物"表述，12 分切点 | PASS | `assets/app.js` L1268–1310；Web 测试"UCT 第 4 题恢复标准表述且 12 分为控制良好切点" |
| R4 就诊摘要 UCT/DLQI/AECT 按区间过滤 | PASS | `latestUctIn(dates)` L1289–1291，visit 渲染与 `visitLines` 均传入区间 dates；Web 测试"就诊摘要 UCT 按区间过滤" |
| R5 周/月报告"与上期同期"、基数取上期同开头天数 | PASS | `prevPeriodDates(range).slice(0, pDates.length)`；Web 测试"周/月报告未结束时与上期同期比较" |
| R6 报告写明"当日多次记录取最高分" | PASS | `visitLines` 计分说明行；Web 测试"医生报告写明当日多次记录取最高分" |
| R7 相机输出私有目录；相册 URI 不删 | PASS | `MainActivity` L648–667 输出 `getCacheDir()/camera_tmp` + `CameraFileProvider`；L712 相机 `savePhoto(..., true)`、L724 相册 `savePhoto(..., false)`；L778 仅 `fromCamera` 时删；`PrivacyActions.shouldDeleteSourceUri`；PrivacyActionsTest 覆盖 |
| R8 清空后照片目录为空、应用锁关闭 | PASS | `MainActivity.clearAllData` L251–260 调 `PhotoStore.deleteAll` 并写锁关闭；`assets/app.js` L3795 调 `A('clearAllData')`；PrivacyActionsTest 覆盖删除与决策 |
| R9 `FLAG_SECURE`；系统备份关闭且不含病历/口令 | PASS | `MainActivity.setupWindow` L161–164；`AndroidManifest.xml` `allowBackup=false` + `fullBackupContent` + `dataExtractionRules`；`res/xml/*` 排除全部 domain；APK `xmltree` 已核验 |
| R10 正确口令可恢复、错误失败、包内无明文口令 | PASS | `BackupCrypto.decrypt`；BackupCryptoTest 12 项（含明文口令/明文数据扫描、错误口令、头截断、随机 salt） |
| R11 开机对过期注射日补"注射日已过" | PASS | `ReminderScheduler.catchUpMissed` L138–224 + `BootReceiver` 传 `catchUp=true`；ReminderPolicyTest 6 项 |
| R12 每日药当天补报一次、不重复 | PASS | `catchUpMissed` 以 `med_catchup_day` + `rid|hhmm` 去重；Bridge `setReminders` 走默认 `catchUp=false`，仅开机/更新补报；ReminderPolicyTest 覆盖 |
| R13 记录补提醒可跨到次日 | PASS | `ReminderPolicy.followupTime`（23:30→00:30）；跨日补记文案改为"补记昨天"；测试覆盖 |
| R14 关闭应用锁需再次验证，失败不关闭 | PASS | `MainActivity.disableAppLock` L213–224 调 `startAuthentication("disable")`；成功分支才写 false，错误分支回传失败且不写 |
| R15 PDF 为真文本、非整页位图 | PASS（结构检查） | `ExportUtil.saveTextPdf` 仅 `drawText`/`drawRect`/`drawLine`，无 `Bitmap`/PNG 输入；`Bridge.exportTextPdf`；`ReportText` 折行分页测试 |
| R16 胸闷/气短/喉头水肿统一急诊提示 | PASS | `emergencyNotice()` 用于症状警示、AES 卡片、就诊摘要与 PDF；Web 测试"急诊提示在界面与报告中一致" |
| R17 测试命令退出码 0，失败非 0 | PASS | `tests/run.ps1` 聚合；实测 `ALL_TESTS_OK`、EXIT=0；`run-java.ps1 -SelfTestFail` 实测 EXIT=1 |

## 二、评分项

| 评分项 | 得分 | 说明 |
|---|---|---|
| W1 计分口径正确性 | 2 | UAS7/UCT/区间/同期对比均正确且有 Web 测试 |
| W2 隐私与防丢数据可靠性 | 2 | 私有目录、仅删自有 URI、清空删照片并关锁、系统备份关闭，均有测试/清单证据 |
| W3 提醒补报完整性 | 2 | 过期注射日、每日药当天补报、跨日补提醒、关锁验证齐全且去重 |
| W4 医生报告可用性 | 2 | 真文本 PDF、信息完整、急诊提示统一 |
| W5 回归测试可执行性 | 2 | 一条命令运行全部测试，失败退出非 0，覆盖指定场景 |

## 三、MINOR 说明（不阻塞验收）

1. ~~`assets/i18n.js` 的 `LINE_RULES` 中存在一条重复的"不完整 x/y（缺日不计为 0）"正则~~ → **已清理**：现 `RULES` 与 `LINE_RULES` 各保留 1 条，`node --check` 通过，Web 测试 11/11 通过。
2. R15 的结构检查已确认 PDF 路径无 `Bitmap`/PNG，但本环境无 adb 设备与 PDF 文本提取工具，未对生成的二进制 PDF 做文本提取；建议真机导出后用阅读器复制文本复核。
3. 无 adb 设备，安装验证采用 `apksigner verify` + `aapt2 dump badging` + `zipalign -c -p 4` + 包内容检查，覆盖可安装性关键项。

## 四、审查结论

所有规则项 R1–R17 通过，评分项 W1–W5 均达到 2 分阈值；未发现数据丢失、隐私泄露、重复打扰、计分回退或"关锁免验证"等阻断问题。**审查通过**。
