# 荨情记

慢性荨麻疹日常记录 App（Android），纯本地存储、不联网、无广告。

- 记录发作：风团/瘙痒评分（UAS）、胃痛烧心、部位、诱因、伴随症状、用药、备注
- 照片：拍照或相册，原图存手机，自动压缩缩略图
- 用药与生物制剂：服药流水、常用方案一键记录、注射后 28 天倒计时
- 提醒：每日服药多时段提醒、生物制剂注射前一天与当天两次提醒
- 饮食：每日记录易致敏食物类别，对照发作规律
- 统计：UAS7、周/月报告、诱因与部位排行、14 天趋势
- 导出：CSV 表格、TXT 周期报告、JSON 备份与恢复

## 安装

在 Releases 下载最新 `荨情记-vX.Y.apk`，传到手机点击安装。首次使用请允许通知权限，并在系统设置中允许自启动、关闭省电限制，提醒才能准时送达。

支持 Android 7.0（API 24）及以上。

## 构建

无需 Gradle。准备 JDK 17 与 Android SDK Build-Tools 34（aapt2、d8、zipalign、apksigner），修改 `build.ps1` 顶部工具路径后运行：

```powershell
$env:URTICARIA_KS_PASS = '你的签名密钥密码'
powershell -ExecutionPolicy Bypass -File build.ps1
```

产物默认在 `build/urticaria-diary.apk`。签名使用 `build.ps1` 中配置的 keystore，正式发布请替换为你自己的密钥。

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
