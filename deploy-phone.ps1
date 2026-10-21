$possibleAdb = @(
    "C:\Users\Carlos Lopez\.bubblewrap\android_sdk\platform-tools\adb.exe",
    "C:\Users\Carlos Lopez\android-tools\android-sdk\platform-tools\adb.exe",
    "C:\Users\Carlos Lopez\AppData\Local\Android\Sdk\platform-tools\adb.exe"
)
$adb = "adb"
foreach ($p in $possibleAdb) {
    if (Test-Path $p) {
        $adb = $p
        break
    }
}

$possibleSdk = @(
    "C:\Users\Carlos Lopez\.bubblewrap\android_sdk",
    "C:\Users\Carlos Lopez\android-tools\android-sdk",
    "C:\Users\Carlos Lopez\AppData\Local\Android\Sdk"
)
foreach ($sdk in $possibleSdk) {
    if (Test-Path $sdk) {
        $env:ANDROID_HOME = $sdk
        break
    }
}

$possibleJdk = @(
    "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot",
    "C:\Users\Carlos Lopez\android-tools\jdk-21.0.12.1+1",
    "C:\Program Files\Microsoft\jdk-17.0.20.101-hotspot"
)
foreach ($jdk in $possibleJdk) {
    if (Test-Path $jdk) {
        $env:JAVA_HOME = $jdk
        break
    }
}

$apkPath = "$PSScriptRoot\android\app\build\outputs\apk\debug\app-debug.apk"
if (-not (Test-Path $apkPath)) {
    Write-Host "[!] APK no encontrado en $apkPath. Compilando con JDK en $env:JAVA_HOME..." -ForegroundColor Yellow
    if ($env:JAVA_HOME) {
        $env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;" + $env:Path
    }
    Push-Location "$PSScriptRoot\android"
    .\gradlew.bat assembleDebug
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] Fallo la compilacion con gradlew." -ForegroundColor Red
        Pop-Location
        exit 1
    }
    Pop-Location
}

Write-Host "Comprobando conexion con el celular..." -ForegroundColor Cyan
$devices = & $adb devices

Write-Host $devices

if ($devices -match "unauthorized") {
    Write-Host "`n=======================================================" -ForegroundColor Red
    Write-Host "[!] EL CELULAR ESTA EN MODO 'UNAUTHORIZED'" -ForegroundColor Yellow
    Write-Host "Por favor desbloquea la pantalla de tu telefono Android." -ForegroundColor White
    Write-Host "Te aparecera una ventana que dice:" -ForegroundColor White
    Write-Host "  '¿Permitir depuracion por USB?'" -ForegroundColor Green
    Write-Host "Marca la casilla 'Permitir siempre' y presiona 'Aceptar' o 'Permitir'." -ForegroundColor Yellow
    Write-Host "=======================================================`n" -ForegroundColor Red
    exit 1
}

$hasAuthorizedDevice = $false
foreach ($line in ($devices -split "`r?`n")) {
    if ($line -match "\s+device$") {
        $hasAuthorizedDevice = $true
        break
    }
}

if (-not $hasAuthorizedDevice) {
    Write-Host "[!] No se detecto ningun dispositivo Android conectado y autorizado." -ForegroundColor Red
    exit 1
}

Write-Host "`nInstalando actualizacion en el telefono..." -ForegroundColor Green
$oldErrorAction = $ErrorActionPreference
$ErrorActionPreference = "Continue"

$installOutput = & $adb install -r "$apkPath" 2>&1 | Out-String

if ($installOutput -match "INSTALL_FAILED_UPDATE_INCOMPATIBLE") {
    Write-Host "[!] Firma previa incompatible. Reinstalando limpiamente..." -ForegroundColor Yellow
    & $adb uninstall com.traigo.app | Out-Null
    $installOutput = & $adb install -r "$apkPath" 2>&1 | Out-String
}

$ErrorActionPreference = $oldErrorAction
Write-Host $installOutput

if ($installOutput -match "Success") {
    Write-Host "`n[OK] ¡Instalacion completada con exito!" -ForegroundColor Green
    Write-Host "Abriendo Traigo en el telefono..." -ForegroundColor Cyan
    & $adb shell am start -n com.traigo.app/.MainActivity
} else {
    Write-Host "`n[ERROR] Fallo la instalacion del APK." -ForegroundColor Red
}
