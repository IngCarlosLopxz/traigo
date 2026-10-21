Add-Type -AssemblyName System.Drawing

$projectRoot = "C:\Users\Carlos Lopez\Development\traigo"
$logoPath = Join-Path $projectRoot "public\traigo-logo-transparent.png"
if (-not (Test-Path $logoPath)) {
    Write-Error "No se encontro el logo en $logoPath"
    exit 1
}

$logo = [System.Drawing.Image]::FromFile($logoPath)
$logoRatio = [double]$logo.Height / [double]$logo.Width

# 1. Generar splash_icon.png para Android 12+ (windowSplashScreenAnimatedIcon)
# Android 12 requiere una imagen cuadrada donde el icono quepa dentro de la máscara circular central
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

    # Fondo transparente para que use windowSplashScreenBackground (#ffffff)
    $g.Clear([System.Drawing.Color]::Transparent)

    # Logo grandecito dentro del círculo seguro de Android 12 (el 72% del ancho)
    $wLogo = [int]($s * 0.72)
    $hLogo = [int]($wLogo * $logoRatio)
    $xLogo = [int](($s - $wLogo) / 2)
    $yLogo = [int](($s - $hLogo) / 2)

    $g.DrawImage($logo, $xLogo, $yLogo, $wLogo, $hLogo)
    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
    Write-Host "Generado icono Android 12: $($item.Path)"
}

# 2. Generar splash.png para pantallas completas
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

    # Fondo blanco nítido
    $g.Clear([System.Drawing.Color]::FromArgb(255, 255, 255, 255))

    # Proporción del logo grandecito y natural (sin estiramiento)
    if ($t.IsLand) {
        $logoH = [int]($h * 0.22)
        $logoW = [int]($logoH / $logoRatio)
        $logoX = [int](($w - $logoW) / 2)
        $logoY = [int](($h / 2) - $logoH - ($h * 0.05))
    } else {
        # Logo grandecito: 68% del ancho de la pantalla (hasta 680px)
        $logoW = [int]($w * 0.68)
        if ($logoW -gt 680) { $logoW = 680 }
        $logoH = [int]($logoW * $logoRatio)
        $logoX = [int](($w - $logoW) / 2)
        $logoY = [int](($h / 2) - ($logoH / 2) - ($h * 0.06))
    }

    $g.DrawImage($logo, $logoX, $logoY, $logoW, $logoH)

    # Tipografía para el pie de página
    $fontSize = [float]($w * 0.032)
    if ($t.IsLand) {
        $fontSize = [float]($h * 0.038)
    }
    if ($fontSize -lt 12) { $fontSize = 12 }
    if ($fontSize -gt 24) { $fontSize = 24 }

    $fontFamily = "Segoe UI"
    $font = New-Object System.Drawing.Font($fontFamily, $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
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

    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
    $font.Dispose()
    $brush.Dispose()
    $format.Dispose()

    Write-Host "Generado splash: $($t.Path) ($w x $h)"
}

$logo.Dispose()
Write-Host "Todos los recursos splash e iconos generados exitosamente."
