@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 music_controller.py
) else (
  python music_controller.py
)
pause
