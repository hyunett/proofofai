@echo off
chcp 65001 >nul
cd /d "%~dp0"
where cloudflared >nul 2>nul || (
  echo cloudflared가 없어서 설치해요. 설치 후 이 파일을 다시 실행해 주세요.
  winget install --id Cloudflare.cloudflared -e --source winget
  pause & exit /b
)
if not exist node_modules (call npm install || (pause & exit /b))
if not exist .env (echo TEACHER_CODE=PROOF-TEACHER> .env)
echo.
echo [1] 서버 창을 따로 열어요. 두 창 모두 닫지 마세요.
start "Proof of AI 서버" cmd /k npm run start:auto
timeout /t 4 >nul
echo [2] 인터넷 주소를 만드는 중... 아래에 나오는 https://....trycloudflare.com 주소를 학생들에게 알려 주세요.
echo     이 창을 닫으면 주소가 사라지고, 다시 켜면 주소가 바뀌어요.
echo.
cloudflared tunnel --url http://localhost:3000
pause
