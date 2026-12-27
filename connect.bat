@echo off
title 퓨얼셀팀 홈페이지 자동 배포 연결
setlocal
set "D=%TEMP%\fuelcell-connect"
echo.
echo  ============================================
echo    퓨얼셀팀 홈페이지 자동 배포 연결
echo  ============================================
echo.
where node >nul 2>nul
if errorlevel 1 goto nonode
if exist "%D%" rmdir /s /q "%D%"
mkdir "%D%"
cd /d "%D%"

echo  [1/4] Apps Script API 켜기
echo        지금 열리는 화면에서 "Google Apps Script API"를 [사용]으로 바꿔 주세요.
start "" "https://script.google.com/home/usersettings"
echo        바꾸셨으면 아무 키나 누르세요.
pause >nul
echo.

echo  [2/4] Apps Script 주소 넣기
echo        구글 시트 - 확장 프로그램 - Apps Script 를 열고
echo        인터넷 창 맨 위 주소를 전부 복사해서 여기에 붙여넣은 뒤 Enter 를 누르세요.
echo        (붙여넣기: 마우스 오른쪽 버튼)
:ask
set "SURL="
set /p "SURL=       주소: "
node -e "const m=(process.env.SURL||'').match(/projects\/([\w-]{30,})/);if(m===null)process.exit(1);const f=require('fs');f.writeFileSync('.clasp.json',JSON.stringify({scriptId:m[1]}));const g='https://www.googleapis.com/auth/script.';f.writeFileSync('appsscript.json',JSON.stringify({oauthScopes:[g+'projects',g+'deployments']}))"
if errorlevel 1 (
  echo        주소가 맞지 않습니다. projects 가 들어 있는 주소를 다시 붙여넣어 주세요.
  goto ask
)
echo.

echo  [3/4] 구글 로그인
echo        잠시 뒤 구글 화면이 열립니다. 시트를 만든 계정을 고르고 [허용]을 누르세요.
echo        항목 앞에 네모칸이 있으면 모두 체크하세요. (처음에는 1~2분 걸릴 수 있습니다)
echo.
call npx -y @google/clasp@3.4.1 --auth "%D%\auth.json" login --use-project-scopes
if not exist "%D%\auth.json" goto fail
node -e "const f=require('fs');const a=JSON.parse(f.readFileSync('auth.json','utf8'));if(JSON.stringify(a).indexOf('refresh_token')<0)process.exit(1);f.writeFileSync('key.txt',JSON.stringify({scriptId:JSON.parse(f.readFileSync('.clasp.json','utf8')).scriptId,auth:a}))"
if errorlevel 1 goto fail
clip < key.txt
echo.

echo  [4/4] 비밀 보관함에 넣기
echo        열쇠가 복사되었습니다. 지금 열리는 GitHub 화면에서
echo          Name   칸:  APPS_SCRIPT_KEY
echo          Secret 칸:  Ctrl + V
echo        를 넣고 [Add secret]을 누르세요.
echo        ** 복사된 열쇠는 카톡이나 채팅에 절대 붙여넣지 마세요 **
start "" "https://github.com/iksan-fuelcell/iksan-fuelcell.github.io/settings/secrets/actions/new"
echo.
echo        [Add secret]까지 누르셨으면 아무 키나 누르세요.
pause >nul
echo. | clip
cd /d "%TEMP%"
rmdir /s /q "%D%"
echo.
echo  끝났습니다. 이 컴퓨터에 만든 열쇠 파일은 지웠습니다.
echo  클로드에게 "연결했어"라고 알려 주세요.
echo.
pause
exit /b 0

:nonode
echo  먼저 Node.js 를 설치해야 합니다.
echo  지금 열리는 화면에서 윈도우용 설치 파일(.msi)을 받아 설치한 뒤
echo  이 파일을 다시 실행해 주세요.
start "" "https://nodejs.org/ko/download"
echo.
pause
exit /b 1

:fail
cd /d "%TEMP%"
rmdir /s /q "%D%"
echo.
echo  연결하지 못했습니다. 이 화면을 사진으로 찍어 클로드에게 보내 주세요.
echo.
pause
exit /b 1
