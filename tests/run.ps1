# Aggregated verification: JS syntax, web logic tests, then Java unit tests.
# Usage: powershell -ExecutionPolicy Bypass -File tests\run.ps1
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$node = Join-Path $env:USERPROFILE '.trae-cn\binaries\node\versions\26.13.1\node.exe'
if (-not (Test-Path $node)) {
    $onPath = Get-Command node.exe -ErrorAction SilentlyContinue
    if (-not $onPath) { throw 'node not found.' }
    $node = $onPath.Source
}

Write-Output '[1/3] JS syntax check'
& $node --check (Join-Path $root 'assets\app.js')
if ($LASTEXITCODE -ne 0) { throw 'app.js syntax check failed.' }
& $node --check (Join-Path $root 'assets\i18n.js')
if ($LASTEXITCODE -ne 0) { throw 'i18n.js syntax check failed.' }

Write-Output '[2/3] Web logic tests'
& $node (Join-Path $PSScriptRoot 'web-logic.test.js')
if ($LASTEXITCODE -ne 0) { throw 'Web tests failed.' }

Write-Output '[3/3] Java unit tests'
& powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'run-java.ps1')
if ($LASTEXITCODE -ne 0) { throw 'Java tests failed.' }

Write-Output 'ALL_TESTS_OK'
