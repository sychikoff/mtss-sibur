@echo off
setlocal
pushd "%~dp0" || exit /b 1
where py >nul 2>nul
if errorlevel 1 goto python
py -3 -B verify.py
goto done
:python
python -B verify.py
:done
set "run_status=%errorlevel%"
popd
echo.
if not "%run_status%"=="0" echo Check failed. See the message above. Python 3.10 or later is required.
pause
exit /b %run_status%
