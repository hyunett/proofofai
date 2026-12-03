// 시선 추적: MediaPipe Face Landmarker를 브라우저 안에서만 돌려요. 영상은 서버로 보내지 않아요.
// 상태: o 화면을 봄 · a 옆으로 벗어남 · d 아래를 봄(책상·휴대폰) · n 얼굴이 안 보임
export async function createGazeTracker(video, { onState } = {}) {
  const { FaceLandmarker, FilesetResolver } = await import('/vendor/mediapipe/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
  const make = (delegate) => FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: '/vendor/models/face_landmarker.task', delegate },
    runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true,
  });
  const landmarker = await make('GPU').catch(() => make('CPU'));

  let state = 'n', timer = null, lastTs = -1;
  let win = null; // 지금 재고 있는 답변 구간

  function classify(res) {
    const lm = res.faceLandmarks?.[0];
    if (!lm) return 'n';
    const bs = Object.fromEntries((res.faceBlendshapes?.[0]?.categories || []).map((c) => [c.categoryName, c.score]));
    // 고개 방향: 코끝이 얼굴 양 끝 사이 어디에 있는지 (좌우), 눈과 턱 사이 어디에 있는지 (위아래)
    const L = lm[234], R = lm[454], nose = lm[1], chin = lm[152];
    const eyeY = (lm[33].y + lm[263].y) / 2;
    const yaw = (nose.x - L.x) / ((R.x - L.x) || 1e-6);
    const pitch = (nose.y - eyeY) / ((chin.y - eyeY) || 1e-6);
    // 눈동자 방향 (블렌드셰이프)
    const down = ((bs.eyeLookDownLeft || 0) + (bs.eyeLookDownRight || 0)) / 2;
    const side = Math.max((bs.eyeLookOutLeft || 0) + (bs.eyeLookInRight || 0), (bs.eyeLookInLeft || 0) + (bs.eyeLookOutRight || 0)) / 2;
    if (pitch > 0.62 || down > 0.55) return 'd';
    if (yaw < 0.28 || yaw > 0.72 || side > 0.6) return 'a';
    return 'o';
  }

  function tick() {
    if (video.readyState >= 2) {
      const ts = performance.now();
      if (ts > lastTs) {
        lastTs = ts;
        try { state = classify(landmarker.detectForVideo(video, ts)); } catch { /* 프레임 건너뛰기 */ }
      }
    }
    if (win) {
      win.counts[state]++;
      win.samples++;
      if (state === 'o') win.run = 0; else { win.run += 200; win.longest = Math.max(win.longest, win.run); }
      if (win.samples % 2 === 0) win.timeline += state; // 0.4초마다 한 글자
    }
    onState?.(state);
  }

  return {
    start() { if (!timer) timer = setInterval(tick, 200); },
    stop() { clearInterval(timer); timer = null; landmarker.close?.(); },
    // 답변 구간 측정
    begin() { win = { counts: { o: 0, a: 0, d: 0, n: 0 }, samples: 0, run: 0, longest: 0, timeline: '' }; },
    end() {
      if (!win || !win.samples) { win = null; return undefined; }
      const { counts, samples, longest, timeline } = win; win = null;
      const r = (k) => Math.round((counts[k] / samples) * 100) / 100;
      return { samples, away_ratio: r('a'), down_ratio: r('d'), noface_ratio: r('n'), longest_away_ms: longest, timeline: timeline.slice(0, 600) };
    },
    get state() { return state; },
  };
}
