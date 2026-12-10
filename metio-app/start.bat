@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

rem Портативный Node.js из этого окружения (если установлен)
set "NODE_DIR=C:\Users\Honor\Downloads\metio\.tools\node-v26.13.1-win-x64"
if exist "%NODE_DIR%\node.exe" set "PATH=%NODE_DIR%;%PATH%"

where node >nul 2>nul
if errorlevel 1 (
  echo [ОШИБКА] Node.js не найден. Установите Node.js 22+ или поправьте NODE_DIR в start.bat.
  goto :error
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [ОШИБКА] npm не найден рядом с Node.js.
  goto :error
)

rem Проверяем, не запущен ли уже dev-сервер
set "API_BUSY="
set "WEB_BUSY="

netstat -ano | findstr /C:":3000 " | findstr /C:"LISTENING" >nul 2>nul
if not errorlevel 1 set "API_BUSY=1"

netstat -ano | findstr /C:":5173 " | findstr /C:"LISTENING" >nul 2>nul
if not errorlevel 1 set "WEB_BUSY=1"

if defined WEB_BUSY (
  echo.
  echo [i] Порт 5173 уже занят. Если это Metio — открываю http://localhost:5173
  start "" http://localhost:5173
  echo.
  echo Если страница не открывается, остановите старый процесс:
  echo   netstat -ano ^| findstr :5173
  echo   taskkill /F /T /PID ^<PID^>
  echo.
  pause
  exit /b 0
)

if not exist "node_modules" (
  echo [1/3] Установка зависимостей...
  call npm.cmd install
  if errorlevel 1 goto :error
) else (
  echo [1/3] Зависимости уже установлены.
)

if not exist "apps\api\.env" (
  echo [2/3] Создание apps\api\.env из .env.example...
  copy "apps\api\.env.example" "apps\api\.env" >nul
) else (
  echo [2/3] Файл apps\api\.env уже существует.
)

echo [3/3] Применение миграций SQLite...
call npm.cmd run db:deploy
if errorlevel 1 (
  echo [ОШИБКА] Не удалось применить миграции.
  goto :error
)

if defined API_BUSY (
  echo.
  echo [i] API уже работает на http://localhost:3000 — запускаю только web.
  call npm.cmd run build --workspace @metio/shared
  if errorlevel 1 goto :error
  set "RUN_CMD=dev:web"
) else (
  set "RUN_CMD=dev"
)

echo.
echo ============================================================
echo  Metio запускается
echo  Web: http://localhost:5173
echo  API: http://localhost:3000/api/health
echo  Остановка: Ctrl+C
echo ============================================================
echo.

call npm.cmd run %RUN_CMD%
set "EXITCODE=%errorlevel%"

echo.
echo Metio остановлен ^(код %EXITCODE%^).
pause
exit /b %EXITCODE%

:error
echo.
echo [ОШИБКА] Запуск прерван. Смотрите вывод выше.
pause
exit /b 1
