$ErrorActionPreference = 'Stop'

$currentRoot = [IO.Path]::GetFullPath((Get-Location).Path)
$gitRootOutput = & git -C $currentRoot rev-parse --show-toplevel 2>$null
if ($LASTEXITCODE -ne 0 -or -not $gitRootOutput) {
    throw 'Git repository not found. Run this script from the repository root.'
}

$root = [IO.Path]::GetFullPath(($gitRootOutput | Select-Object -First 1).Trim())
$normalizedRoot = $root.TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
$normalizedCurrent = $currentRoot.TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
if ($normalizedRoot -ne $normalizedCurrent) {
    throw 'Run this script from the Git repository root.'
}

$dirty = @(& git -C $root status --porcelain)
if ($dirty.Count -gt 0) {
    throw 'Working tree is not clean. Back up, commit, or stash changes before running this installer.'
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

$missing = @($partNames | Where-Object {
    -not (Test-Path -LiteralPath (Join-Path $releaseDir $_) -PathType Leaf)
})
if ($missing.Count -gt 0) {
    throw ('Package part(s) missing: ' + ($missing -join ', '))
}

Write-Host '[1ZWonglao] Reassembling Revision 5 package...' -ForegroundColor Cyan
$base64 = ($partNames | ForEach-Object {
    [IO.File]::ReadAllText((Join-Path $releaseDir $_)).Trim()
}) -join ''

try {
    $archiveBytes = [Convert]::FromBase64String($base64)
}
catch {
    throw 'Package Base64 data is invalid. Fetch the branch again and retry.'
}

$archivePath = Join-Path $releaseDir 'phase1-rev5.tar.xz'
[IO.File]::WriteAllBytes($archivePath, $archiveBytes)

$expectedHash = '213ef8fb2b51f22b487d64a18e114da30de625d0a4f1c30175806cce77a68076'
$actualHash = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedHash) {
    Remove-Item -LiteralPath $archivePath -Force -ErrorAction SilentlyContinue
    throw "SHA-256 verification failed (actual: $actualHash). Fetch the branch again and retry."
}

$extractRoot = Join-Path ([IO.Path]::GetTempPath()) ('1zwonglao-phase1-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $extractRoot | Out-Null

try {
    $tar = Get-Command 'tar.exe' -ErrorAction Stop
    & $tar.Source -xf $archivePath -C $extractRoot
    if ($LASTEXITCODE -ne 0) {
        throw 'TAR.XZ extraction failed.'
    }

    $sourceRoot = Join-Path $extractRoot '1ZWonglao'
    if (-not (Test-Path -LiteralPath (Join-Path $sourceRoot 'package.json') -PathType Leaf)) {
        throw 'package.json was not found in the extracted package.'
    }

    Get-ChildItem -LiteralPath $sourceRoot -Force | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination $root -Recurse -Force
    }
}
finally {
    Remove-Item -LiteralPath $extractRoot -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host '[1ZWonglao] Revision 5 source code extracted successfully.' -ForegroundColor Green
Write-Host 'The .git directory and release directory were preserved.'
Write-Host 'Next steps: run npm install, then npm run dev.'
Write-Host 'Note: extracted source files will be Untracked until you run git add and commit.'
