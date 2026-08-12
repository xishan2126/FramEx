@echo off
title FrameEx Launcher
echo ===================================================
echo            Starting FrameEx Desktop App            
echo ===================================================
echo.

:: 1. Try launching Electron App if dist_electron exists
if exist "dist_electron\win-unpacked\FrameEx.exe" (
    echo Launching Native Desktop App...
    start "" "dist_electron\win-unpacked\FrameEx.exe"
    exit /b
)

:: 2. Fallback: Launch Node backend & Browser
echo Starting local web server at http://localhost:5000...
echo.
start "" "http://localhost:5000"
call npm start
pause
