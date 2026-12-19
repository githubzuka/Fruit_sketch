@echo off
REM Starts the FruitSketch Flask backend on http://localhost:5000
REM Double-click this file, or run it from a terminal:  start-backend.bat
cd /d "%~dp0image_upload_project"

if exist "venv\Scripts\python.exe" (
    echo Starting FruitSketch backend with the project virtualenv...
    "venv\Scripts\python.exe" app.py
) else (
    echo venv not found - using the system Python...
    python app.py
)

echo.
echo Backend stopped. If it printed an error above, fix it and run again.
pause
