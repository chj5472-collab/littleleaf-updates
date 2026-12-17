$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$target = Get-Content release-target.json -Raw | ConvertFrom-Json
$pkg = Get-Content automation/package.json -Raw | ConvertFrom-Json
if ($pkg.version -ne $target.version) { throw 'Package version mismatch' }
$name = "LittleLeaf-Setup-$($target.base)-x64.exe"
$uri = "https://github.com/$env:GITHUB_REPOSITORY/releases/download/v$($target.base)/$name"
$base = Join-Path $env:RUNNER_TEMP $name
Invoke-WebRequest $uri -OutFile $base
if ((Get-FileHash $base).Hash -ne $target.baseSha256) { throw 'Base installer hash mismatch' }
function Install-Game($file) {
    $dir = Join-Path $env:RUNNER_TEMP 'LittleLeafInstalled'
    $process = Start-Process -FilePath $file -ArgumentList "/S /D=$dir" -Wait -PassThru
    if ($process.ExitCode) { throw "Installation failed with $($process.ExitCode)" }
    $roots = @($dir, "$env:LOCALAPPDATA/Programs", "$env:ProgramFiles", "${env:ProgramFiles(x86)}")
    foreach ($root in $roots) {
        $folders = @($root) + @(Get-ChildItem $root -Directory -ErrorAction SilentlyContinue |
            Where-Object Name -Match 'LittleLeaf|리틀리프' | Select-Object -ExpandProperty FullName)
        foreach ($folder in $folders) {
            if (Test-Path "$folder/resources/app.asar") {
                $app = Get-ChildItem $folder -Filter '*.exe' | Where-Object Name -NotMatch '^(Uninstall|unins|elevate|chrome)' | Select-Object -First 1
                if ($app) { return $app.FullName }
            }
        }
    }
    throw "Installed game executable missing in runner profile"
}
$previous = Install-Game $base
$resources = Join-Path (Split-Path -Parent $previous) 'resources'
New-Item -ItemType Directory -Path game | Out-Null
Copy-Item "$resources/dist" game/dist -Recurse
& npx.cmd --yes --package=@electron/asar@3.4.1 -- asar extract "$resources/app.asar" "$env:RUNNER_TEMP/leaf-app"
Copy-Item "$env:RUNNER_TEMP/leaf-app/desktop" game/desktop -Recurse
Copy-Item automation/package.json game/package.json
Copy-Item automation/test-installed.cjs game/desktop/test-installed.cjs
Copy-Item automation/test-earth-audio.cjs game/desktop/test-earth-audio.cjs
Copy-Item automation/test-lightning-audio.cjs game/desktop/test-lightning-audio.cjs
Copy-Item automation/test-vortex-audio.cjs game/desktop/test-vortex-audio.cjs
Copy-Item automation/test-vortex-installed.cjs game/desktop/test-vortex-installed.cjs
Copy-Item automation/test-druid-installed.cjs game/desktop/test-druid-installed.cjs
Copy-Item automation/test-druid-garden-installed.cjs game/desktop/test-druid-garden-installed.cjs
Copy-Item automation/test-druid-link-installed.cjs game/desktop/test-druid-link-installed.cjs
Copy-Item automation/test-yokai-installed.cjs game/desktop/test-yokai-installed.cjs
Copy-Item automation/test-shadow-archer-installed.cjs game/desktop/test-shadow-archer-installed.cjs
Copy-Item automation/test-blade-dancer-installed.cjs game/desktop/test-blade-dancer-installed.cjs
Copy-Item automation/test-druid-audio.cjs game/desktop/test-druid-audio.cjs
Copy-Item automation/test-opening.cjs game/desktop/test-opening.cjs
Copy-Item overlay/* game/ -Recurse -Force
# Restore the two MP4s from transfer parts before checking their complete SHA-256 hashes.
New-Item -ItemType Directory -Path game/dist/assets/opening -Force | Out-Null
foreach ($gender in @('male', 'female')) {
    $dest = [IO.File]::Create((Join-Path $PWD "game/dist/assets/opening/$gender.mp4"))
    try {
        foreach ($part in (Get-ChildItem "opening-media/$gender.mp4.*" -File | Sort-Object Name)) {
            $source = $part.OpenRead()
            try { $source.CopyTo($dest) } finally { $source.Dispose() }
        }
    } finally { $dest.Dispose() }
}
$jobs = (Resolve-Path 'game/dist/jobs-data.js').Path
$text = [IO.File]::ReadAllText($jobs)
$old = "qiCycle:{name:'기맥순환',min:40,max:10,type:'passive',icon:'wisdom'"
$new = "qiCycle:{name:'기맥순환',min:40,max:10,type:'passive'"
if ($text.Contains($old)) { [IO.File]::WriteAllText($jobs, $text.Replace($old, $new)) }
$manifest = Get-Content automation/files.json -Raw | ConvertFrom-Json -AsHashtable
$updatedFiles = Get-Content automation/updated-files.json -Raw | ConvertFrom-Json -AsHashtable
foreach ($entry in $updatedFiles.GetEnumerator()) { $manifest[$entry.Key] = $entry.Value }
foreach ($entry in $manifest.GetEnumerator()) {
    if ((Get-FileHash -LiteralPath (Join-Path game $entry.Key)).Hash -ne $entry.Value) { throw "Game source mismatch: $($entry.Key)" }
}
& node.exe automation/test-upper.cjs game/dist
& node.exe automation/test-qi-dragon.cjs game/dist
& node.exe automation/test-qi-nova.cjs game/dist
& node.exe automation/test-scholar.cjs game/dist
& node.exe automation/test-paladin-revelation.cjs game/dist
& node.exe automation/test-blade-balance.cjs game/dist
& node.exe automation/test-shadow-balance.cjs game/dist
& node.exe automation/test-mechanic-balance.cjs game/dist
& node.exe automation/test-heavy-balance.cjs game/dist
& node.exe automation/test-glacier.cjs game/dist
& node.exe automation/test-earth-barrage.cjs game/dist
& node.exe automation/test-earth-audio.cjs game/dist/audio.js
& node.exe automation/test-lightning-judgment.cjs game/dist
& node.exe automation/test-lightning-audio.cjs game/dist/audio.js
& node.exe automation/test-elemental-reactions.cjs game/dist
& node.exe automation/test-ember-bloom.cjs game/dist
& node.exe automation/test-elemental-vortex.cjs game/dist
& node.exe automation/test-vortex-audio.cjs game/dist/audio.js
& node.exe automation/test-druid.cjs game/dist
& node.exe automation/test-druid-garden.cjs game/dist
& node.exe automation/test-druid-link.cjs game/dist
& node.exe automation/test-druid-audio.cjs game/dist/audio.js
& node.exe automation/test-yokai.cjs game/dist
Push-Location game
& npm.cmd install --include=dev --no-audit --no-fund
& npm.cmd run build:win
$exe = (Resolve-Path "release/LittleLeaf-Setup-$($pkg.version)-x64.exe").Path
$installed = Install-Game $exe
& node.exe desktop/test-installed.cjs $installed
& node.exe desktop/test-druid-installed.cjs $installed
& node.exe desktop/test-druid-garden-installed.cjs $installed
& node.exe desktop/test-druid-link-installed.cjs $installed
& node.exe desktop/test-yokai-installed.cjs $installed
& node.exe desktop/test-blade-dancer-installed.cjs $installed
& node.exe desktop/test-shadow-archer-installed.cjs $installed
$sha = [Convert]::ToBase64String([Convert]::FromHexString((Get-FileHash $exe -Algorithm SHA512).Hash))
$metadata = Get-Content release/latest.yml -Raw
if (!$metadata.Contains($sha) -or !$metadata.Contains((Split-Path $exe -Leaf))) { throw 'Update manifest hash mismatch' }
Pop-Location
New-Item -ItemType Directory -Path delivery | Out-Null
Copy-Item -LiteralPath @($exe, "$exe.blockmap", 'game/release/latest.yml') -Destination delivery/
