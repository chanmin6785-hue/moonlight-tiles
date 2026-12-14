@echo off
setlocal
chcp 65001 >nul
title Moonlight Tiles - Multiplayer
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is required on the host computer. https://nodejs.org/
  pause
  exit /b 1
)
set "PORT=41837"
node.exe "%~dp0MoonlightServer\host.cjs" --lan --open
if errorlevel 1 pause
endlocal
