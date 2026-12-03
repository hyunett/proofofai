#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js가 없어요. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행해 주세요."; read; exit 1; }
[ -d .git ] && command -v git >/dev/null && git pull --ff-only
[ -d node_modules ] || { echo "처음 실행이라 필요한 파일을 설치해요..."; npm install || { read; exit 1; }; }
[ -f data/proofofai.db ] || npm run seed:demo
echo "서버를 켭니다. 이 창을 닫으면 사이트도 꺼져요."
(sleep 2; open http://localhost:3000) &
npm run start:auto
