@echo off
echo Starting SARMS - Student Academic Record Management System
echo.

echo [1/2] Starting Backend (port 5000)...
start "SARMS Backend" cmd /k "cd /d %~dp0backend && npm run dev"

timeout /t 2 /nobreak >nul

echo [2/2] Starting Frontend (port 5173)...
start "SARMS Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both servers starting...
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:5173
echo.
pause
