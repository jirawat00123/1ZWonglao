$ErrorActionPreference = 'Stop'

$currentRoot = [IO.Path]::GetFullPath((Get-Location).Path)
$gitRootOutput = & git -C $currentRoot rev-parse --show-toplevel 2>$null
if ($LASTEXITCODE -ne 0 -or -not $gitRootOutput) {
    throw 'ไม่พบ Git repository กรุณารันสคริปต์นี้จากโฟลเดอร์หลักของ repository'
}

$root = [IO.Path]::GetFullPath(($gitRootOutput | Select-Object -First 1).Trim())
if ($root.TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar) -ne
    $currentRoot.TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)) {
    throw 'กรุณารันสคริปต์นี้จากโฟลเดอร์หลักของ Git repository'
}

$dirty = @(& git -C $root status --porcelain)
if ($dirty.Count -gt 0) {
    throw 'Working tree ไม่สะอาด กรุณาสำรอง/Commit/Stash การเปลี่ยนแปลงก่อน แล้วค่อยรันอีกครั้ง'
}

$releaseDir = Join-Path $root 'release/phase1-rev5'
$partNames = @(
    'part01.b64',
    'part02.b64',
    'part03a.b64',
    'part03b.b64',
    'part03c.b64',
    'part03d.b64',
    'part03e.b64',
    'part03f.b64',
    'part04.b64',
    'part05.b64',
    'part06.b64',
    'part07.b64',
    'part08a.b64',
    'part08b.b64',
    'part08c1.b64',
    'part08c2.b64',
    'part08c3.b64',
    'part08d.b64',
    'part08e.b64',
    'part08f.b64',
    'part09.b64'
)

$missing = @($partNames | Where-Object { -not (Test-Path -LiteralPath (Join-Path $releaseDir $_) -PathType Leaf) })
if ($missing.Count -gt 0) {
    throw ("ไม่พบไฟล์แพ็กเกจ: " + ($missing -join ', '))
}

Write-Host '[1ZWonglao] กำลังประกอบแพ็กเกจ Revision 5...' -ForegroundColor Cyan
$base64 = ($partNames | ForEach-Object {
    [IO.File]::ReadAllText((Join-Path $releaseDir $_)).Trim()
}) -join ''

try {
    $archiveBytes = [Convert]::FromBase64String($base64)
}
catch {
    throw 'ข้อมูลแพ็กเกจ Base64 ไม่ถูกต้อง กรุณา Fetch branch ใหม่แล้วลองอีกครั้ง'
}

$archivePath = Join-Path $releaseDir 'phase1-rev5.tar.xz'
[IO.File]::WriteAllBytes($archivePath, $archiveBytes)

$expectedHash = '213ef8fb2b51f22b487d64a18e114da30de625d0a4f1c30175806cce77a68076'
$actualHash = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedHash) {
    Remove-Item -LiteralPath $archivePath -Force -ErrorAction SilentlyContinue
    throw "ตรวจสอบ SHA-256 ไม่ผ่าน (ได้ $actualHash) กรุณา Fetch branch ใหม่แล้วลองอีกครั้ง"
}

$extractRoot = Join-Path ([IO.Path]::GetTempPath()) ("1zwonglao-phase1-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $extractRoot | Out-Null

try {
    $tar = Get-Command 'tar.exe' -ErrorAction Stop
    & $tar.Source -xf $archivePath -C $extractRoot
    if ($LASTEXITCODE -ne 0) {
        throw 'แตกไฟล์ TAR.XZ ไม่สำเร็จ'
    }

    $sourceRoot = Join-Path $extractRoot '1ZWonglao'
    if (-not (Test-Path -LiteralPath (Join-Path $sourceRoot 'package.json') -PathType Leaf)) {
        throw 'ไม่พบ package.json ภายในแพ็กเกจ'
    }

    Get-ChildItem -LiteralPath $sourceRoot -Force | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination $root -Recurse -Force
    }
}
finally {
    Remove-Item -LiteralPath $extractRoot -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host '[1ZWonglao] แตก Source Code Revision 5 เรียบร้อยแล้ว' -ForegroundColor Green
Write-Host 'ไฟล์ .git และโฟลเดอร์ release ถูกเก็บไว้'
Write-Host 'ขั้นตอนต่อไป: npm install แล้ว npm run dev'
Write-Host 'หมายเหตุ: ไฟล์ Source ที่แตกออกมาจะเป็น Untracked จนกว่าคุณจะใช้ git add/commit เอง'
