@echo off
REM Double-click to start the FruitSketch backend + frontend.
REM Bypasses the PowerShell execution policy, so it works even when
REM "running scripts is disabled on this system".
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-dev.ps1"
pause
