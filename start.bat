@echo off
title Start Server and React App

echo Starting backend server...
cd isla-gaia-backend
start cmd /k "npm run dev"
cd ..

echo Starting React frontend...
cd isla-gaia-frontend
start cmd /k "npm run dev"
cd ..

echo Both server and frontend are starting...
pause
