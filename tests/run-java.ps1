# Compile and run pure-Java logic tests (no Android / JUnit required).
# Usage: powershell -ExecutionPolicy Bypass -File tests\run-java.ps1
param([switch]$SelfTestFail)
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false } catch { }

$root = Split-Path -Parent $PSScriptRoot

function Find-JdkBin {
    $candidates = @(
        (Join-Path $env:USERPROFILE '.cache\android-build\jdk\jdk-17.0.21.1+2\bin'),
        (Join-Path $env:USERPROFILE '.cache\android-build\jdk\jdk-17.0.21.1\bin')
    )
    if ($env:JAVA_HOME) {
        $candidates += (Join-Path $env:JAVA_HOME 'bin')
    }
    foreach ($dir in $candidates) {
        if ($dir -and (Test-Path (Join-Path $dir 'javac.exe'))) {
            return $dir
        }
    }
    $onPath = Get-Command javac.exe -ErrorAction SilentlyContinue
    if ($onPath) {
        return (Split-Path -Parent $onPath.Source)
    }
    throw 'javac not found. Set JAVA_HOME or install a JDK.'
}

$jdkBin = Find-JdkBin
$javac = Join-Path $jdkBin 'javac.exe'
$java = Join-Path $jdkBin 'java.exe'

$work = Join-Path $env:TEMP ('urti-java-tests-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $work | Out-Null

$sources = @(
    (Join-Path $root 'java\com\yxp\urticaria\BackupCrypto.java'),
    (Join-Path $root 'java\com\yxp\urticaria\ReminderPolicy.java'),
    (Join-Path $root 'java\com\yxp\urticaria\ReportText.java'),
    (Join-Path $root 'java\com\yxp\urticaria\PrivacyActions.java'),
    (Join-Path $PSScriptRoot 'java\com\yxp\urticaria\BackupCryptoTest.java'),
    (Join-Path $PSScriptRoot 'java\com\yxp\urticaria\ReminderPolicyTest.java'),
    (Join-Path $PSScriptRoot 'java\com\yxp\urticaria\ReportTextTest.java'),
    (Join-Path $PSScriptRoot 'java\com\yxp\urticaria\PrivacyActionsTest.java')
)

Write-Output "javac: $javac"
& $javac -encoding UTF-8 -d $work $sources
if ($LASTEXITCODE -ne 0) {
    throw 'Java test compilation failed.'
}

$jvmArg = '-Dfile.encoding=UTF-8'
& $java $jvmArg -cp $work com.yxp.urticaria.BackupCryptoTest
$code = $LASTEXITCODE
if ($code -ne 0) {
    throw "BackupCrypto tests failed with exit code $code."
}

& $java $jvmArg -cp $work com.yxp.urticaria.ReminderPolicyTest
$code = $LASTEXITCODE
if ($code -ne 0) {
    throw "ReminderPolicy tests failed with exit code $code."
}

& $java $jvmArg -cp $work com.yxp.urticaria.ReportTextTest
$code = $LASTEXITCODE
if ($code -ne 0) {
    throw "ReportText tests failed with exit code $code."
}

& $java $jvmArg -cp $work com.yxp.urticaria.PrivacyActionsTest
$code = $LASTEXITCODE
if ($code -ne 0) {
    throw "PrivacyActions tests failed with exit code $code."
}

if ($SelfTestFail) {
    throw 'Intentional failure to verify the runner exits non-zero.'
}
Write-Output 'JAVA_TESTS_OK'
