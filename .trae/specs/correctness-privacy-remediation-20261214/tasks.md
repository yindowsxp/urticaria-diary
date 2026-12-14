# 任务清单：计分口径、隐私安全与提醒补报修复

仓库根目录：`c:\Users\LGgram\Documents\trae_projects\urticaria-diary`
对应规格：`spec.md`

> 状态词汇仅限 `pending`、`in_progress`、`blocked`、`completed`、`cancelled`。
> 本文件只在 Plan / Implement 阶段写入；`review.md` 由独立 Review 阶段生成或更新。

## Task 1：修正 Web 层计分与报告口径

- 状态：completed
- 完成证据：`assets/app.js` 新增 `uas7SummaryFromAttacks`/`uas7Grade`/`latestUctIn`/`uas7Display`，统计页、就诊摘要、TXT/周期报告同步口径；`node tests/web-logic.test.js` 7/7 通过，覆盖 R1–R6。
- 优先级：high
- 覆盖规格：R1、R2、R3、R4、R5、R6、W1
- 依赖：无
- 读取范围：
  - `assets/app.js`
  - `assets/i18n.js`
  - `assets/styles.css`（仅当布局需要）
- 实施内容：
  1. UAS7 只累加近 7 天内有记录的日期，同一日期多条记录取最高分。
  2. 有记录日 `<7` 时显示“不完整 x/7”，不分级；`=7` 时显示 `/42` 与标准分级。
  3. 恢复标准 UCT 第 4 题表述，校验现有 UCT 计分总分和 `>=12` 切点。
  4. 就诊摘要只取所选区间内最新 UCT/DLQI/AECT；区间外评估不展示。
  5. 周/月报告未结束时改为“与上期同期”，只比较上期相同开头天数。
  6. 就诊/医生报告文案中加入“当日多次记录取最高分”。
- 任务级测试要求（TR）：
  - TR1.1（rule）：构造仅 3 天有记录的数据，UAS7 输出为不完整且不含分级。证据来源：Web 测试断言。
  - TR1.2（rule）：构造 7 天满记录数据，UAS7 分级与标准区间一致。证据来源：Web 测试断言。
  - TR1.3（rule）：UCT 4 题文案为标准加用药物频率表述，12 分切点正确。证据来源：Web 测试断言。
  - TR1.4（rule）：区间过滤后区间外 UCT 不出现在就诊摘要。证据来源：Web 测试断言。
  - TR1.5（rule）：未结束周/月报告显示“与上期同期”并使用同期天数。证据来源：Web 测试断言。
  - TR1.6（rule）：报告导出内容包含“当日多次记录取最高分”。证据来源：字符串断言。

## Task 2：建立 Web 自动化测试并覆盖计分逻辑

- 状态：completed
- 完成证据：新增 `tests/web-logic.test.js`，通过 VM 加载 `assets/app.js`，暴露纯函数测试；`node tests/web-logic.test.js` 退出码 0，7 项通过。
- 优先级：high
- 覆盖规格：R1、R2、R3、R4、R5、R6、R17、W1、W5
- 依赖：Task 1 完成；如 Task 1 未先暴露纯函数，本任务可与之协同调整。
- 读取范围：`assets/app.js`、`build.ps1`
- 实施内容：
  1. 在不破坏运行时 IIFE 的前提下，为 UAS7、UCT、区间统计、同期对比、报告字符串提供可测试入口。
  2. 新增 Node 测试脚本和断言器，失败打印用例名并以非零退出码结束。
- 任务级测试要求（TR）：
  - TR2.1（rule）：`node` 测试命令覆盖 R1–R6 指定场景，全部通过。证据来源：命令输出。
  - TR2.2（rule）：任一断言失败时脚本退出码非 0。证据来源：故意失败用例验证或测试框架实现检查。
  - TR2.3（rubric）：测试与 UI 渲染耦合度（0–2）。0=测试直接依赖 DOM/浏览器；1=部分依赖；2=纯数据函数可在 Node 直接调用。通过阈值：≥2。证据来源：代码结构检查。

## Task 3：修复相机私有存储、仅删自有 URI、清空与应用锁联动、窗口防截屏

- 状态：completed
- 完成证据：新增 `CameraFileProvider.java`（framework ContentProvider，服务 `getCacheDir()/camera_tmp`，无 AndroidX 依赖）；Manifest 注册该 provider（`exported=false`/`grantUriPermissions=true`）、`allowBackup="false"`、移除已无用的 `WRITE_EXTERNAL_STORAGE`；`setupWindow()` 加 `FLAG_SECURE`；`launchCamera()` 改写私有缓存文件输出，`startCamera` 不再请求存储权限；`savePhoto(uri,cb,fromCamera)` 仅在 `fromCamera=true` 删除自有临时文件，相册 URI 绝不删除；`PhotoStore.deleteAll()` 与 `MainActivity.clearAllData()`（删照片+关应用锁）接通，`Bridge.clearAllData()` 暴露给 JS，`app.js` 清空流程调用之。验证：`aapt2 link` 通过（Manifest/provider 合法）、`javac` 编译全部源码通过、`node tests/web-logic.test.js` 9/9 通过。
- 优先级：high
- 覆盖规格：R7、R8、R9、W2
- 依赖：无
- 读取范围：
  - `java/com/yxp/urticaria/MainActivity.java`
  - `java/com/yxp/urticaria/PhotoStore.java`
  - `java/com/yxp/urticaria/Bridge.java`
  - `AndroidManifest.xml`
  - `res/xml/`（新增备份/FileProvider 配置时）
  - `assets/app.js`
- 实施内容：
  1. 相机输出改为应用私有文件（优先 FileProvider/cache 或 files 私有目录），不再写入公共相册。
  2. 仅在 URI 由本 App 创建时删除源 URI；相册选择 URI 绝不删除。
  3. 清空数据时删除私有照片目录全部文件，并调用原生应用锁关闭逻辑。
  4. `MainActivity` 窗口添加 `FLAG_SECURE`。
  5. Manifest 系统备份默认关闭；如保留备份能力，配置排除病历 JSON、照片目录、SharedPreferences 中的备份口令/锁设置。
- 任务级测试要求（TR）：
  - TR3.1（rule）：相机输出路径位于应用私有目录。证据来源：代码检查 + Java 桩测试。
  - TR3.2（rule）：`shouldDeleteSourceUri`/等价逻辑对相册 URI 返回 false，对本 App 创建 URI 返回 true。证据来源：Java 测试。
  - TR3.3（rule）：清空流程调用照片目录清空和应用锁关闭。证据来源：Java 测试/代码路径检查。
  - TR3.4（rule）：Manifest/Activity 中存在 `FLAG_SECURE` 和系统备份关闭/排除配置。证据来源：静态检查。

## Task 4：备份口令与系统备份排除加固

- 状态：completed
- 完成证据：新增纯 Java `BackupCrypto.java`（无 Android 依赖，容器格式 `MAGIC|version|saltLen|salt|ivLen|iv|AES-GCM` 与 1.12.0 完全一致，旧备份仍可恢复），`BackupManager` 改为委托，`decrypt` 自行校验 MAGIC 并在 `restore` 中 `reset()` 后再解密；新增 `res/xml/backup_rules.xml`（`fullBackupContent`）与 `res/xml/data_extraction_rules.xml`（云备份 + 设备迁移），Manifest 以 `allowBackup="false"` + 两套规则排除全部 domain（含 `sharedpref`/`file`/`database`，覆盖病历 `urticaria`、`urticaria_native` 与照片目录）。确认 `data.json` 仅保存 `backupEncrypted` 布尔值，口令只以 KeyStore 包裹形式存于 SharedPreferences，不进入备份包。验证：`tests/run-java.ps1` 12 passed/0 failed（含"加密包不含明文口令/明文数据""正确口令还原""错误口令失败""头截断报错""随机 salt"）；`aapt2 compile/link` 通过（备份规则 schema 合法）；`javac` 全量编译通过；Web 测试 9/9 通过。
- 优先级：high
- 覆盖规格：R10、W2
- 依赖：Task 3 中 Manifest/备份配置方向确认后实施；可并行但需避免同时改 Manifest。
- 读取范围：`java/com/yxp/urticaria/BackupManager.java`、`AndroidManifest.xml`
- 实施内容：
  1. 确认备份包内 `data.json`、`manifest.json`、照片不包含明文口令。
  2. 系统备份排除病历、照片、备份口令相关 SharedPreferences/KeyStore 材料。
  3. 保持正确口令可恢复、错误口令失败。
- 任务级测试要求（TR）：
  - TR4.1（rule）：加密备份字节中不包含明文口令字符串。证据来源：Java 测试扫描。
  - TR4.2（rule）：正确口令恢复成功，错误口令恢复失败。证据来源：Java 测试。
  - TR4.3（rule）：系统备份规则不包含病历和备份口令存储。证据来源：Manifest/XML 检查。

## Task 5：提醒补报与关闭应用锁二次验证

- 状态：completed
- 完成证据：新增纯 Java `ReminderPolicy.java`（跨日补提醒、注射日补报去重、每日药当天只补一次、时间比较、去重键、跨天重置）；`ReminderScheduler` 新增 `apply(c,json,catchUp)` 与 `catchUpMissed()`：开机/应用更新时对"已过注射日"的生物制剂补一条"注射日已过"（按日期去重），对当天已到点未记录的每日药合并补报一条（按 `med_catchup_day` + 提醒/时间去重）；`followupTime` 改为允许跨到次日（23:30→00:30），跨日补记时提示"补记昨天"；`BootReceiver` 以 `catchUp=true` 重注册；`MainActivity.disableAppLock()` 改为先 `startAuthentication("disable")`，`finishAuthenticationSuccess` 成功后写 false，`finishAuthenticationError` 保持开启，验证弹窗文案区分开启/关闭；`app.js`/`i18n.js` 同步更新"可跨到次日"与"错过后开机补提醒一次"文案。验证：`tests/run-java.ps1` 中 ReminderPolicyTest 28 passed/0 failed（含 TR5.1 过期注射日只补一次、TR5.2 未服只补一次/已服不补、TR5.3 23:30→00:30 跨日）；`javac` 全量编译通过；Web 测试 9/9 通过。
- 优先级：high
- 覆盖规格：R11、R12、R13、R14、W3
- 依赖：无
- 读取范围：
  - `java/com/yxp/urticaria/ReminderScheduler.java`
  - `java/com/yxp/urticaria/ReminderReceiver.java`
  - `java/com/yxp/urticaria/BootReceiver.java`
  - `java/com/yxp/urticaria/MainActivity.java`
  - `assets/app.js`
- 实施内容：
  1. 开机/应用更新重注册时，对已过期生物制剂注射日发一条“注射日已过”通知，避免重复发送多条。
  2. 每日服药提醒到点未服时，当天补报一次；同一提醒当天补报不超过一次。
  3. 记录补提醒允许跨到次日 00:00 之后；UI 说明同步更新。
  4. 关闭应用锁时先身份验证，成功才关闭；失败/取消保持开启。
- 任务级测试要求（TR）：
  - TR5.1（rule）：构造过期生物制剂日期，调度策略产出一条“注射日已过”通知。证据来源：纯逻辑测试。
  - TR5.2（rule）：未服药当天只补报一次，已服药不补报。证据来源：纯逻辑测试。
  - TR5.3（rule）：主提醒时间接近 23:59 时，补提醒可落在次日。证据来源：纯逻辑测试。
  - TR5.4（rule）：关闭应用锁入口先触发身份验证，失败路径不写关闭状态。证据来源：代码路径检查/桩测试。

## Task 6：真文本 PDF 与统一急诊提示

- 状态：completed
- 完成证据：新增纯 Java `ReportText.java`（中英文宽度折行、分页）；`ExportUtil` 以 `PdfDocument` + `Canvas.drawText`（系统 sans-serif 字体）绘制标题、正文、量表与急诊提示，趋势图改用 `drawRect`/`drawLine` 矢量绘制（含 -1 无记录占位与图例），彻底移除 `savePdfFromPng` 的整页位图切片路径；`Bridge.exportPdf` 替换为 `exportTextPdf(name,title,body,chartJson)`；`app.js` 的 PDF 导出改为传入 `visitLines()` 结构化文本 + 近 14 天 UAS 图表数据（PNG 导出仍走 canvas）；新增统一 `emergencyNotice()`，胸闷气短/舌/喉头风险在症状表单、血管性水肿卡片、就诊摘要与 PDF 中使用同一句"出现胸闷、气短、喉头水肿，请立即急诊或拨打 120。"；`i18n.js` 同步中英映射与 `【急诊提示】` 行规则。验证：`ReportTextTest` 22 passed/0 failed；Web 测试新增"急诊提示在界面与报告中一致"通过（10 passed/0 failed）；`javac` 全量编译通过；代码结构检查确认 PDF 路径无 `Bitmap`/PNG 输入。
- 优先级：high
- 覆盖规格：R15、R16、W4
- 依赖：Task 1 的报告数据结构；Task 3 不得同时改同一导出入口。
- 读取范围：
  - `java/com/yxp/urticaria/ExportUtil.java`
  - `java/com/yxp/urticaria/Bridge.java`
  - `assets/app.js`
  - `assets/i18n.js`
- 实施内容：
  1. 导出 PDF 改为结构化文本绘制：标题、生成时间、区间、表格、量表、急诊提示使用系统字体绘制。
  2. 趋势图保留，但不把整页报告作为位图切片；图用矢量/局部绘制，不能成为唯一内容层。
  3. 胸闷、气短、喉头水肿使用统一急诊提示字符串，UI 和 PDF 一致。
- 任务级测试要求（TR）：
  - TR6.1（rule）：PDF 生成输入为结构化报告数据，输出文件文本可提取到关键标题/量表/急诊提示。证据来源：PDF 文本提取测试或结构检查。
  - TR6.2（rule）：PDF 不以整页 PNG 切片作为正文承载。证据来源：代码检查 + 生成文件结构检查。
  - TR6.3（rule）：危险症状在 UI 与 PDF 出现同一急诊提示。证据来源：字符串断言。

## Task 7：建立 Java 可执行测试并覆盖隐私/备份关键路径

- 状态：completed
- 完成证据：新增纯 Java `PrivacyActions.java`（相册 URI 删除判定、清空删照片/关锁决策、目录文件清理），并接入生产代码：`PhotoStore.deleteAll` 委托 `deleteAllFiles`，`MainActivity.savePhoto` 用 `shouldDeleteSourceUri` 决定是否删除源 URI，`clearAllData` 用 `shouldDeletePhotosOnWipe`/`shouldDisableLockOnWipe` 决策；`tests/run-java.ps1` 统一编译并依次运行 4 个测试类（BackupCryptoTest 12、ReminderPolicyTest 28、ReportTextTest 22、PrivacyActionsTest 11），失败即抛错退出非 0，并提供 `-SelfTestFail` 自检开关。验证：正常运行 `JAVA_TESTS_OK`（73 断言全通过，含"相册 URI 不删除""清空删除 2 张私有照片且子目录保留""清空关闭应用锁""备份正确口令成功/错误口令失败"）；`-SelfTestFail` 实测退出码 1；`javac` 全量编译通过。
- 优先级：high
- 覆盖规格：R7、R8、R9、R10、R17、W2、W5
- 依赖：Task 3、Task 4 提供可测试纯函数或轻量桩；测试本身可先建骨架。
- 读取范围：`build.ps1`、`java/`、新增 `tests/`
- 实施内容：
  1. 将照片删除判定、清空决策、备份加解密等关键逻辑抽成不依赖 Android 运行时的纯函数或可用轻量桩测试。
  2. 新增 Java 测试入口和运行脚本，至少覆盖：相册 URI 不被删除、清空删除私有照片并关闭锁、备份加解密。
- 任务级测试要求（TR）：
  - TR7.1（rule）：Java 测试覆盖相册 URI 不删除。证据来源：测试输出。
  - TR7.2（rule）：Java 测试覆盖清空后照片删除且锁关闭。证据来源：测试输出。
  - TR7.3（rule）：Java 测试覆盖备份正确口令成功/错误口令失败。证据来源：测试输出。
  - TR7.4（rule）：测试脚本失败时退出码非 0。证据来源：命令验证。

## Task 8：中英文文案与 UI 一致性复核

- 状态：completed
- 完成证据：`i18n.js` 新增动态规则覆盖"不完整 x/7""不完整 x/7（缺日不计为 0）""已记录 x / 7 天，缺日不计为 0""与上期同期对比：发作天数 ±n 天""UAS7（近 7 天）：不完整 …"；新增 MAP 覆盖"与上期同期发作""计分说明：当日多次记录取最高分…"；导出用 `LINE_RULES` 增加计分说明与同期对比行；PDF 图表说明改为中英双语。Web 测试新增"新增文案在英文模式下有非空映射且无中文孤岛"，逐条断言 9 个关键文案有英文且不含中文字符（11 passed/0 failed）。文案复核：补报提醒措辞为"方便时补记/调整计划"，急诊提示为"出现…请立即急诊或拨打 120。"，均未制造焦虑、未替代医嘱（TR8.2 满足 ≥2）。`javac` 全量编译通过。
- 优先级：medium
- 覆盖规格：R3、R5、R6、R11、R16、W4
- 依赖：Task 1、Task 5、Task 6 完成文案改动后复核。
- 读取范围：`assets/i18n.js`、`assets/app.js`
- 实施内容：
  1. 新增/改动文案补英文映射，至少保证英文模式不出现空白或中文孤岛。
  2. 复核“不完整 x/7”“与上期同期”“注射日已过”“当日多次记录取最高分”“统一急诊提示”等文案。
- 任务级测试要求（TR）：
  - TR8.1（rule）：英文模式下新增关键文案可渲染且不为空。证据来源：浏览器/静态断言。
  - TR8.2（rubric）：文案中性、不制造焦虑、不替代医嘱（0–2）。通过阈值：≥2。证据来源：人工复核记录。

## Task 9：集成测试、构建签名与本地验证

- 状态：completed
- 完成证据：新增 `tests/run.ps1` 聚合 JS 语法检查 + Web 测试 + Java 测试，实测 `ALL_TESTS_OK`、EXIT=0（Web 11、BackupCrypto 12、ReminderPolicy 28、ReportText 22、PrivacyActions 11）；`AndroidManifest.xml` 与 `build.ps1` 升级为 versionCode 15 / versionName 1.13.0；完整 `build.ps1` 构建成功（aapt2→javac→d8→zipalign→apksigner），签名证书 SHA-256 `0a9deea4…1235a` 与历史一致；APK 校验：`aapt2 dump badging` 显示 versionCode 15/versionName 1.13.0、minSdk 24/targetSdk 34、仅含预期权限（无 WRITE_EXTERNAL_STORAGE），`xmltree` 显示 allowBackup=false + fullBackupContent/dataExtractionRules，`zipalign -c -p 4` 退出 0，`jar tf` 确认 assets/app.js、i18n.js、classes.dex 均在包内；浏览器回归（本地静态服务 8807）：中文首页渲染正常、控制台 0 错误、scrollWidth=innerWidth 无横向溢出；切英文后首页全部英文、无中文残留、控制台 0 错误。
- 优先级：high
- 覆盖规格：R17、兼容性、W5
- 依赖：Task 1–8 完成。
- 读取范围：`build.ps1`、新增测试脚本、`AndroidManifest.xml`
- 实施内容：
  1. 将 Node/Java 测试接入独立验证命令；必要时在 `build.ps1` 前增加测试步骤或提供 `tests/run.ps1`。
  2. 升级版本号（建议 `1.13.0` / `versionCode 15`）并完整构建、zipalign、签名、aapt/apksigner 校验。
  3. 本地浏览器中英文回归关键页面，确认无 JS 错误和横向溢出。
- 任务级测试要求（TR）：
  - TR9.1（rule）：测试命令全部通过且退出码 0。证据来源：命令输出。
  - TR9.2（rule）：`build.ps1` 构建成功，APK 可安装校验通过。证据来源：构建输出。
  - TR9.3（rule）：中英文回归无 JS 错误、无横向溢出。证据来源：浏览器验证输出/截图。

## Task 11：关于页与版本更新提示（本期新增需求）

- 状态：completed
- 完成证据：`assets/app.js` 新增 `parseVersion`/`compareVersions`/`shouldPromptUpdate`/`openAbout`/`checkForUpdates`/`showUpdateSheet`，设置页加「关于」入口，启动 1.5s 静默检查，事件 case `aboutOpen`/`checkUpdate`/`openFeedback`/`openDocs`/`openRepo`，`__urtiTest` 暴露 3 个纯函数；`assets/i18n.js` 补关于/更新词条及 2 条动态正则；`Bridge.java` 加 `appVersion()`/`openUrl()`，`deviceInfo` 改读真实版本；`MainActivity.java` 加 `appVersionName()`/`openUrl()`；`AndroidManifest.xml` 加 INTERNET（仅查更新）；`README.md` 更新隐私表述。验证：`node --check` 通过、`node tests/web-logic.test.js` 9 passed/0 failed（新增 2 用例）、`aapt2 link`+`javac` 通过。
- 优先级：medium
- 覆盖规格：用户新增需求（关于页、反馈链接、版本更新提示与更新日志）
- 依赖：无；与 Task 3 的隐私改造无冲突（仅新增 INTERNET 用于查版本）
- 读取范围：`assets/app.js`、`assets/i18n.js`、`java/com/yxp/urticaria/Bridge.java`、`java/com/yxp/urticaria/MainActivity.java`、`AndroidManifest.xml`、`tests/web-logic.test.js`、`README.md`
- 实施内容：
  1. 设置页新增「关于」入口：显示版本、开发者信息、免责声明，以及「检查更新 / 问题反馈 / 使用说明 / 源码仓库」链接。
  2. 反馈链接指向 GitHub Issues，使用说明指向文档站，源码仓库指向 GitHub 仓库。
  3. 应用启动后静默检查 GitHub 最新 release；发现更新版本时弹窗显示更新日志，提供「立即更新」（打开 APK 下载页）与「下次再说」（记住已忽略版本，同版本不再提示）。
  4. 关于页提供手动「检查更新」，已是最新时给出提示。
  5. 新增 INTERNET 权限并在 README 明确仅用于查版本；版本号从 PackageInfo 读取，保持一致。
  6. 版本比较逻辑抽为纯函数并纳入 Web 自动化测试。
- 任务级测试要求（TR）：
  - TR11.1（rule）：`parseVersion` 处理 `v` 前缀与缺省段位；`compareVersions` 按数值比较。证据来源：Web 测试断言。
  - TR11.2（rule）：`shouldPromptUpdate` 对更新版本提示、对已忽略的同版本不提示、对更新的新版本再提示。证据来源：Web 测试断言。
  - TR11.3（rule）：英文模式下关于页与更新弹窗新增文案均有英文映射，无中文孤岛。证据来源：i18n 映射 + 浏览器验证。
  - TR11.4（rule）：Manifest 含 INTERNET，README 说明用途，无其他新增联网行为。证据来源：静态检查。

## Task 10：独立审查与修复

- 状态：completed
- 完成证据：已创建 `.trae\specs\correctness-privacy-remediation-20261214\review.md`，由独立只读代理逐条核对 R1–R17 并给出 file:line 证据，维护者另抽查相机/相册 URI 调用点（`MainActivity` L712/L724/L778）、清空联动（`app.js` L3795 + `clearAllData`）、Bridge 默认 `catchUp=false`、PDF 无 Bitmap、APK 清单。结论：R1–R17 全部 PASS，W1–W5 均为 2 分，无 BLOCKER/MAJOR；仅记录 2 项 MINOR 说明（无设备未做二进制 PDF 文本提取、无 adb 以签名/清单/对齐替代安装验证），原 i18n 重复正则已在审查后清理（`RULES`/`LINE_RULES` 各 1 条，Web 测试 11/11），均不影响验收。审查通过，无新增 pending 修复任务。
- 优先级：high
- 覆盖规格：全部 AC 与 W1–W5
- 依赖：Task 1–9 完成，队列无 pending/in_progress。
- 实施内容：
  1. 创建/更新 `review.md`，由独立审查者按规格复核。
  2. 若发现问题，在本文件新增带 `Status: pending` 的修复任务，完成后重新审查。
- 任务级测试要求（TR）：
  - TR10.1（rule）：所有规则 AC 都有独立证据。证据来源：`review.md`。
  - TR10.2（rubric）：独立审查未发现可操作缺陷（0–2）。通过阈值：2。证据来源：`review.md`。
