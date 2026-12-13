# 荨情记 —— 无 Gradle 手工构建脚本
$ErrorActionPreference = 'Stop'

$ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path
$TC   = Join-Path $env:USERPROFILE '.cache\android-build'
$JDK  = Join-Path $TC 'jdk\jdk-17.0.21.1+2'
$SDK  = Join-Path $TC 'sdk'
$BT   = Join-Path $SDK 'build-tools\34.0.0'
$AJ   = Join-Path $SDK 'platforms\android-34\android.jar'

$env:JAVA_HOME = $JDK
$env:PATH = (Join-Path $JDK 'bin') + ';' + $env:PATH

$BUILD = Join-Path $ROOT 'build'
$APK   = Join-Path $BUILD 'urticaria-diary.apk'

$KS_PASS = $env:URTICARIA_KS_PASS
if ([string]::IsNullOrWhiteSpace($KS_PASS)) {
  throw 'URTICARIA_KS_PASS is not set. Set it to the signing keystore password before building.'
}

if (Test-Path $BUILD) { Remove-Item $BUILD -Recurse -Force }
New-Item -ItemType Directory -Force $BUILD | Out-Null
New-Item -ItemType Directory -Force (Join-Path $BUILD 'gen') | Out-Null
New-Item -ItemType Directory -Force (Join-Path $BUILD 'classes') | Out-Null
New-Item -ItemType Directory -Force (Join-Path $BUILD 'dex') | Out-Null

Write-Host '[1/6] aapt2 compile resources'
& (Join-Path $BT 'aapt2.exe') compile --dir (Join-Path $ROOT 'res') -o (Join-Path $BUILD 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }

Write-Host '[2/6] aapt2 link'
& (Join-Path $BT 'aapt2.exe') link -o (Join-Path $BUILD 'base.apk') `
  -I $AJ `
  --manifest (Join-Path $ROOT 'AndroidManifest.xml') `
  -A (Join-Path $ROOT 'assets') `
  --java (Join-Path $BUILD 'gen') `
  --min-sdk-version 24 --target-sdk-version 34 `
  --version-code 12 --version-name 1.10.0 `
  (Join-Path $BUILD 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }

Write-Host '[3/6] javac'
$srcs = @()
$srcs += (Get-ChildItem (Join-Path $ROOT 'java') -Recurse -Filter *.java | ForEach-Object { $_.FullName })
$srcs += (Get-ChildItem (Join-Path $BUILD 'gen') -Recurse -Filter *.java | ForEach-Object { $_.FullName })
& (Join-Path $JDK 'bin\javac.exe') -encoding UTF-8 -source 8 -target 8 -nowarn `
  -cp $AJ -d (Join-Path $BUILD 'classes') $srcs
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

Write-Host '[4/6] d8 dex'
& (Join-Path $JDK 'bin\jar.exe') cf (Join-Path $BUILD 'classes.jar') -C (Join-Path $BUILD 'classes') .
& (Join-Path $BT 'd8.bat') --release --min-api 24 --lib $AJ `
  --output (Join-Path $BUILD 'dex') (Join-Path $BUILD 'classes.jar')
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '[5/6] package + zipalign + sign'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open((Join-Path $BUILD 'base.apk'), 'Update')
$existing = $zip.Entries | Where-Object { $_.FullName -eq 'classes.dex' }
if ($existing) { $existing.Delete() }
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $BUILD 'dex\classes.dex'), 'classes.dex', 'Optimal') | Out-Null
$zip.Dispose()

& (Join-Path $BT 'zipalign.exe') -f -p 4 (Join-Path $BUILD 'base.apk') (Join-Path $BUILD 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

$ks = Join-Path $TC 'urticaria.keystore'
if (-not (Test-Path $ks)) {
  & (Join-Path $JDK 'bin\keytool.exe') -genkeypair -keystore $ks -alias urticaria `
    -keyalg RSA -keysize 2048 -validity 12000 `
    -storepass $KS_PASS -keypass $KS_PASS `
    -dname "CN=Urticaria Diary, OU=Personal, O=Personal, L=Changsha, ST=Hunan, C=CN"
  if ($LASTEXITCODE -ne 0) { throw 'keytool failed' }
}

& (Join-Path $BT 'apksigner.bat') sign --ks $ks --ks-key-alias urticaria `
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" `
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true `
  --out $APK (Join-Path $BUILD 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }

& (Join-Path $BT 'apksigner.bat') verify --print-certs $APK | Select-Object -First 6
if ($LASTEXITCODE -ne 0) { throw 'apksigner verify failed' }

Copy-Item $APK (Join-Path $ROOT 'urticaria-diary.apk') -Force

Write-Host '[6/6] done'
Get-Item $APK | Select-Object FullName, @{n = 'MB'; e = { [math]::Round($_.Length / 1MB, 2) } }
