@echo off
title Day Tro ly Hanh chinh cong AI len GitHub -> Vercel
cd /d "%~dp0"
if not exist ".git" (
  echo [CHAN AN TOAN] Thu muc nay chua co kho Git rieng (.git)!
  echo Dung lai de KHONG day nham vao repo quanlydancu-tpmd.
  echo Hay tao repo GitHub rieng cho tro-ly-hanh-chinh-cong-ai va chay git init truoc.
  pause
  exit /b 1
)
git add -A
git commit -m "Update Tro ly Hanh chinh cong AI"
git push origin main
echo.
echo Da day len GitHub! Cho Vercel cap nhat trong ~30-40 giay.
pause
