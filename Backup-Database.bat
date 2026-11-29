@echo off
REM Saves a full backup of the ClinicDesk database into the "backups" folder.
setlocal
set PGPASSWORD=postgres
set PGDUMP=
for /d %%V in ("C:\Program Files\PostgreSQL\*") do if exist "%%V\bin\pg_dump.exe" set "PGDUMP=%%V\bin\pg_dump.exe"
if "%PGDUMP%"=="" ( echo pg_dump.exe not found. Is PostgreSQL installed? & pause & exit /b 1 )
if not exist "%~dp0backups" mkdir "%~dp0backups"
for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HHmm"') do set STAMP=%%I
"%PGDUMP%" -h localhost -U postgres -F c -f "%~dp0backups\clinicdesk_%STAMP%.backup" clinicdesk
if errorlevel 1 ( echo Backup FAILED. Check the password in this file. ) else ( echo Backup saved to backups\clinicdesk_%STAMP%.backup )
pause
