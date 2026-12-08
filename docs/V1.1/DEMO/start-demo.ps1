$ErrorActionPreference = 'Stop'
$project = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$issuer = Join-Path $project 'apps\issuer'
$investor = Join-Path $project 'apps\investor-portal'
$env:FIGMA_PUBLIC_URL = '/issuer'
& node (Join-Path $issuer 'node_modules\vite\bin\vite.js') build $issuer --config (Join-Path $issuer 'vite.config.ts')
if ($LASTEXITCODE -ne 0) { throw 'Issuer 构建失败' }
& node (Join-Path $investor 'node_modules\vite\bin\vite.js') build $investor --base /investor/
if ($LASTEXITCODE -ne 0) { throw 'V/M 构建失败' }
& node (Join-Path $PSScriptRoot 'demo-host.mjs')
