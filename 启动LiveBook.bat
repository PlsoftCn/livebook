@echo off
chcp 65001 >nul
title LiveBook 活页课本 - 本地服务
cd /d "%~dp0"

echo ============================================
echo   LiveBook 活页课本
echo   本地地址: http://127.0.0.1:5188
echo   关闭本窗口即停止服务
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 没找到 Node.js，请先安装 Node.js 22.13 或更高版本。
  echo        下载: https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo [首次运行] 正在安装依赖，请稍候...
  call npm install --no-fund --no-audit
  if errorlevel 1 (
    echo [错误] 依赖安装失败，请检查网络。
    pause
    exit /b 1
  )
)

echo [启动] 正在启动服务，稍等几秒浏览器会自动打开...
start "" cmd /c "timeout /t 7 >nul & start http://127.0.0.1:5188/"

call npm run dev

echo.
echo 服务已退出。
pause
