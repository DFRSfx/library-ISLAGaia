@echo off
REM Install ISLA Gaia Backend as Windows Service using PM2
echo Installing PM2 globally...
npm install -g pm2
npm install -g pm2-windows-service

echo Installing PM2 as Windows Service...
pm2-service-install -n "PM2"

echo Starting ISLA Gaia Backend with PM2...
cd /d "%~dp0"
pm2 start server.js --name "isla-gaia-backend"
pm2 save
pm2 startup

echo Backend service installed successfully!
echo The service will start automatically with Windows.
pause