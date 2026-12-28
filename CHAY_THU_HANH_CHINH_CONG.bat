@echo off
title Chay thu Tro ly Hanh chinh cong AI
cd /d "%~dp0"
if not exist "node_modules" (
  echo Dang cai goi lan dau...
  call npm install
)
echo Dang mo web chay thu tren may tinh...
call npm run dev
pause
