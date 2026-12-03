@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js가 없어요. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행해 주세요. & pause & exit /b)
if exist .git (
  where git >nul 2>nul && (echo 최신 버전을 받는 중... & git pull --ff-only)
)
if not exist node_modules (echo 처음 실행이라 필요한 파일을 설치해요... & call npm install || (pause & exit /b))
call npm install --no-audit --no-fund >nul 2>nul
if not exist data\proofofai.db (call npm run seed:demo)
echo.
echo 서버를 켭니다. 이 창을 닫으면 사이트도 꺼져요.
start "" http://localhost:3000
call npm run start:auto
pause
