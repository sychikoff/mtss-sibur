@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0live\start.ps1" %*
set "run_status=%errorlevel%"
if not "%run_status%"=="0" pause
exit /b %run_status%
