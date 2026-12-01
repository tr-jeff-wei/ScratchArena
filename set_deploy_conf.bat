@echo off
setlocal

echo Enter the Google Sheet ID and deployed Apps Script web app URL.
set /p "SA_SPREADSHEET_ID=Spreadsheet ID: "
set /p "SA_APPS_SCRIPT_URL=Apps Script URL ending in /exec: "

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0configure_deploy_conf.ps1" -Mode Set
if errorlevel 1 (
    echo Failed to update deployment settings.
    pause
    exit /b 1
)

echo Run erase_conf.bat before committing or publishing the repository.
pause
