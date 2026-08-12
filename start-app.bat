@echo off
title FrameEx Application Launcher
echo ===================================================
echo            Starting FrameEx Desktop App            
echo ===================================================
echo.

:: Check if frontend dist exists, if not build it
if not exist "frontend\dist\index.html" (
    echo Building application assets...
    call npm run build
)

echo Opening browser at http://localhost:5000...
start "" "http://localhost:5000"

echo.
echo Server is running! Keep this window open while using FrameEx.
echo Press Ctrl + C to close the app.
echo ===================================================
echo.

call node backend/src/server.js
pause
