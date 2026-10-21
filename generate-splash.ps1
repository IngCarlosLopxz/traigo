Add-Type -AssemblyName System.Drawing

$projectRoot = "C:\Users\Carlos Lopez\Development\traigo"
$faviconPath = Join-Path $projectRoot "public\faviconclaro.png"
if (-not (Test-Path $faviconPath)) {
    Write-Error "No se encontro el favicon en $faviconPath"
    exit 1
}

$favicon = [System.Drawing.Image]::FromFile($faviconPath)

# 1. Generar splash_icon.png para Android 12+ (windowSplashScreenAnimatedIcon)
# Tamaño de la T más pequeño (38% del contenedor total)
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

    # T favicon más pequeño
    $iconD = [int]($s * 0.38)
    $iconX = [int](($s - $iconD) / 2)
    $iconY = [int](($s - $iconD) / 2)

    $g.DrawImage($favicon, $iconX, $iconY, $iconD, $iconD)
    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
}
Write-Host "splash_icon.png generados correctamente."

# 2. Generar branding.png para Android 12+ (windowSplashScreenBrandingImage)
$brandingConfigs = @(
    @{ Path = "android/app/src/main/res/drawable/branding.png"; W = 720; H = 240; FontSize = 56 },
    @{ Path = "android/app/src/main/res/drawable-port-mdpi/branding.png"; W = 240; H = 80; FontSize = 20 },
    @{ Path = "android/app/src/main/res/drawable-port-hdpi/branding.png"; W = 360; H = 120; FontSize = 30 },
    @{ Path = "android/app/src/main/res/drawable-port-xhdpi/branding.png"; W = 480; H = 160; FontSize = 40 },
    @{ Path = "android/app/src/main/res/drawable-port-xxhdpi/branding.png"; W = 720; H = 240; FontSize = 56 },
    @{ Path = "android/app/src/main/res/drawable-port-xxxhdpi/branding.png"; W = 960; H = 320; FontSize = 74 },
    @{ Path = "android/app/src/main/res/drawable-land-mdpi/branding.png"; W = 240; H = 80; FontSize = 20 },
    @{ Path = "android/app/src/main/res/drawable-land-hdpi/branding.png"; W = 360; H = 120; FontSize = 30 },
    @{ Path = "android/app/src/main/res/drawable-land-xhdpi/branding.png"; W = 480; H = 160; FontSize = 40 },
    @{ Path = "android/app/src/main/res/drawable-land-xxhdpi/branding.png"; W = 720; H = 240; FontSize = 56 },
    @{ Path = "android/app/src/main/res/drawable-land-xxxhdpi/branding.png"; W = 960; H = 320; FontSize = 74 }
)

foreach ($b in $brandingConfigs) {
    $fullPath = Join-Path $projectRoot $b.Path
    $bw = $b.W
    $bh = $b.H
    $bmp = New-Object System.Drawing.Bitmap($bw, $bh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.Clear([System.Drawing.Color]::Transparent)

    $font = New-Object System.Drawing.Font("Segoe UI", [float]$b.FontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    # Color slate-700 / slate-800 (#334155) para maxima legibilidad en fondo blanco
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 51, 65, 85))
    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center

    $rect = New-Object System.Drawing.RectangleF(0, 0, $bw, $bh)
    $g.DrawString("Creado por Leapcol", $font, $brush, $rect, $format)

    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $font.Dispose()
    $brush.Dispose()
    $format.Dispose()
    $g.Dispose()
    $bmp.Dispose()
}
Write-Host "branding.png generados correctamente en todos los directorios con resoluciones nativas por densidad."

# 3. Generar splash.png para pantallas completas (compatibilidad)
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

$text = "Creado por Leapcol"

foreach ($t in $targets) {
    $fullPath = Join-Path $projectRoot $t.Path
    $w = $t.W
    $h = $t.H

    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

    $g.Clear([System.Drawing.Color]::FromArgb(255, 255, 255, 255))

    # T más pequeño
    if ($t.IsLand) {
        $iconD = [int]($h * 0.20)
    } else {
        $iconD = [int]($w * 0.18)
        if ($iconD -gt 200) { $iconD = 200 }
        if ($iconD -lt 55) { $iconD = 55 }
    }

    $iconX = [int](($w - $iconD) / 2)
    $iconY = [int](($h - $iconD) / 2 - ($h * 0.02))

    $g.DrawImage($favicon, $iconX, $iconY, $iconD, $iconD)

    $fontSize = [float]($w * 0.030)
    if ($t.IsLand) {
        $fontSize = [float]($h * 0.035)
    }
    if ($fontSize -lt 11) { $fontSize = 11 }
    if ($fontSize -gt 22) { $fontSize = 22 }

    $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $textColor = [System.Drawing.Color]::FromArgb(255, 100, 116, 139)
    $brush = New-Object System.Drawing.SolidBrush($textColor)

    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center

    $footerMargin = [float]($h * 0.065)
    if ($t.IsLand) {
        $footerMargin = [float]($h * 0.075)
    }
    $textY = [float]($h - $footerMargin)

    $rect = New-Object System.Drawing.RectangleF(0, ($textY - 30), $w, 60)
    $g.DrawString($text, $font, $brush, $rect, $format)

    $font.Dispose()
    $brush.Dispose()
    $format.Dispose()

    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
}

$favicon.Dispose()
Write-Host "Todos los recursos splash completados."
