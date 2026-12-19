@echo off
chcp 65001 >nul
setlocal
set "BASE=%~dp0"
set "BLEND=%BASE%blender\sdfmu-campus-with-trees.blend"
if not exist "%BLEND%" (
  echo [ERROR] Model file not found: %BLEND%
  echo Please extract the full handoff zip first.
  pause
  exit /b 1
)

set "BLENDER="
if exist "%TEMP%\dsh-blender-4.2.3\blender-4.2.3-windows-x64\blender.exe" set "BLENDER=%TEMP%\dsh-blender-4.2.3\blender-4.2.3-windows-x64\blender.exe"
if not defined BLENDER if exist "%ProgramFiles%\Blender Foundation\Blender 4.2\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\Blender 4.2\blender.exe"
if not defined BLENDER if exist "%ProgramFiles%\Blender Foundation\Blender 4.3\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\Blender 4.3\blender.exe"
if not defined BLENDER if exist "%ProgramFiles%\Blender Foundation\Blender 4.4\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\Blender 4.4\blender.exe"
if not defined BLENDER if exist "%ProgramFiles%\Blender Foundation\Blender 4.5\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\Blender 4.5\blender.exe"
if not defined BLENDER if exist "%ProgramFiles%\Blender Foundation\Blender 5.0\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\Blender 5.0\blender.exe"

if not defined BLENDER (
  echo [ERROR] Blender was not found on this computer.
  echo.
  echo 1. Download and install Blender 4.2 LTS or newer:
  echo    https://www.blender.org/download/
  echo 2. Then open this file again, or use File - Open in Blender:
  echo    %BLEND%
  echo.
  echo Blender is free and available for Windows / macOS / Linux.
  pause
  exit /b 1
)

echo Opening campus model with Blender...
start "" "%BLENDER%" "%BLEND%"
exit /b 0
