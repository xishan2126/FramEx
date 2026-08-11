@echo off
title FrameEx - Reference Frame Extractor
echo ===================================================
echo            Starting FrameEx Desktop App            
echo ===================================================
echo.
echo Launching server at http://localhost:5000...
echo.

:: Ensure frontend build exists
if not exist "frontend\dist\index.html" (
    echo Building frontend...
    call npm run build
)

:: Auto-open default web browser to localhost:5000 after 2 seconds
start "" "http://localhost:5000"

:: Start Node.js server
call npm start
