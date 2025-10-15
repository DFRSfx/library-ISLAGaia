@echo off
title ISLA Gaia Library - Stop Servers
echo.
echo ===============================================
echo   Stopping ISLA Gaia Servers...
echo ===============================================
echo.

:: Find and kill processes on port 3000 (Backend)
echo [1/2] Stopping Backend (port 3000)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
    echo Killing process %%a
    taskkill /PID %%a /F >nul 2>&1
)
echo Backend stopped!
echo.

:: Find and kill processes on port 5173 (Frontend)
echo [2/2] Stopping Frontend (port 5173)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    echo Killing process %%a
    taskkill /PID %%a /F >nul 2>&1
)
echo Frontend stopped!
echo.

echo ===============================================
echo   All servers stopped successfully!
echo ===============================================
echo.
pause
