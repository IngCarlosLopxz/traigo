Add-Type -AssemblyName System.Drawing

$logoPath = "C:\Users\Carlos Lopez\traigo\src\assets\traigo-logo-transparent.png"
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

# Usamos [char]0x00A9 para el símbolo © sin problemas de codificación UTF-8
$copyrightChar = [char]0x00A9
$text = "Creado por Leapcol $copyrightChar · 2026 Todos los derechos reservados."

foreach ($t in $targets) {
    $fullPath = Join-Path "C:\Users\Carlos Lopez\traigo" $t.Path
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
        $logoH = [int]($h * 0.22)
        $logoW = [int]($logoH * ($logo.Width / $logo.Height))
    } else {
        $logoW = [int]($w * 0.52)
        if ($logoW -gt 580) { $logoW = 580 }
        $logoH = [int]($logoW * ($logo.Height / $logo.Width))
    }

    $logoX = [int](($w - $logoW) / 2)
    $logoY = [int](($h - $logoH) / 2 - ($h * 0.025))

    $g.DrawImage($logo, $logoX, $logoY, $logoW, $logoH)

    # Tipografía moderna Segoe UI / Arial
    $fontSize = [float]($w * 0.028)
    if ($t.IsLand) {
        $fontSize = [float]($h * 0.033)
    }
    if ($fontSize -lt 10) { $fontSize = 10 }
    if ($fontSize -gt 26) { $fontSize = 26 }

    $fontFamily = "Segoe UI"
    $font = New-Object System.Drawing.Font($fontFamily, $fontSize, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    # Color sobrio y elegante: slate-500 (#64748b)
    $textColor = [System.Drawing.Color]::FromArgb(255, 100, 116, 139)
    $brush = New-Object System.Drawing.SolidBrush($textColor)

    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center

    $footerMargin = [float]($h * 0.075)
    if ($t.IsLand) {
        $footerMargin = [float]($h * 0.085)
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
