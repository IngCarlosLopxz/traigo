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

# 2. Cargar el nuevo logo de Leapcol provisto por el usuario (Desktop/leapcolsplashlogo.png)
$userSplashCapturePath = Join-Path $projectRoot "public\leapcol_logo_cropped.png"
$desktopCapture = "C:\Users\Carlos Lopez\Desktop\leapcolsplashlogo.png"
if (Test-Path $desktopCapture) {
    Copy-Item $desktopCapture (Join-Path $projectRoot "public\leapcolsplashlogo.png") -Force
    $raw = [System.Drawing.Bitmap]::FromFile($desktopCapture)
    # Recorte ajustado al contenido del logo
    $rect = New-Object System.Drawing.Rectangle(24, 13, 250, 80)
    $crop = $raw.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $crop.Save($userSplashCapturePath, [System.Drawing.Imaging.ImageFormat]::Png)
    $raw.Dispose()
    $crop.Dispose()
}

$brandingImg = [System.Drawing.Image]::FromFile($userSplashCapturePath)

# Generar branding.png para Android 12+ (windowSplashScreenBrandingImage) usando el nuevo logo Leapcol
$brandingConfigs = @(
    @{ Path = "android/app/src/main/res/drawable/branding.png"; W = 720; H = 240 },
    @{ Path = "android/app/src/main/res/drawable-port-mdpi/branding.png"; W = 240; H = 80 },
    @{ Path = "android/app/src/main/res/drawable-port-hdpi/branding.png"; W = 360; H = 120 },
    @{ Path = "android/app/src/main/res/drawable-port-xhdpi/branding.png"; W = 480; H = 160 },
    @{ Path = "android/app/src/main/res/drawable-port-xxhdpi/branding.png"; W = 720; H = 240 },
    @{ Path = "android/app/src/main/res/drawable-port-xxxhdpi/branding.png"; W = 960; H = 320 },
    @{ Path = "android/app/src/main/res/drawable-land-mdpi/branding.png"; W = 240; H = 80 },
    @{ Path = "android/app/src/main/res/drawable-land-hdpi/branding.png"; W = 360; H = 120 },
    @{ Path = "android/app/src/main/res/drawable-land-xhdpi/branding.png"; W = 480; H = 160 },
    @{ Path = "android/app/src/main/res/drawable-land-xxhdpi/branding.png"; W = 720; H = 240 },
    @{ Path = "android/app/src/main/res/drawable-land-xxxhdpi/branding.png"; W = 960; H = 320 }
)

foreach ($b in $brandingConfigs) {
    $fullPath = Join-Path $projectRoot $b.Path
    $bw = $b.W
    $bh = $b.H
    $bmp = New-Object System.Drawing.Bitmap($bw, $bh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

    $g.Clear([System.Drawing.Color]::FromArgb(255, 255, 255, 255))

    # Descomprimir hacia los lados: aprovechar el 92% del ancho y expandir horizontalmente
    $aspectRatio = ($brandingImg.Width / [float]$brandingImg.Height) * 1.12
    $drawW = [int]($bw * 0.92)
    $drawH = [int]($drawW / $aspectRatio)
    if ($drawH -gt ($bh * 0.82)) {
        $drawH = [int]($bh * 0.82)
        $drawW = [int]($drawH * $aspectRatio)
    }

    $drawX = [int](($bw - $drawW) / 2)
    $drawY = [int](($bh - $drawH) / 2)

    $g.DrawImage($brandingImg, $drawX, $drawY, $drawW, $drawH)

    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
}
Write-Host "branding.png generados correctamente a partir del nuevo logo leapcolsplashlogo.png."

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

foreach ($t in $targets) {
    $fullPath = Join-Path $projectRoot $t.Path
    $w = $t.W
    $h = $t.H

    $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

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

    # Ubicar la captura del usuario en la parte inferior del splash con amplitud horizontal amplia
    if ($t.IsLand) {
        $drawW = [int]($h * 0.45)
    } else {
        $drawW = [int]($w * 0.54)
    }
    $aspectRatio = ($brandingImg.Width / [float]$brandingImg.Height) * 1.12
    $drawH = [int]($drawW / $aspectRatio)
    $drawX = [int](($w - $drawW) / 2)
    $footerMargin = [float]($h * 0.065)
    $drawY = [int]($h - $footerMargin - ($drawH / 2))

    $g.DrawImage($brandingImg, $drawX, $drawY, $drawW, $drawH)

    $bmp.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)

    $g.Dispose()
    $bmp.Dispose()
}

$brandingImg.Dispose()
$favicon.Dispose()
Write-Host "Todos los recursos splash completados con la captura exacta del usuario."
