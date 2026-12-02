$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$project = Split-Path -Parent $PSScriptRoot
$output = Join-Path $project 'public\art\bridgekeepers'
$staging = Join-Path ([System.IO.Path]::GetTempPath()) ('genesis-workshop-art-' + [Guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $staging, $output -Force | Out-Null
$userAgent = 'ProjectGenesis-ArtImport/0.10'
$encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'

function Get-Asset($slug) {
    $result = curl.exe --fail --silent --show-error --max-time 25 --user-agent $userAgent "https://api.polyhaven.com/files/$slug"
    if ($LASTEXITCODE -ne 0) { throw "Cannot read Poly Haven metadata for $slug" }
    return ($result | ConvertFrom-Json)
}

function Save-Asset($file, $destination) {
    if ($file.url -notlike 'https://dl.polyhaven.org/file/ph-assets/*') { throw 'Unexpected asset download origin' }
    $leaf = Split-Path -Leaf $destination
    $source = Join-Path $staging $leaf
    New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
    curl.exe --fail --silent --show-error --retry 2 --max-time 30 --user-agent $userAgent -o $source $file.url
    if ($LASTEXITCODE -ne 0 -or (Get-FileHash -LiteralPath $source -Algorithm MD5).Hash -ne $file.md5) {
        throw "Download or checksum failed for $leaf"
    }
    if ($leaf -notlike '*.jpg') {
        Copy-Item -LiteralPath $source -Destination $destination -Force
        return
    }
    $original = [System.Drawing.Image]::FromFile($source)
    try {
        $ratio = [Math]::Min(1.0, 512.0 / [Math]::Max($original.Width, $original.Height))
        $bitmap = [System.Drawing.Bitmap]::new([int]($ratio * $original.Width), [int]($ratio * $original.Height))
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        $quality = [System.Drawing.Imaging.EncoderParameters]::new(1)
        try {
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.DrawImage($original, 0, 0, $bitmap.Width, $bitmap.Height)
            $quality.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, 87L)
            $bitmap.Save($destination, $encoder, $quality)
        } finally {
            $quality.Dispose()
            $graphics.Dispose()
            $bitmap.Dispose()
        }
    } finally { $original.Dispose() }
}

foreach ($slug in @('wooden_lantern_01', 'wooden_crate_01', 'wooden_stool_01', 'painted_wooden_table')) {
    $files = (Get-Asset $slug).gltf.'1k'.gltf
    $target = Join-Path $output $slug
    Save-Asset $files (Join-Path $target 'scene.gltf')
    foreach ($entry in $files.include.PSObject.Properties) {
        if ($entry.Name -cnotmatch '^(textures/)?[a-z0-9_]+\.(bin|jpg)$') { throw 'Unexpected glTF dependency path' }
        Save-Asset $entry.Value (Join-Path $target $entry.Name)
    }
    Write-Output "Imported $slug"
}

foreach ($slug in @('raw_wooden_floor_01', 'rock_wall_16', 'mossy_cobblestone', 'plastered_wall_04')) {
    $files = Get-Asset $slug
    Save-Asset $files.Diffuse.'1k'.jpg (Join-Path $output "$slug-color.jpg")
    Save-Asset $files.nor_gl.'1k'.jpg (Join-Path $output "$slug-normal.jpg")
    Write-Output "Imported $slug"
}
