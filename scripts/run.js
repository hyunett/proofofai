// 자동 업데이트 실행기: GitHub에 새 버전이 올라오면 받아서 서버를 다시 켜요.
// 브라우저는 새로고침만 하면 돼요. (git으로 받은 폴더에서만 동작)
const { spawn, execSync } = require('node:child_process');
const path = require('node:path');
const root = path.join(__dirname, '..');
const sh = (cmd) => execSync(cmd, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const INTERVAL = Number(process.env.UPDATE_INTERVAL_SEC || 30) * 1000;

let server = null;
function startServer() {
  server = spawn(process.execPath, ['src/server.js'], { cwd: root, stdio: 'inherit' });
  server.on('exit', (code, sig) => { if (!restarting && sig == null) process.exit(code ?? 0); });
}
let restarting = false;
function restart() {
  restarting = true;
  server.once('exit', () => { restarting = false; startServer(); });
  server.kill('SIGTERM');
}

let gitOk = true;
try { sh('git rev-parse --is-inside-work-tree'); } catch { gitOk = false; }

function checkUpdate() {
  try {
    sh('git fetch --quiet');
    const behind = Number(sh('git rev-list --count HEAD..@{u}'));
    if (!behind) return;
    const before = sh('git rev-parse HEAD');
    sh('git pull --ff-only --quiet');
    const changed = sh(`git diff --name-only ${before} HEAD`).split('\n');
    console.log(`\n[업데이트] 새 버전을 받았어요 (${behind}개 변경). 브라우저를 새로고침하세요.`);
    if (changed.some((f) => f === 'package.json' || f === 'package-lock.json')) {
      console.log('[업데이트] 필요한 패키지를 설치해요...');
      execSync('npm install --no-audit --no-fund', { cwd: root, stdio: 'inherit' });
    }
    if (changed.some((f) => f.startsWith('src/') || f === 'package.json')) restart();
  } catch (e) {
    console.log('[업데이트] 확인 실패 (인터넷 연결이나 로컬 수정 확인):', String(e.stderr || e.message).split('\n')[0]);
  }
}

startServer();
if (gitOk) {
  console.log(`[업데이트] ${INTERVAL / 1000}초마다 GitHub의 새 버전을 확인해요.`);
  setInterval(checkUpdate, INTERVAL);
} else {
  console.log('[업데이트] git으로 받은 폴더가 아니라서 자동 업데이트는 꺼져 있어요.');
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { restarting = true; server?.kill('SIGTERM'); setTimeout(() => process.exit(0), 500); });
