@echo off
setlocal
title Installazione MailCripty
set "DEST=%LOCALAPPDATA%\Programs\MailCripty"
set "SRC=%~dp0app"

echo.
echo ==========================================
echo   MailCripty - Installazione
echo ==========================================
echo.
echo Cartella di installazione:
echo   %DEST%
echo.

rem --- Scelte di installazione (premi INVIO per il valore predefinito: Si) ---
set "OPT_STARTMENU=S"
set "OPT_DESKTOP=S"
set "OPT_AUTOSTART=S"

set /p "IN=Aggiungere al menu Programmi? [S/n]: "
if /i "%IN%"=="n" set "OPT_STARTMENU=N"
if /i "%IN%"=="no" set "OPT_STARTMENU=N"

set /p "IN=Aggiungere l'icona sul Desktop? [S/n]: "
if /i "%IN%"=="n" set "OPT_DESKTOP=N"
if /i "%IN%"=="no" set "OPT_DESKTOP=N"

set /p "IN=Avviare MailCripty automaticamente con Windows? [S/n]: "
if /i "%IN%"=="n" set "OPT_AUTOSTART=N"
if /i "%IN%"=="no" set "OPT_AUTOSTART=N"

echo.
pause

if exist "%DEST%" (
  echo Rimozione versione precedente...
  taskkill /IM MailCripty.exe /F >nul 2>&1
  rmdir /S /Q "%DEST%" >nul 2>&1
)

echo Copia dei file in corso...
mkdir "%DEST%" >nul 2>&1
xcopy "%SRC%\*" "%DEST%\" /E /I /Q /Y >nul
if errorlevel 1 (
  echo.
  echo ERRORE durante la copia dei file.
  pause
  exit /b 1
)

copy /Y "%~dp0Disinstalla-MailCripty.bat" "%DEST%\Disinstalla-MailCripty.bat" >nul

if "%OPT_STARTMENU%"=="S" (
  echo Creazione collegamento nel Menu Start...
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$w=New-Object -ComObject WScript.Shell;" ^
    "$sm=Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\MailCripty.lnk';" ^
    "$s=$w.CreateShortcut($sm); $s.TargetPath='%DEST%\MailCripty.exe'; $s.WorkingDirectory='%DEST%'; $s.IconLocation='%DEST%\MailCripty.exe,0'; $s.Description='MailCripty - Posta cifrata end-to-end'; $s.Save();"
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Remove-Item (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\MailCripty.lnk') -ErrorAction SilentlyContinue"
)

if "%OPT_DESKTOP%"=="S" (
  echo Creazione icona sul Desktop...
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$w=New-Object -ComObject WScript.Shell;" ^
    "$d=Join-Path ([Environment]::GetFolderPath('Desktop')) 'MailCripty.lnk';" ^
    "$s2=$w.CreateShortcut($d); $s2.TargetPath='%DEST%\MailCripty.exe'; $s2.WorkingDirectory='%DEST%'; $s2.IconLocation='%DEST%\MailCripty.exe,0'; $s2.Description='MailCripty - Posta cifrata end-to-end'; $s2.Save();"
) else (
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'MailCripty.lnk') -ErrorAction SilentlyContinue"
)

if "%OPT_AUTOSTART%"=="S" (
  echo Attivazione avvio automatico con Windows...
  reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v MailCripty /t REG_SZ /d "\"%DEST%\MailCripty.exe\"" /f >nul
) else (
  reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v MailCripty /f >nul 2>&1
)

echo Registrazione in "App installate"...
set "KEY=HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\MailCripty"
reg add "%KEY%" /v DisplayName /t REG_SZ /d "MailCripty (Email cifrata E2EE)" /f >nul
reg add "%KEY%" /v DisplayVersion /t REG_SZ /d "1.0.2" /f >nul
reg add "%KEY%" /v Publisher /t REG_SZ /d "MailCripty" /f >nul
reg add "%KEY%" /v DisplayIcon /t REG_SZ /d "%DEST%\MailCripty.exe" /f >nul
reg add "%KEY%" /v InstallLocation /t REG_SZ /d "%DEST%" /f >nul
reg add "%KEY%" /v UninstallString /t REG_SZ /d "\"%DEST%\Disinstalla-MailCripty.bat\"" /f >nul
reg add "%KEY%" /v NoModify /t REG_DWORD /d 1 /f >nul
reg add "%KEY%" /v NoRepair /t REG_DWORD /d 1 /f >nul

echo.
echo ==========================================
echo   Installazione completata!
echo   Menu Start: %OPT_STARTMENU% ^| Desktop: %OPT_DESKTOP% ^| Avvio automatico: %OPT_AUTOSTART%
echo ==========================================
echo.
choice /C SN /M "Avviare MailCripty adesso? (S/N)"
if errorlevel 2 goto :end
start "" "%DEST%\MailCripty.exe"
:end
endlocal
