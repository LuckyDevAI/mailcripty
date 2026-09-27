@echo off
setlocal
title Disinstallazione MailCripty
set "DEST=%LOCALAPPDATA%\Programs\MailCripty"

echo.
echo Disinstallazione di MailCripty...
choice /C SN /M "Confermi la rimozione? (S/N)"
if errorlevel 2 exit /b 0

taskkill /IM MailCripty.exe /F >nul 2>&1

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Remove-Item (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\MailCripty.lnk') -ErrorAction SilentlyContinue;" ^
  "Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'MailCripty.lnk') -ErrorAction SilentlyContinue"

reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\MailCripty" /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" /v MailCripty /f >nul 2>&1

start "" cmd /c "timeout /t 2 >nul & rmdir /S /Q ""%DEST%"""
echo Fatto. MailCripty e' stato rimosso.
timeout /t 3 >nul
endlocal
