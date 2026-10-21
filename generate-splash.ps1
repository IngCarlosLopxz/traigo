Add-Type -AssemblyName System.Drawing

$projectRoot = "C:\Users\Carlos Lopez\Development\traigo"
$logoPath = Join-Path $projectRoot "public\traigo-logo-transparent.png"
if (-not (Test-Path $logoPath)) {
    Write-Error "No se encontro el logo en $logoPath"
    exit 1
}

$logo = [System.Drawing.Image]::FromFile($logoPath)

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

    # Proporción del logo
    if ($t.IsLand) {
        $logoH = [int]($h * 0.18)
        $logoW = [int]($logoH * ($logo.Width / $logo.Height))
        $logoX = [int](($w - $logoW) / 2)
        $logoY = [int](($h / 2) - $logoH - ($h * 0.06))
    } else {
        $logoW = [int]($w * 0.50)
        if ($logoW -gt 540) { $logoW = 540 }
        $logoH = [int]($logoW * ($logo.Height / $logo.Width))
        $logoX = [int](($w - $logoW) / 2)
        # Situamos el logo justo arriba del centro para que el spinner nativo quede centrado debajo
        $logoY = [int](($h / 2) - $logoH - ($h * 0.04))
    }

    $g.DrawImage($logo, $logoX, $logoY, $logoW, $logoH)

    # Tipografía para el pie de página
    $fontSize = [float]($w * 0.030)
    if ($t.IsLand) {
        $fontSize = [float]($h * 0.035)
    }
    if ($fontSize -lt 11) { $fontSize = 11 }
    if ($fontSize -gt 24) { $fontSize = 24 }

    $fontFamily = "Segoe UI"
    $font = New-Object System.Drawing.Font($fontFamily, $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    # Color sobrio y elegante: slate-500 (#64748b)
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

    Write-Host "Generado: $($t.Path) ($w x $h)"
}

$logo.Dispose()
Write-Host "Todas las imagenes splash actualizadas correctamente."
