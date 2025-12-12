@echo off
title Barcode Label App

echo ========================================
echo   Barcode Label App - Installer
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed!
    echo.
    echo Please install Python from: https://www.python.org/downloads/
    echo Make sure to check "Add Python to PATH" during installation.
    echo.
    pause
    exit /b 1
)

REM Create or use virtual environment
set VENV_DIR=env

if exist "%VENV_DIR%\Scripts\activate.bat" (
    echo [1/3] Using existing virtual environment...
) else (
    echo [1/3] Creating virtual environment...
    python -m venv "%VENV_DIR%"
)

REM Activate virtual environment
call "%VENV_DIR%\Scripts\activate.bat"

echo [2/3] Installing Python dependencies...
pip install --quiet flask flask-cors pillow reportlab pywin32

echo [3/3] Starting server...
echo.
echo ========================================
echo   App running at: http://localhost:5001
echo   Press Ctrl+C to stop
echo ========================================
echo.

REM Run the print server
python print_server.py

pause
