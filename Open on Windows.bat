@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 serve.py --open
  goto done
)
python --version >nul 2>nul
if not errorlevel 1 (
  python serve.py --open
  goto done
)
echo Python 3 is needed. Install it from https://www.python.org/downloads/ and open this file again.
:done
pause
