@echo off
title ClinicDesk server - keep this window open
cd /d "%~dp0app"
echo Starting ClinicDesk... Keep this window open while using the app.
start "" cmd /c "timeout /t 4 >nul & start http://localhost:5080"
dotnet ClinicDesk.Api.dll
echo.
echo ClinicDesk stopped. If you saw an error above, check README.txt (Troubleshooting).
pause
