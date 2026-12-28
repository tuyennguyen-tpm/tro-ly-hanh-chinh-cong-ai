@echo off
title Day Tro ly Hanh chinh cong AI len GitHub
cd /d "%~dp0"
if not exist ".git" goto :nogit

echo [1/3] Dang gom thay doi moi nhat...
git add -A
echo [2/3] Dang luu phien ban moi...
git commit -m "Update Tro ly Hanh chinh cong AI"
echo [3/3] Dang day len GitHub...
git push -u origin main
if errorlevel 1 goto :fail

echo.
echo [THANH CONG] Da day len GitHub! Cho Vercel cap nhat ~30-40 giay.
pause
exit /b 0

:nogit
echo [CHAN AN TOAN] Thu muc nay chua co kho Git rieng!
echo Dung lai de KHONG day nham vao repo quanlydancu-tpmd.
pause
exit /b 1

:fail
echo.
echo [LOI] Chua day duoc len GitHub!
echo Kiem tra mang va repo tro-ly-hanh-chinh-cong-ai tren GitHub.
pause
exit /b 1
