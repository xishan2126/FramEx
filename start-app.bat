@echo off
title FrameEx Launcher
echo ===================================================
echo            Starting FrameEx Desktop App            
echo ===================================================
echo.

:: 1. Check for compiled electron app in win-unpacked
if exist "dist_electron\win-unpacked\electron.exe" (
    echo Launching Native Desktop App...
    start "" "dist_electron\win-unpacked\electron.exe"
    exit /b
)

if exist "dist_electron\win-unpacked\FrameEx.exe" (
    echo Launching Native Desktop App...
    start "" "dist_electron\win-unpacked\FrameEx.exe"
    exit /b
)

:: 2. Fallback: Launch local Node web server & open browser
echo Starting local web server at http://localhost:5000...
echo.
start "" "http://localhost:5000"
call npm start
pause
