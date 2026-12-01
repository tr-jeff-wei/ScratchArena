@echo off
setlocal

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0configure_deploy_conf.ps1" -Mode Erase
if errorlevel 1 (
    echo Failed to erase deployment settings.
    pause
    exit /b 1
)

echo Verify the changes with git diff before committing.
pause
