@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

echo ========================================================
echo   TRAIGO - ACTUALIZADOR AUTOMATICO PARA TELEFONO ANDROID
echo ========================================================
echo.

cd /d "%~dp0"

:: 1. Configurar JDK 21 y Android SDK
if exist "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot" (
    set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot"
) else if exist "C:\Users\Carlos Lopez\android-tools\jdk-21.0.12.1+1" (
    set "JAVA_HOME=C:\Users\Carlos Lopez\android-tools\jdk-21.0.12.1+1"
)

if exist "C:\Users\Carlos Lopez\.bubblewrap\android_sdk" (
    set "ANDROID_HOME=C:\Users\Carlos Lopez\.bubblewrap\android_sdk"
    set "ANDROID_SDK_ROOT=C:\Users\Carlos Lopez\.bubblewrap\android_sdk"
) else if exist "C:\Users\Carlos Lopez\AppData\Local\Android\Sdk" (
    set "ANDROID_HOME=C:\Users\Carlos Lopez\AppData\Local\Android\Sdk"
    set "ANDROID_SDK_ROOT=C:\Users\Carlos Lopez\AppData\Local\Android\Sdk"
)

set "PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\platform-tools;%PATH%"

echo [1/4] Compilando aplicacion web (npm run build)...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Fallo la compilacion web ^(npm run build^).
    if not "%~1"=="--no-pause" pause
    exit /b 1
)

echo.
echo [2/4] Sincronizando cambios con Capacitor Android (npx cap sync)...
call npx cap sync android
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Fallo la sincronizacion de Capacitor ^(npx cap sync^).
    if not "%~1"=="--no-pause" pause
    exit /b 1
)

echo.
echo [3/4] Generando APK actualizado con Gradle (assembleDebug)...
pushd android
call gradlew.bat assembleDebug
set "GRADLE_EXIT=%ERRORLEVEL%"
popd
if %GRADLE_EXIT% neq 0 (
    echo.
    echo [ERROR] Fallo la compilacion del APK en Android.
    if not "%~1"=="--no-pause" pause
    exit /b 1
)

echo.
echo [4/4] Detectando telefono conectado por USB e instalando APK...
adb start-server >nul 2>&1
adb devices

echo Esperando dispositivo autorizado (si aparece aviso en el celular, toca "Permitir")...
adb wait-for-device

set "APK_PATH=android\app\build\outputs\apk\debug\app-debug.apk"
adb install -r "%APK_PATH%"
if %ERRORLEVEL% neq 0 (
    echo.
    echo [!] Reintentando instalacion limpia...
    adb uninstall com.traigo.app >nul 2>&1
    adb install -r "%APK_PATH%"
    if !ERRORLEVEL! neq 0 (
        echo.
        echo [ERROR] No se pudo instalar el APK en el telefono. Verifica el cable USB y la Depuracion USB.
        if not "%~1"=="--no-pause" pause
        exit /b 1
    )
)

echo.
echo Reiniciando Traigo en el telefono...
adb shell am force-stop com.traigo.app
adb shell am start -n com.traigo.app/com.traigo.app.MainActivity

echo.
echo ========================================================
echo   [OK] ACTUALIZACION INSTALADA Y ABIERTA EN EL TELEFONO
echo ========================================================
if not "%~1"=="--no-pause" pause
exit /b 0
