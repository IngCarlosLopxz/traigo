Add-Type -AssemblyName System.Drawing

$projectRoot = "C:\Users\Carlos Lopez\Development\traigo"
$faviconPath = Join-Path $projectRoot "public\faviconclaro.png"
if (-not (Test-Path $faviconPath)) {
    Write-Error "No se encontro el favicon en $faviconPath"
    exit 1
}

$favicon = [System.Drawing.Image]::FromFile($faviconPath)

# 1. Generar splash_icon.png para Android 12+ (windowSplashScreenAnimatedIcon)
# En Android 12+, el icono se muestra dentro de una máscara circular en el centro
$iconSizes = @(
    @{ Path = "android/app/src/main/res/drawable/splash_icon.png"; Size = 512 },
    @{ Path = "android/app/src/main/res/drawable-port-mdpi/splash_icon.png"; Size = 320 },
    @{ Path = "android/app/src/main/res/drawable-port-hdpi/splash_icon.png"; Size = 480 },
    @{ Path = "android/app/src/main/res/drawable-port-xhdpi/splash_icon.png"; Size = 640 },
    @{ Path = "android/app/src/main/res/drawable-port-xxhdpi/splash_icon.png"; Size = 960 },
    @{ Path = "android/app/src/main/res/drawable-port-xxxhdpi/splash_icon.png"; Size = 1024 }
)

foreach ($item in $iconSizes) {
    $fullPath = Join-Path $projectRoot $item.Path
    $s = $item.Size
    $bmp = New-Object System.Drawing.Bitmap($s, $s, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $g.Clear([System.Drawing.Color]::Transparent)

    # Favicon centrado y proporcional (65% del tamaño para respetar la zona segura circular de Android 12)
    $iconD = [int]($s * 0.65)
    $iconX = [int](($s - $iconD) / 2)
    $iconY = [int](($s - $iconD) / 2)

    $g.DrawImage($favicon, $iconX, $iconY, $iconD, $iconD)
    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
    Write-Host "Generado icono Android 12: $($item.Path)"
}

# 2. Generar splash.png para pantallas completas con SOLO el favicon centrado
$targets = @(
    @{ Path = "android/app/src/main/res/drawable/splash.png"; W = 480; H = 320; IsLand = $true },
    @{ Path = "android/app/src/main/res/drawable-port-mdpi/splash.png"; W = 320; H = 480; IsLand = $false },
    @{ Path = "android/app/src/main/res/drawable-port-hdpi/splash.png"; W = 480; H = 800; IsLand = $false },
    @{ Path = "android/app/src/main/res/drawable-port-xhdpi/splash.png"; W = 720; H = 1280; IsLand = $false },
    @{ Path = "android/app/src/main/res/drawable-port-xxhdpi/splash.png"; W = 960; H = 1600; IsLand = $false },
    @{ Path = "android/app/src/main/res/drawable-port-xxxhdpi/splash.png"; W = 1280; H = 1920; IsLand = $false },
    @{ Path = "android/app/src/main/res/drawable-land-mdpi/splash.png"; W = 480; H = 320; IsLand = $true },
    @{ Path = "android/app/src/main/res/drawable-land-hdpi/splash.png"; W = 800; H = 480; IsLand = $true },
    @{ Path = "android/app/src/main/res/drawable-land-xhdpi/splash.png"; W = 1280; H = 720; IsLand = $true },
    @{ Path = "android/app/src/main/res/drawable-land-xxhdpi/splash.png"; W = 1600; H = 960; IsLand = $true },
    @{ Path = "android/app/src/main/res/drawable-land-xxxhdpi/splash.png"; W = 1920; H = 1280; IsLand = $true }
)

foreach ($t in $targets) {
    $fullPath = Join-Path $projectRoot $t.Path
    $w = $t.W
    $h = $t.H

    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    # Fondo blanco nítido
    $g.Clear([System.Drawing.Color]::FromArgb(255, 255, 255, 255))

    # SOLO el favicon centrado en la pantalla (sin texto adicional)
    if ($t.IsLand) {
        $iconD = [int]($h * 0.35)
    } else {
        $iconD = [int]($w * 0.32)
        if ($iconD -gt 380) { $iconD = 380 }
        if ($iconD -lt 110) { $iconD = 110 }
    }

    $iconX = [int](($w - $iconD) / 2)
    $iconY = [int](($h - $iconD) / 2)

    $g.DrawImage($favicon, $iconX, $iconY, $iconD, $iconD)

    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()

    Write-Host "Generado splash con solo favicon: $($t.Path) ($w x $h)"
}

$favicon.Dispose()
Write-Host "Todos los splash screens con SOLO el favicon fueron generados exitosamente."
