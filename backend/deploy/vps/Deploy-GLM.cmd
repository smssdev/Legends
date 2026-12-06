@echo off
rem Double-click: the latest restructure/app-website from GitHub to our server (deploy.ps1 says what it does, step by step).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0deploy.ps1" %*
echo.
pause
