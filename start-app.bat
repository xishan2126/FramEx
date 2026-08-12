@echo off
title FrameEx Application Launcher
echo ===================================================
echo            Starting FrameEx Desktop App            
echo ===================================================
echo.

:: 1. Terminate any previous instance running on port 5000
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000 2^>nul') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: 2. Ensure frontend static build exists
if not exist "frontend\dist\index.html" (
    echo Building application assets...
    call npm run build
)

echo Opening browser at http://localhost:5000...
start "" "http://localhost:5000"

echo.
echo ===================================================
echo   🚀 FrameEx Server is Running!
echo   Keep this window open while using the app.
echo   Press Ctrl + C to close.
echo ===================================================
echo.

call node backend/src/server.js
pause
