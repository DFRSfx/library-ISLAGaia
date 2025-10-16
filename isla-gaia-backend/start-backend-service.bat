@echo off
REM Start ISLA Gaia Backend as Windows Service
cd /d "%~dp0"
echo Starting ISLA Gaia Backend...
npm start
pause