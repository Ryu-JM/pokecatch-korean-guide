@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>&1
if %errorlevel%==0 (
  start "PokeCatch Korean Guide - Local Server" cmd /k py -m http.server 8000
) else (
  where python >nul 2>&1
  if errorlevel 1 (
    echo Python 3 was not found.
    echo Install Python 3 from https://www.python.org/downloads/
    pause
    exit /b 1
  )
  start "PokeCatch Korean Guide - Local Server" cmd /k python -m http.server 8000
)

timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:8000/
echo.
echo Keep the server window open while using the guide.
echo To stop the server, press Ctrl+C in the server window.
