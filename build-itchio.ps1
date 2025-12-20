#powershell -ExecutionPolicy Bypass -File build-itchio.ps1

$ErrorActionPreference = "Stop"
$projectDir = $PSScriptRoot
$buildDir = "$projectDir\build-itchio"
$zipFile = "$projectDir\polymorph-itchio.zip"

Write-Host "Building for itch.io..." -ForegroundColor Cyan

# Clean up
if (Test-Path $buildDir) { Remove-Item $buildDir -Recurse -Force }
if (Test-Path $zipFile) { Remove-Item $zipFile -Force }
New-Item -ItemType Directory -Path $buildDir | Out-Null

# Create modified music.js with flat path
$musicJs = Get-Content "$projectDir\js\music.js" -Raw
$musicJs = $musicJs -replace "./sound/to_unknown_location_remake.ogg", "music.ogg"
$musicJs = $musicJs -replace "sound/to_unknown_location_remake.ogg", "music.ogg"

# Save temp modified file
$tempMusicJs = "$projectDir\js\music.tmp.js"
$musicJs | Set-Content $tempMusicJs

# Rename original and use temp
Rename-Item "$projectDir\js\music.js" "$projectDir\js\music.backup.js"
Rename-Item $tempMusicJs "$projectDir\js\music.js"

# Bundle with esbuild
Write-Host "Bundling JavaScript..." -ForegroundColor Yellow
npx esbuild "$projectDir\js\main.js" --bundle --outfile="$buildDir\bundle.js" --format=iife 2>&1 | Out-Null

# Restore original music.js
Remove-Item "$projectDir\js\music.js"
Rename-Item "$projectDir\js\music.backup.js" "$projectDir\js\music.js"

# Create index.html with inline CSS
$indexHtml = @"
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>POLYMORPH</title>
    <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #03030a; font-family: 'Orbitron', sans-serif; overflow: hidden; touch-action: none; }
        #gameCanvas { cursor: crosshair; touch-action: none; }
    </style>
</head>
<body>
    <canvas id="gameCanvas"></canvas>
    <script src="bundle.js"></script>
</body>
</html>
"@
$indexHtml | Set-Content "$buildDir\index.html"

# Copy music file
Copy-Item "$projectDir\sound\to_unknown_location_remake.ogg" "$buildDir\music.ogg"

# Create zip
Write-Host "Creating zip..." -ForegroundColor Yellow
Compress-Archive -Path "$buildDir\*" -DestinationPath $zipFile

# Clean up build folder
Remove-Item $buildDir -Recurse -Force

Write-Host "Done! Created: $zipFile" -ForegroundColor Green
Write-Host "Upload this file to itch.io" -ForegroundColor Cyan
