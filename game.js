// ==========================================
// 【音效與輕快背景音樂引擎 (Web Audio API，免外部音檔穩定運作)】
// ==========================================
let audioCtx = null;
let bgmEnabled = true;
let bgmTimer = null;
let bgmStep = 0;

function ensureAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try { audioCtx = new AudioContext(); } catch (_) { return; }
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

function playTone(freq, duration, type = "sine", volume = 0.16, delay = 0) {
  if (!audioCtx) return;
  const startTime = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

// 點擊按鈕音效
function playClick() {
  ensureAudio();
  startBGMIfNeeded();
  // 按鈕點擊音效：一般版與惡魔版統一使用原本清脆音效。
  playTone(720, 0.065, "triangle", 0.16);
}

// 翻牌音效
function playFlip() {
  ensureAudio();
  if (currentGameMode === "devil") { cinematic("click", 0.32); return; }
  playTone(460, 0.06, "sine", 0.14);
  playTone(620, 0.08, "sine", 0.14, 0.04);
}

// 惡魔洗牌換位音效
function playSwapSound() {
  ensureAudio();
  if (currentGameMode === "devil") { cinematic("tick", 0.32); return; }
  playTone(380, 0.09, "triangle", 0.18, 0);
  playTone(540, 0.11, "triangle", 0.18, 0.07);
}

// 洗牌重玩音效
function playShuffleSound() {
  ensureAudio();
  startBGMIfNeeded();
  if (currentGameMode === "devil") { cinematic("intro", 0.38); return; }
  const freqs = [330, 440, 554.37, 659.25];
  freqs.forEach((f, i) => playTone(f, 0.08, "triangle", 0.15, i * 0.045));
}

// 答對音效
function playCorrect() {
  ensureAudio();
  if (currentGameMode === "devil") { cinematic("correct", 0.48); return; }
  playTone(523.25, 0.12, "triangle", 0.22, 0);
  playTone(659.25, 0.12, "triangle", 0.22, 0.09);
  playTone(783.99, 0.24, "triangle", 0.24, 0.18);
}

// 答錯音效
function playWrong() {
  ensureAudio();
  if (currentGameMode === "devil") { cinematic("wrong", 0.52); return; }
  playTone(250, 0.16, "sawtooth", 0.18, 0);
  playTone(175, 0.3, "sawtooth", 0.18, 0.14);
}

// 秒數倒數音效
function playUrgentTick(isCritical = false) {
  ensureAudio();
  if (currentGameMode === "devil") { cinematic("tick", 0.48); return; }
  if (isCritical) {
    playTone(1046.5, 0.08, "square", 0.16, 0);
    playTone(1318.5, 0.09, "square", 0.16, 0.1);
  } else {
    playTone(880, 0.075, "triangle", 0.16, 0);
  }
}

// 過關勝利音效
function playWin() {
  ensureAudio();
  if (currentGameMode === "devil") { cinematic("win", 0.52); return; }
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => playTone(f, 0.18, "triangle", 0.22, i * 0.11));
}

// 惡魔版第一關「成語大挑戰」專屬柔和公布答案音效（木琴＋清柔鈴音，約 0.5 秒）
function playDevilIdiomRevealSound() {
  ensureAudio();
  playTone(523.25, 0.16, "sine", 0.085, 0);
  playTone(1046.5, 0.07, "triangle", 0.03, 0);
  playTone(659.25, 0.18, "sine", 0.09, 0.09);
  playTone(783.99, 0.28, "sine", 0.095, 0.18);
  playTone(1567.98, 0.12, "sine", 0.025, 0.18);
}

// 惡魔版第一關「成語大挑戰」專屬柔和通關音效（上揚木琴＋溫暖和弦，約 1.45 秒）
function playDevilIdiomWinSound() {
  ensureAudio();
  const melody = [
    [523.25, 0.18, 0.00, 0.085],
    [587.33, 0.18, 0.13, 0.085],
    [659.25, 0.18, 0.26, 0.09],
    [783.99, 0.24, 0.39, 0.095],
    [1046.5, 0.48, 0.54, 0.10]
  ];
  melody.forEach(([freq, dur, delay, vol]) => {
    playTone(freq, dur, "sine", vol, delay);
    playTone(freq * 2, Math.min(0.11, dur * 0.5), "triangle", vol * 0.28, delay);
  });
  // 結尾溫暖柔和 C 大調和弦
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((freq) => {
    playTone(freq, 0.62, "sine", 0.055, 0.78);
  });
}

// 惡魔版第四關「冷知識終極大挑戰」專屬柔和答案揭曉音效（輕快木琴雙階音，約 0.42 秒，不影響共用音效）
function playDevilStage4RevealSound() {
  ensureAudio();
  playTone(587.33, 0.16, "sine", 0.08, 0);
  playTone(739.99, 0.18, "sine", 0.085, 0.09);
  playTone(880.0, 0.28, "sine", 0.09, 0.18);
  playTone(1760.0, 0.1, "triangle", 0.024, 0.18);
}

// 惡魔版第四關「冷知識終極大挑戰」專屬兒童綜藝風格柔和俏皮通關音效（約 1.55 秒，不影響其他關卡）
function playDevilStage4WinSound() {
  ensureAudio();
  const motif = [
    [523.25, 0.16, 0.00, 0.085],
    [659.25, 0.16, 0.12, 0.085],
    [783.99, 0.16, 0.24, 0.09],
    [880.00, 0.16, 0.36, 0.09],
    [783.99, 0.14, 0.48, 0.08],
    [1046.50, 0.46, 0.60, 0.095]
  ];
  motif.forEach(([freq, dur, delay, vol]) => {
    playTone(freq, dur, "sine", vol, delay);
    playTone(freq * 2, Math.min(0.1, dur * 0.45), "triangle", vol * 0.25, delay);
  });
  [523.25, 659.25, 783.99, 1046.5].forEach((freq) => {
    playTone(freq, 0.66, "sine", 0.052, 0.84);
  });
}

const bgmMelody = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 698.46,
  659.25, 0, 523.25, 392.00, 440.00, 523.25, 587.33, 0,
  523.25, 0, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33,
  523.25, 659.25, 587.33, 493.88, 523.25, 0, 0, 0
];

// 惡魔版選單專屬「天使版主旋律重量級低沉震撼改編」無縫循環背景音樂（僅於惡魔版選單播放，音量與天使版平衡）
const DEVIL_MENU_BGM_VOLUME = 0.14;
const devilMenuMusic = new Audio("audio/devil-menu-bgm.wav?v=3");
devilMenuMusic.loop = true;
devilMenuMusic.preload = "auto";
devilMenuMusic.volume = 0;

let devilMusicFadeTimer = null;
let devilMusicDesiredPlaying = false;
let devilMusicPlayInFlight = false;
let devilMusicAutoplayPending = false;

const cinematicEffects = new Map();
function cinematic(name, volume = 0.45) {
  try {
    let sound = cinematicEffects.get(name);
    if (!sound) { sound = new Audio(`audio/${name}.wav`); cinematicEffects.set(name, sound); }
    sound.volume = volume;
    sound.currentTime = 0;
    sound.play().catch(() => {});
  } catch (_) {}
}

function isOnMainMenu() {
  const menuEl = document.getElementById("screen-menu");
  return !!menuEl && menuEl.classList.contains("active");
}

function clearDevilMusicFade() {
  if (devilMusicFadeTimer !== null) {
    clearInterval(devilMusicFadeTimer);
    devilMusicFadeTimer = null;
  }
}

function fadeDevilMenuMusic(targetVolume, durationMs, onComplete) {
  clearDevilMusicFade();
  const safeTarget = Math.max(0, Math.min(1, targetVolume));
  const startVolume = typeof devilMenuMusic.volume === "number" ? devilMenuMusic.volume : 0;
  if (durationMs <= 0 || Math.abs(safeTarget - startVolume) < 0.005) {
    devilMenuMusic.volume = safeTarget;
    if (onComplete) onComplete();
    return;
  }
  const steps = Math.max(1, Math.round(durationMs / 20));
  let step = 0;
  devilMusicFadeTimer = setInterval(() => {
    step++;
    const progress = Math.min(1, step / steps);
    devilMenuMusic.volume = Math.max(0, Math.min(1, startVolume + (safeTarget - startVolume) * progress));
    if (progress >= 1) {
      clearDevilMusicFade();
      if (onComplete) onComplete();
    }
  }, 20);
}

function stopAngelBGM() {
  if (bgmTimer !== null) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function startAngelBGM() {
  if (!bgmEnabled || currentGameMode !== "normal") return;
  stopDevilMenuMusic(false);
  if (bgmTimer !== null) return;
  bgmTimer = setInterval(() => {
    if (!bgmEnabled || currentGameMode !== "normal" || !audioCtx || audioCtx.state !== "running") return;
    const freq = bgmMelody[bgmStep % bgmMelody.length];
    if (freq > 0) playTone(freq, 0.22, "sine", 0.04);
    bgmStep++;
  }, 260);
}

function stopDevilMenuMusic(immediate = false) {
  devilMusicDesiredPlaying = false;
  devilMusicAutoplayPending = false;
  if (devilMenuMusic.paused && devilMusicFadeTimer === null) {
    devilMenuMusic.volume = 0;
    try { devilMenuMusic.currentTime = 0; } catch (_) {}
    return;
  }
  if (immediate) {
    clearDevilMusicFade();
    devilMenuMusic.volume = 0;
    devilMenuMusic.pause();
    try { devilMenuMusic.currentTime = 0; } catch (_) {}
    return;
  }
  fadeDevilMenuMusic(0, 220, () => {
    if (!devilMusicDesiredPlaying) {
      devilMenuMusic.pause();
      try { devilMenuMusic.currentTime = 0; } catch (_) {}
    }
  });
}

function startDevilMenuMusic(restartFromBeginning = false) {
  if (!bgmEnabled || currentGameMode !== "devil" || !isOnMainMenu()) {
    stopDevilMenuMusic(false);
    return;
  }
  // 確保不會與天使版背景音樂同時播放
  stopAngelBGM();

  if (devilMusicPlayInFlight && !restartFromBeginning) {
    devilMusicDesiredPlaying = true;
    return;
  }

  const alreadyPlayingCleanly = devilMusicDesiredPlaying && !devilMenuMusic.paused;
  if (alreadyPlayingCleanly && !restartFromBeginning) {
    if (devilMenuMusic.volume < DEVIL_MENU_BGM_VOLUME - 0.01) {
      fadeDevilMenuMusic(DEVIL_MENU_BGM_VOLUME, 200);
    }
    return;
  }

  devilMusicDesiredPlaying = true;
  devilMusicAutoplayPending = false;
  clearDevilMusicFade();

  if (restartFromBeginning || devilMenuMusic.paused) {
    devilMenuMusic.volume = 0;
    try { devilMenuMusic.currentTime = 0; } catch (_) {}
  }

  try {
    const playPromise = devilMenuMusic.play();
    if (playPromise && typeof playPromise.then === "function") {
      devilMusicPlayInFlight = true;
      playPromise.then(() => {
        devilMusicPlayInFlight = false;
        if (!devilMusicDesiredPlaying || !bgmEnabled || currentGameMode !== "devil" || !isOnMainMenu()) {
          stopDevilMenuMusic(true);
          return;
        }
        fadeDevilMenuMusic(DEVIL_MENU_BGM_VOLUME, 260);
      }).catch(() => {
        devilMusicPlayInFlight = false;
        clearDevilMusicFade();
        devilMenuMusic.volume = 0;
        // 瀏覽器自動播放政策阻擋時，等待使用者首次互動再啟動
        if (devilMusicDesiredPlaying && bgmEnabled && currentGameMode === "devil" && isOnMainMenu()) {
          devilMusicAutoplayPending = true;
        }
      });
    } else {
      fadeDevilMenuMusic(DEVIL_MENU_BGM_VOLUME, 260);
    }
  } catch (_) {
    devilMusicPlayInFlight = false;
    clearDevilMusicFade();
    devilMenuMusic.volume = 0;
    if (devilMusicDesiredPlaying && bgmEnabled && currentGameMode === "devil" && isOnMainMenu()) {
      devilMusicAutoplayPending = true;
    }
  }
}

function stopDevilAmbience() {
  stopDevilMenuMusic(false);
}

function syncBackgroundMusic({ restartDevilMenu = false } = {}) {
  if (!bgmEnabled) {
    stopAngelBGM();
    stopDevilMenuMusic(false);
    return;
  }
  if (currentGameMode === "devil") {
    stopAngelBGM();
    if (isOnMainMenu()) {
      startDevilMenuMusic(restartDevilMenu);
    } else {
      stopDevilMenuMusic(false);
    }
  } else {
    stopDevilMenuMusic(false);
    startAngelBGM();
  }
}

function startBGMIfNeeded() {
  if (!bgmEnabled) return;
  if (currentGameMode === "devil") {
    stopAngelBGM();
    if (isOnMainMenu()) {
      startDevilMenuMusic(false);
    } else {
      stopDevilMenuMusic(false);
    }
    return;
  }
  startAngelBGM();
}

function unlockDevilMenuAutoplay() {
  if (!devilMusicAutoplayPending) return;
  if (!bgmEnabled || currentGameMode !== "devil" || !isOnMainMenu()) {
    devilMusicAutoplayPending = false;
    return;
  }
  devilMusicAutoplayPending = false;
  startDevilMenuMusic(false);
}
window.addEventListener("pointerdown", unlockDevilMenuAutoplay, { passive: true });
window.addEventListener("keydown", unlockDevilMenuAutoplay, { passive: true });

function toggleBGM() {
  ensureAudio();
  bgmEnabled = !bgmEnabled;
  const btn = document.getElementById("btn-bgm");
  if (bgmEnabled) {
    if (btn) btn.textContent = "🎵 音樂：開";
    syncBackgroundMusic({ restartDevilMenu: false });
    playClick();
  } else {
    if (btn) btn.textContent = "🔇 音樂：關";
    stopAngelBGM();
    stopDevilMenuMusic(false);
  }
}

// ==========================================
// 【簡易分組計分系統】點一下該組即 +1 分
// ==========================================
const teamThemeColors = [
  { border: "#f87171", bg: "rgba(220, 38, 38, 0.28)" },
  { border: "#38bdf8", bg: "rgba(2, 132, 199, 0.28)" },
  { border: "#4ade80", bg: "rgba(22, 163, 74, 0.28)" },
  { border: "#facc15", bg: "rgba(202, 138, 4, 0.28)" },
  { border: "#c084fc", bg: "rgba(147, 51, 234, 0.28)" },
  { border: "#fb923c", bg: "rgba(234, 88, 12, 0.28)" }
];

const chineseNumbers = ["一", "二", "三", "四", "五", "六"];
let teamCount = 0;
let teamScores = [];
let scoreboardCollapsed = false;
function saveScores() { try { localStorage.setItem("playka-v11", JSON.stringify({teamCount, teamScores})); } catch (_) {} }
function restoreScores() { try { const v = JSON.parse(localStorage.getItem("playka-v11")); if (!v || ![0,2,3,4,5,6].includes(v.teamCount) || !Array.isArray(v.teamScores) || v.teamScores.length !== v.teamCount || !v.teamScores.every(n => Number.isSafeInteger(n) && n >= 0)) return; teamCount=v.teamCount; teamScores=v.teamScores; const radio=document.querySelector(`input[name="team-count"][value="${teamCount}"]`); if(radio) radio.checked=true; renderScoreboard(); } catch (_) {} }
window.addEventListener("DOMContentLoaded", restoreScores);

function syncScoreboardCollapseUI() {
  const bar = document.getElementById("scoreboard-bar");
  const expandTab = document.getElementById("btn-scoreboard-expand");
  const collapseBtn = document.getElementById("btn-scoreboard-collapse");
  if (!bar) return;

  if (teamCount <= 0) {
    bar.classList.add("hidden");
    bar.classList.remove("is-collapsed");
    expandTab?.classList.add("hidden");
    return;
  }

  bar.classList.remove("hidden");
  bar.classList.toggle("is-collapsed", scoreboardCollapsed);
  expandTab?.classList.toggle("hidden", !scoreboardCollapsed);
  collapseBtn?.setAttribute("aria-expanded", String(!scoreboardCollapsed));
  expandTab?.setAttribute("aria-expanded", String(!scoreboardCollapsed));
}

function toggleScoreboardCollapse(forceState) {
  if (teamCount <= 0) return;
  scoreboardCollapsed = typeof forceState === "boolean" ? forceState : !scoreboardCollapsed;
  syncScoreboardCollapseUI();
}

function setupTeams(count) {
  teamCount = count;
  teamScores = new Array(count).fill(0);
  scoreboardCollapsed = false;
  renderScoreboard();
}

function renderScoreboard() {
  const bar = document.getElementById("scoreboard-bar");
  const container = document.getElementById("team-scores-container");
  if (!bar || !container) return;

  if (teamCount <= 0) {
    syncScoreboardCollapseUI();
    return;
  }

  container.innerHTML = "";

  for (let i = 0; i < teamCount; i++) {
    const theme = teamThemeColors[i % teamThemeColors.length];
    const chip = document.createElement("div");
    chip.className = "team-chip";
    chip.id = `team-chip-${i}`;
    chip.style.borderColor = theme.border;
    chip.style.background = theme.bg;
    chip.title = "點一下加 1 分！";

    chip.onclick = (e) => {
      if (e.target.classList.contains("team-minus-btn")) return;
      addTeamScore(i, 1);
    };

    chip.innerHTML = `
      <span>第${chineseNumbers[i]}組</span>
      <span class="team-score-num" id="team-score-${i}">${teamScores[i]}</span>
      <button class="team-minus-btn" title="減 1 分" onclick="addTeamScore(${i}, -1)">-</button>
    `;
    container.appendChild(chip);
  }

  syncScoreboardCollapseUI();
}

function addTeamScore(idx, delta) {
  if (idx < 0 || idx >= teamCount) return;
  const prevScore = teamScores[idx];
  teamScores[idx] = Math.max(0, prevScore + delta);
  saveScores();
  const numEl = document.getElementById(`team-score-${idx}`);
  if (numEl) numEl.textContent = teamScores[idx];

  const chip = document.getElementById(`team-chip-${idx}`);
  if (delta > 0) {
    playCorrect();
    if (chip) {
      const floatEl = document.createElement("span");
      floatEl.className = "plus-one-float";
      floatEl.textContent = "+1";
      chip.appendChild(floatEl);
      setTimeout(() => floatEl.remove(), 750);
    }
  } else {
    playClick();
    if (chip && teamScores[idx] < prevScore) {
      const floatEl = document.createElement("span");
      floatEl.className = "minus-one-float";
      floatEl.textContent = "-1";
      chip.appendChild(floatEl);
      setTimeout(() => floatEl.remove(), 750);
    }
  }
}

function resetTeamScores() {
  if (teamCount <= 0) return;
  const modal = document.getElementById("modal-reset-scores");
  if (modal) {
    modal.classList.remove("hidden");
  } else {
    confirmResetTeamScores();
  }
}

function closeResetScoresModal() {
  document.getElementById("modal-reset-scores")?.classList.add("hidden");
}

function confirmResetTeamScores() {
  closeResetScoresModal();
  teamScores = new Array(teamCount).fill(0);
  saveScores();
  renderScoreboard();
}

function syncScoreboardOffset() {
  const topBar = document.querySelector(".top-bar");
  if (topBar) {
    document.documentElement.style.setProperty("--top-bar-height", `${topBar.offsetHeight}px`);
  }
}

window.addEventListener("DOMContentLoaded", syncScoreboardOffset);
window.addEventListener("resize", syncScoreboardOffset);

function openTeamModal() {
  const targetVal = String(teamCount);
  const radio = document.querySelector(`input[name="team-count"][value="${targetVal}"]`);
  if (radio) radio.checked = true;
  document.getElementById("modal-welcome")?.classList.remove("hidden");
}

// ==========================================
// 【主畫面模式切換與單關卡輪播選單（天使版 / 惡魔版）】
// ==========================================
let currentGameMode = "normal";
let currentStageIndex = 0;
let carouselExitTimer = null;

// 八張獨立透明 PNG 標題圖設定（天使版 4 張、惡魔版 4 張，完全不共用）
const stageCarouselConfig = {
  normal: [
    {
      stageNum: 1,
      name: "冷知識大考驗",
      desc: "趣味動物與自然科學四選一冷知識，答題後亮色揭曉對錯並顯示科學原理解析。",
      meta: "25 題 · 四選一",
      logoSrc: "images/title-angel-1.png"
    },
    {
      stageNum: 2,
      name: "極限記憶翻牌",
      desc: "動物、水果與綜合三回合記憶配對挑戰，開局亮牌預覽並支援偷看與洗牌重玩。",
      meta: "3 回合 · 配對挑戰",
      logoSrc: "images/title-angel-2.png?v=2"
    },
    {
      stageNum: 3,
      name: "瘋狂看圖猜謎",
      desc: "涵蓋日常語詞諧音、成語諧音與 15 倍→8 倍動物食物特寫，四大主題自由切換。",
      meta: "45 題 · 四大主題",
      logoSrc: "images/title-angel-3.png?v=2"
    },
    {
      stageNum: 4,
      name: "觀察記憶王",
      desc: "每張圖片依序觀察 10 秒→3 秒→3 秒，紅色布幕拉下後憑記憶回答畫面細節題。",
      meta: "15 張圖 · 共 32 題",
      logoSrc: "images/title-angel-4.png?v=2"
    }
  ],
  devil: [
    {
      stageNum: 1,
      name: "成語大挑戰",
      desc: "根據螢幕上的 Emoji 組合在小白板手寫四字成語，支援單字提示與畫面內成語解釋。",
      meta: "30 題 · 小白板手寫",
      logoSrc: "images/title-devil-1.png?v=2"
    },
    {
      stageNum: 2,
      name: "超硬核極限記憶翻牌",
      desc: "三回合倒數預覽蓋牌後自動弧線換位洗牌，回合越高換位次數越多、偷看逐回遞減。",
      meta: "3 回合 · 自動換位",
      logoSrc: "images/title-devil-2.png?v=2"
    },
    {
      stageNum: 3,
      name: "詞諧音大挑戰",
      desc: "看諧音圖在小白板手寫二字日常語詞，支援注音音首提示與完整諧音拆解解析。",
      meta: "15 題 · 小白板手寫",
      logoSrc: "images/title-devil-3.png?v=2"
    },
    {
      stageNum: 4,
      name: "冷知識終極大挑戰",
      desc: "國小進階無選項手寫冷知識，預設顯示線索 1、可展開線索 2 並於原畫面揭曉解析。",
      meta: "20 題 · 進階手寫",
      logoSrc: "images/title-devil-4.png?v=2"
    }
  ]
};

function getCurrentModeStages() {
  return stageCarouselConfig[currentGameMode] || stageCarouselConfig.normal;
}

function buildCarouselSlideElement(item) {
  const slide = document.createElement("div");
  slide.className = "carousel-slide";

  const img = document.createElement("img");
  img.className = "stage-logo-img";
  img.src = item.logoSrc;
  img.alt = item.name;
  img.draggable = false;
  img.referrerPolicy = "no-referrer";

  // 僅在透明 PNG 尚未放入 images/ 時顯示待補圖提示，載入成功時完全隱藏且不疊加重複標題字
  const pending = document.createElement("div");
  pending.className = "stage-logo-pending hidden";
  pending.innerHTML = `
    <span class="pending-stage-code">STAGE 0${item.stageNum}</span>
    <span class="pending-file-hint">待置入透明標題圖：${item.logoSrc}</span>
  `;

  img.onload = () => {
    img.classList.remove("hidden");
    pending.classList.add("hidden");
  };
  img.onerror = () => {
    img.classList.add("hidden");
    pending.classList.remove("hidden");
  };

  slide.appendChild(img);
  slide.appendChild(pending);
  return slide;
}

function renderStageCarousel(direction = 0) {
  const stages = getCurrentModeStages();
  if (currentStageIndex < 0) currentStageIndex = 0;
  if (currentStageIndex >= stages.length) currentStageIndex = stages.length - 1;

  const item = stages[currentStageIndex];
  const logoStage = document.getElementById("carousel-logo-stage");
  const prevBtn = document.getElementById("carousel-prev-btn");
  const nextBtn = document.getElementById("carousel-next-btn");
  const nameEl = document.getElementById("carousel-stage-name");
  const descEl = document.getElementById("carousel-stage-desc");
  const metaEl = document.getElementById("carousel-stage-meta");
  const infoPanel = document.getElementById("carousel-info-panel");
  const progressText = document.getElementById("carousel-progress-text");
  const dotsWrap = document.getElementById("carousel-dots");

  // 嚴格邊界控制：第一關完全不顯示左箭頭，第四關完全不顯示右箭頭，禁止循環
  const isFirst = currentStageIndex === 0;
  const isLast = currentStageIndex === stages.length - 1;
  if (prevBtn) {
    prevBtn.classList.toggle("is-hidden", isFirst);
    prevBtn.disabled = isFirst;
    prevBtn.setAttribute("aria-hidden", String(isFirst));
    prevBtn.tabIndex = isFirst ? -1 : 0;
  }
  if (nextBtn) {
    nextBtn.classList.toggle("is-hidden", isLast);
    nextBtn.disabled = isLast;
    nextBtn.setAttribute("aria-hidden", String(isLast));
    nextBtn.tabIndex = isLast ? -1 : 0;
  }

  // 更新中央透明 PNG 標題圖與方向性綜藝轉場（不阻礙連續快速點擊）
  if (logoStage) {
    if (carouselExitTimer) {
      clearTimeout(carouselExitTimer);
      carouselExitTimer = null;
    }
    logoStage.querySelectorAll(".carousel-slide.is-exiting").forEach(el => el.remove());

    const oldSlide = logoStage.querySelector(".carousel-slide");
    const newSlide = buildCarouselSlideElement(item);

    if (direction !== 0 && oldSlide) {
      const exitClass = direction > 0 ? "exit-to-left" : "exit-to-right";
      const enterClass = direction > 0 ? "enter-from-right" : "enter-from-left";
      oldSlide.classList.add("is-exiting", exitClass);
      newSlide.classList.add(enterClass);
      logoStage.appendChild(newSlide);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          newSlide.classList.remove(enterClass);
        });
      });

      carouselExitTimer = setTimeout(() => {
        oldSlide.remove();
        carouselExitTimer = null;
      }, 260);
    } else {
      logoStage.innerHTML = "";
      newSlide.classList.add("enter-mode-switch");
      logoStage.appendChild(newSlide);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          newSlide.classList.remove("enter-mode-switch");
        });
      });
    }
  }

  // 更新下方關卡資訊（名稱、簡介、題數／回合）
  if (nameEl) nameEl.textContent = item.name;
  if (descEl) descEl.textContent = item.desc;
  if (metaEl) metaEl.textContent = item.meta;

  if (infoPanel) {
    infoPanel.classList.remove("info-swap-anim");
    void infoPanel.offsetWidth;
    infoPanel.classList.add("info-swap-anim");
  }

  // 更新進度數字（01 / 04）與 4 顆進度指示點
  if (progressText) {
    progressText.textContent = `${String(currentStageIndex + 1).padStart(2, "0")} / ${String(stages.length).padStart(2, "0")}`;
  }
  if (dotsWrap) {
    Array.from(dotsWrap.querySelectorAll(".carousel-dot")).forEach((dot, idx) => {
      const active = idx === currentStageIndex;
      dot.classList.toggle("active", active);
      dot.setAttribute("aria-selected", String(active));
    });
  }
}

function stepStageCarousel(delta) {
  const stages = getCurrentModeStages();
  const nextIndex = currentStageIndex + delta;
  if (nextIndex < 0 || nextIndex >= stages.length) return;
  playClick();
  currentStageIndex = nextIndex;
  renderStageCarousel(delta > 0 ? 1 : -1);
}

function selectStageCarousel(targetIdx) {
  const stages = getCurrentModeStages();
  if (targetIdx < 0 || targetIdx >= stages.length || targetIdx === currentStageIndex) return;
  const dir = targetIdx > currentStageIndex ? 1 : -1;
  playClick();
  currentStageIndex = targetIdx;
  renderStageCarousel(dir);
}

function launchSelectedCarouselStage() {
  const stages = getCurrentModeStages();
  const item = stages[currentStageIndex];
  if (!item) return;
  startStage(item.stageNum);
}

function initCarouselInteractions() {
  renderStageCarousel(0);

  // 支援平板滑動手勢切換（僅作用於首頁中央標題區，不循環）
  const logoStage = document.getElementById("carousel-logo-stage");
  if (logoStage) {
    let touchStartX = null;
    let touchStartY = null;
    logoStage.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    logoStage.addEventListener("touchend", (e) => {
      if (touchStartX === null || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        stepStageCarousel(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // 支援鍵盤左右方向鍵（僅在主選單且無彈窗開啟時）
  window.addEventListener("keydown", (e) => {
    const menuActive = document.getElementById("screen-menu")?.classList.contains("active");
    if (!menuActive) return;
    const anyModalOpen = Array.from(document.querySelectorAll(".modal-backdrop"))
      .some(m => !m.classList.contains("hidden"));
    if (anyModalOpen) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepStageCarousel(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepStageCarousel(1);
    }
  });
}

window.addEventListener("DOMContentLoaded", initCarouselInteractions);

function setGameMode(mode) {
  if (mode !== "normal" && mode !== "devil") return;
  const isModeChanged = mode !== currentGameMode;
  currentGameMode = mode;
  // 切換模式時一律回到第一關，不保留前一個模式的關卡索引
  currentStageIndex = 0;
  bgmStep = 0;
  syncBackgroundMusic({ restartDevilMenu: isModeChanged && mode === "devil" });
  playClick();
  const isDevil = mode === "devil";

  document.body.classList.toggle("devil-active", isDevil);
  document.getElementById("top-mode-badge")?.classList.toggle("hidden", !isDevil);

  const btnNormal = document.getElementById("mode-btn-normal");
  const btnDevil = document.getElementById("mode-btn-devil");
  btnNormal?.classList.toggle("active", !isDevil);
  btnDevil?.classList.toggle("active", isDevil);
  btnNormal?.setAttribute("aria-selected", String(!isDevil));
  btnDevil?.setAttribute("aria-selected", String(isDevil));

  renderStageCarousel(0);
  syncScoreboardOffset();
}

// ==========================================
// 【關卡規則設定與啟動流程】
// ==========================================
const stageRulesConfig = {
  1: {
    icon: "🧠",
    title: "第一關：冷知識大考驗（25 題）",
    rules: [
      "共有 <strong>25 題</strong> 趣味動物與自然科學四選一冷知識，搭配科普圖片或神秘問號提示。",
      "選定選項後會先亮色揭曉對錯，稍待片刻再跳出完整科學原理解析。",
      "想挑戰無選項手寫版，可回主畫面切換至「惡魔版」。"
    ]
  },
  2: {
    icon: "🃏",
    title: "第二關：極限記憶翻牌（3 回合）",
    rules: [
      "共有 <strong>3 個回合</strong>（可愛動物 4 對、繽紛水果 4 對、綜合挑戰 6 對）。",
      "開局會先亮牌預覽 <strong>5 秒／6 秒／8 秒</strong>，蓋牌後輪流點擊翻出相同配對。",
      "每回合提供 <strong>2 次「👁️ 偷看」</strong>（亮牌 3 秒），亦可隨時點擊「🔀 洗牌重玩」或切換回合。"
    ]
  },
  3: {
    icon: "🖼️",
    title: "第三關：瘋狂看圖猜謎（45 題）",
    rules: [
      "共有 <strong>45 題</strong>，包含日常語詞諧音、成語諧音、動物特寫與食物特寫四大主題，可點擊上方分頁自由切換。",
      "諧音題為四選一並附諧音解析；動物與食物特寫題由老師依序操作 <strong>15 倍特寫 → 8 倍放大 → 公布原圖答案</strong>！",
      "各組觀察圖片與選項提示討論作答，由老師控場公布答案並進入下一題。"
    ]
  },
  4: {
    icon: "🎭",
    title: "第四關：觀察記憶王（15 張圖・32 題）",
    rules: [
      "進入第 1 張圖片前會先在紅色布幕倒數 <strong>3、2、1</strong>；之後每張新圖片皆直接拉起布幕開始計時。",
      "每張圖片依序觀看 <strong>10 秒（第 1 題）→ 3 秒（第 2 題）→ 3 秒（第 3 題）</strong>，倒數結束紅色布幕自動拉下。",
      "布幕拉下後顯示題目與選項（僅供觀看），各組討論完畢後由老師按 <strong>「📢 公布答案」</strong> 再按 <strong>「下一題」</strong>。"
    ]
  }
};

const devilStageRulesConfig = {
  1: {
    icon: "🀄",
    title: "惡魔版第一關：成語大挑戰（30 題）",
    rules: [
      "共有 <strong>30 題</strong>，根據螢幕上的 <strong>Emoji 組合</strong> 在小白板手寫四字成語（無選項）。",
      "卡關時老師可點擊 <strong>「💡 提示一個字」</strong> 逐步在方格中亮出提示字。",
      "按下 <strong>「📢 公布答案」</strong> 會直接在四個方格填入完整成語並於下方顯示白話「成語解釋」，再按「下一題」切換。"
    ]
  },
  2: {
    icon: "🔥",
    title: "惡魔版第二關：超硬核極限記憶翻牌（3 回合）",
    rules: [
      "共有 <strong>3 個回合</strong>（動物混亂 4 對、水果風暴 4 對、終極煉獄 6 對），上方碼表會倒數預覽時間（<strong>5 秒／4 秒／5 秒</strong>）。",
      "倒數結束蓋牌後，卡牌會自動依序進行 <strong>平滑弧線換位洗牌</strong>（第 1～3 回合分別自動換位 <strong>2 次／3 次／4 次</strong>），請仔細緊盯牌位！",
      "右下角提供 <strong>「👁️ 偷看」</strong>（第 1～3 回合為 <strong>2 次／1 次／0 次</strong>）與 <strong>「🔀 洗牌重玩」</strong>，待換位動畫穩定後再開始翻牌。"
    ]
  },
  3: {
    icon: "🎭",
    title: "惡魔版第三關：詞諧音大挑戰（15 題）",
    rules: [
      "共有 <strong>15 題</strong>，觀察螢幕上的趣味諧音圖，在小白板手寫 <strong>2 字日常語詞</strong>（無選項）。",
      "卡關時老師可點擊 <strong>「💡 提示注音音首」</strong> 給予發音線索。",
      "作答完成後點擊 <strong>「📢 公布答案」</strong> 揭曉標準答案與完整諧音拆解解析。"
    ]
  },
  4: {
    icon: "⚡",
    title: "惡魔版第四關：冷知識終極大挑戰（20 題）",
    rules: [
      "共有 <strong>20 題</strong> 國小進階無選項冷知識，各組使用小白板或紙筆討論作答。",
      "每題預設顯示題目與 <strong>「線索 1」</strong>，需要更多線索時可按 <strong>「💡 顯示提示」</strong> 展開 <strong>「線索 2」</strong>。",
      "點擊 <strong>「📢 公布答案」</strong> 後會收起提示，直接於原畫面依序揭曉正確答案與完整解析，再由老師按 <strong>「下一題」</strong>。"
    ]
  }
};

let pendingStageNum = null;
let pendingStageIsDevil = false;

function startStage(stageNum) {
  playClick();
  pendingStageNum = stageNum;
  pendingStageIsDevil = currentGameMode === "devil";
  const cfg = pendingStageIsDevil
    ? devilStageRulesConfig[stageNum]
    : stageRulesConfig[stageNum];
  if (cfg) {
    openRulesModal(cfg);
  } else {
    launchStage(stageNum, pendingStageIsDevil);
  }
}

function openRulesModal(config) {
  document.getElementById("rules-icon").textContent = config.icon;
  document.getElementById("rules-title").textContent = config.title;
  const listEl = document.getElementById("rules-list");
  listEl.innerHTML = config.rules.map(r => `<li>${r}</li>`).join("");
  document.getElementById("modal-rules")?.classList.remove("hidden");
}

function cancelStageStart() {
  playClick();
  document.getElementById("modal-rules")?.classList.add("hidden");
  pendingStageNum = null;
}

function confirmStageStart() {
  playClick();
  document.getElementById("modal-rules")?.classList.add("hidden");
  if (pendingStageNum !== null) {
    const target = pendingStageNum;
    const isDevil = pendingStageIsDevil;
    pendingStageNum = null;
    launchStage(target, isDevil);
  }
}

function launchStage(stageNum, isDevil = false) {
  clearAllTimers();
  if (isDevil) {
    if (stageNum === 1) initDevilStage1();
    else if (stageNum === 2) initStage2(true);
    else if (stageNum === 3) initDevilStage3();
    else if (stageNum === 4) initDevilStage4();
  } else {
    if (stageNum === 1) initStage1();
    else if (stageNum === 2) initStage2(false);
    else if (stageNum === 3) initStage3();
    else if (stageNum === 4) initStage4();
  }
}

// ==========================================
// 【圖庫設定與退回顯示工具】
// ==========================================
const animalPool = [
  { file: "", emoji: "🦁", label: "小獅子", color: "#fef3c7" },
  { file: "", emoji: "🐸", label: "青蛙", color: "#dcfce7" },
  { file: "", emoji: "🐘", label: "大象", color: "#e0f2fe" },
  { file: "小豬", emoji: "🐷", label: "小豬", color: "#fce7f3" }
];

const fruitPool = [
  { file: "", emoji: "🍎", label: "蘋果", color: "#fee2e2" },
  { file: "", emoji: "🍌", label: "香蕉", color: "#fef9c3" },
  { file: "西瓜", emoji: "🍉", label: "西瓜", color: "#ecfccb" },
  { file: "", emoji: "🍇", label: "葡萄", color: "#f3e8ff" }
];

const mixedPool = [
  { file: "", emoji: "🦁", label: "小獅子", color: "#fef3c7" },
  { file: "", emoji: "🐘", label: "大象", color: "#e0f2fe" },
  { file: "小豬", emoji: "🐷", label: "小豬", color: "#fce7f3" },
  { file: "", emoji: "🍎", label: "蘋果", color: "#fee2e2" },
  { file: "西瓜", emoji: "🍉", label: "西瓜", color: "#ecfccb" },
  { file: "", emoji: "🍇", label: "葡萄", color: "#f3e8ff" }
];

function handleImgLoad(imgEl) {
  imgEl.dataset.ready = "1";
  imgEl.style.display = "block";
  const loadingEl = imgEl.parentElement?.querySelector(".img-loading");
  if (loadingEl) loadingEl.style.display = "none";
}

function handleImgError(imgEl, baseName) {
  // 初始 src 已請求過小寫 .jpg，直接從 .png 開始依序退回，避免重複請求 .jpg
  const exts = ["png", "jpeg", "webp", "PNG", "JPG", "JPEG"];
  const step = parseInt(imgEl.dataset.step || "0", 10);
  if (step < exts.length) {
    imgEl.dataset.step = String(step + 1);
    imgEl.src = `images/${baseName}.${exts[step]}`;
  } else {
    const loadingEl = imgEl.parentElement?.querySelector(".img-loading");
    if (loadingEl) loadingEl.style.display = "none";
    imgEl.dataset.ready = "1";
    imgEl.style.display = "none";
    const fallback = imgEl.nextElementSibling;
    if (fallback) fallback.style.display = "inline-block";
  }
}

function renderCardHTML(baseName, fallbackEmoji, label, cardNum, bgColor) {
  const backStyle = "font-size: 3.3rem; font-weight: 900; color: #fff; background: linear-gradient(135deg, #2563eb, #1e3a8a); text-shadow: 0 2px 6px rgba(0,0,0,0.45);";
  return `
    <div class="card-front" style="background-color: ${bgColor}; padding: 8px;">
      ${baseName ? `<img src="images/${baseName}.jpg" data-step="0" alt="${label}"
           style="width: 88%; height: 88%; object-fit: contain; border-radius: 12px;"
           onerror="handleImgError(this, '${baseName}')" />` : ""}
      <span style="display:${baseName ? "none" : "inline-block"}; font-size:4.5rem;">${fallbackEmoji}</span>
    </div>
    <div class="card-back" style="${backStyle}">
      ${cardNum}
    </div>
  `;
}

// ==========================================
// 遊戲畫面切換、計時管理與結算彈窗控制
// ==========================================
let resultModalContext = "normal-s2";
let timerGeneration = 0;
function shuffled(items) { const a=[...items]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; }
function waitForImages(root, ready) { const generation=timerGeneration; const imgs=[...root.querySelectorAll('img')]; const poll=()=>{ if(generation!==timerGeneration)return; if(imgs.every(i=>i.dataset.ready==='1' || (i.complete && i.naturalWidth>0))) ready(); else activeTimeouts.push(setTimeout(poll,50)); }; poll(); }
let activeIntervals = [];
let activeTimeouts = [];

function clearAllTimers() {
  timerGeneration++;
  activeIntervals.forEach(clearInterval);
  activeTimeouts.forEach(clearTimeout);
  activeIntervals = [];
  activeTimeouts = [];
  if (typeof s2SwapRafId !== "undefined" && s2SwapRafId !== null) {
    cancelAnimationFrame(s2SwapRafId);
    s2SwapRafId = null;
  }
  document.getElementById("memory-board")?.classList.remove("is-shuffling");
  if (typeof s4ObserveTimer !== "undefined" && s4ObserveTimer !== null) {
    clearInterval(s4ObserveTimer);
    s4ObserveTimer = null;
  }
  if (typeof s4IntroTimer !== "undefined" && s4IntroTimer !== null) {
    clearInterval(s4IntroTimer);
    s4IntroTimer = null;
  }
}

function showScreen(screenId) {
  const wasOnMenu = isOnMainMenu();
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId)?.classList.add("active");
  const btnHome = document.getElementById("btn-home");
  if (btnHome) {
    btnHome.classList.toggle("hidden", screenId === "screen-menu");
  }
  syncScoreboardOffset();
  syncBackgroundMusic({ restartDevilMenu: screenId === "screen-menu" && !wasOnMenu });
}

function goHome() {
  clearAllTimers();
  if (typeof s2BoardLocked !== "undefined") s2BoardLocked = true;
  document.getElementById("modal-rules")?.classList.add("hidden");
  document.getElementById("modal-result")?.classList.add("hidden");
  closeAnswerModal();
  showScreen("screen-menu");
}

function renderResultPodium() {
  const podiumEl = document.getElementById("result-podium");
  if (!podiumEl) return;
  if (teamCount <= 0 || !Array.isArray(teamScores) || teamScores.length === 0) {
    podiumEl.classList.add("hidden");
    podiumEl.innerHTML = "";
    return;
  }

  const ranked = teamScores
    .slice(0, teamCount)
    .map((score, idx) => ({ idx, name: `第${chineseNumbers[idx]}組`, score }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  const topScore = ranked[0].score;
  const leaders = ranked.filter(item => item.score === topScore);
  const bannerLabel = topScore === 0
    ? "CURRENT STANDINGS"
    : (leaders.length > 1 ? "CO-CHAMPIONS 並列冠軍" : "CHAMPION 冠軍隊伍");

  podiumEl.innerHTML = "";

  const banner = document.createElement("div");
  banner.className = "champion-banner";
  const bannerLeft = document.createElement("div");
  const labelEl = document.createElement("span");
  labelEl.className = "champion-label";
  labelEl.textContent = bannerLabel;
  const namesEl = document.createElement("div");
  namesEl.className = "champion-names";
  namesEl.textContent = (topScore > 0 ? "👑 " : "🏅 ") + leaders.map(l => l.name).join("、");
  bannerLeft.appendChild(labelEl);
  bannerLeft.appendChild(namesEl);

  const scoreEl = document.createElement("div");
  scoreEl.className = "champion-score";
  scoreEl.textContent = `${topScore} 分`;
  banner.appendChild(bannerLeft);
  banner.appendChild(scoreEl);
  podiumEl.appendChild(banner);

  const grid = document.createElement("div");
  grid.className = "podium-grid";
  let lastScore = null;
  let currentRank = 0;

  ranked.forEach((entry, i) => {
    if (entry.score !== lastScore) {
      currentRank = i + 1;
      lastScore = entry.score;
    }
    const row = document.createElement("div");
    row.className = `podium-item${currentRank === 1 && topScore > 0 ? " is-first" : ""}`;
    const theme = teamThemeColors[entry.idx % teamThemeColors.length];
    if (theme) row.style.borderColor = theme.border;

    const left = document.createElement("span");
    const rankSpan = document.createElement("span");
    rankSpan.className = "podium-rank";
    rankSpan.textContent = `#${currentRank} `;
    left.appendChild(rankSpan);
    left.appendChild(document.createTextNode(entry.name));

    const right = document.createElement("span");
    right.className = "podium-score";
    right.textContent = `${entry.score} 分`;

    row.appendChild(left);
    row.appendChild(right);
    grid.appendChild(row);
  });

  podiumEl.appendChild(grid);
  podiumEl.classList.remove("hidden");
}

function showResultModal(title, desc, options = {}) {
  if (typeof options.customWinSound === "function") {
    options.customWinSound();
  } else {
    playWin();
  }
  resultModalContext = options.context || "normal-s2";
  document.getElementById("result-title").textContent = title;
  document.getElementById("result-desc").textContent = desc;
  renderResultPodium();

  const replayBtn = document.getElementById("btn-modal-replay");
  const nextRoundBtn = document.getElementById("btn-modal-next-round");
  if (replayBtn) replayBtn.classList.toggle("hidden", !options.showReplay);
  if (nextRoundBtn) nextRoundBtn.classList.toggle("hidden", !options.showNextRound);

  const resultModal = document.getElementById("modal-result");
  if (resultModal) {
    resultModal.classList.toggle("devil-s4-victory", options.context === "devil-s4");
    resultModal.classList.remove("hidden");
  }
}

function closeResultAndHome() {
  const resultModal = document.getElementById("modal-result");
  if (resultModal) {
    resultModal.classList.add("hidden");
    resultModal.classList.remove("devil-s4-victory");
  }
  goHome();
}

// 答案解釋說明彈窗共用控制（第一關、第三關）
let pendingNextAction = null;

function clearFocus(targetEl) {
  if (targetEl && typeof targetEl.blur === "function") targetEl.blur();
  if (document.activeElement && typeof document.activeElement.blur === "function") {
    document.activeElement.blur();
  }
}

function openAnswerModal({ icon, title, isCorrect, explanation, nextLabel = "下一題 ➔", allowClose = false, onNext }) {
  const modal = document.getElementById("modal-answer-explain");
  const iconEl = document.getElementById("answer-modal-icon");
  const titleEl = document.getElementById("answer-modal-title");
  const bodyEl = document.getElementById("answer-modal-body");
  const nextBtn = document.getElementById("answer-modal-next-btn");
  const closeBtn = document.getElementById("answer-modal-close-btn");
  if (!modal || !titleEl || !bodyEl || !nextBtn) return;

  if (iconEl) iconEl.textContent = icon || (isCorrect ? "🎉" : "😅");
  titleEl.textContent = title;
  titleEl.className = `answer-modal-title ${isCorrect ? "is-correct" : "is-wrong"}`;

  bodyEl.innerHTML = "";
  const labelEl = document.createElement("strong");
  labelEl.textContent = "解析：";
  bodyEl.appendChild(labelEl);
  bodyEl.appendChild(document.createTextNode(explanation));

  nextBtn.textContent = nextLabel;
  if (closeBtn) closeBtn.classList.toggle("hidden", !allowClose);
  pendingNextAction = typeof onNext === "function" ? onNext : null;
  modal.classList.remove("hidden");
}

function closeAnswerModal() {
  pendingNextAction = null;
  document.getElementById("modal-answer-explain")?.classList.add("hidden");
}

function handleAnswerModalNext() {
  if (!pendingNextAction) return;
  const next = pendingNextAction;
  pendingNextAction = null;
  clearFocus(document.getElementById("answer-modal-next-btn"));
  document.getElementById("modal-answer-explain")?.classList.add("hidden");
  next();
}

// ==========================================
// STAGE 1：一般版 25 題冷知識大考驗（四選一，已依指定題號重新編排 1~25）
// ==========================================
const triviaQuestions = [
  { q: "長頸鹿的脖子非常長，那牠的脖子有幾塊頸椎骨？", opts: ["7 塊", "12 塊", "18 塊", "25 塊"], ans: 0, note: "長頸鹿跟人類一樣都只有 7 塊頸椎骨，脖子可達約 2～2.4 公尺，單節頸椎常超過 28 公分", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Giraffe_Mikumi_National_Park.jpg/960px-Giraffe_Mikumi_National_Park.jpg", imageFit: "contain" },
  { q: "下列哪一種動物可以「站著睡覺」也不容易摔倒？", opts: ["大象", "馬", "熊", "老虎"], ans: 1, note: "馬的前後腿骨骼、肌腱、韌帶與軟組織能像卡榫一樣，在肌肉放鬆時穩住肩、膝、踝關節，不用一直出力就能站著休息。", imageUrl: "", mysteryQuestionMark: true },
  { q: "蝴蝶主要是用身體的哪一個部位來「嘗味道」？", opts: ["翅膀", "尾巴", "腳", "背殼"], ans: 2, note: "蝴蝶的腳上有味覺受器，踩到葉子就能判斷適不適合停留或產卵。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/Monarch_Butterfly_Danaus_plexippus_Male_2664px.jpg/960px-Monarch_Butterfly_Danaus_plexippus_Male_2664px.jpg", imageFit: "cover" },
  { q: "北極熊白白的毛髮底下，真正的「皮膚」是什麼顏色？", opts: ["粉紅色", "白色", "淡黃色", "黑色"], ans: 3, note: "北極熊毛髮其實是透明中空的，底下是黑皮膚，有助於吸收陽光熱能。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/6/66/Polar_Bear_-_Alaska_%28cropped%29.jpg", imageFit: "contain" },
  { q: "哪一種鳥類可以在空中「往後倒退」飛行？", opts: ["麻雀", "老鷹", "蜂鳥", "企鵝"], ans: 2, note: "蜂鳥的翅膀會呈 8 字形快速拍打，因此能懸停甚至倒著飛！", imageUrl: "", mysteryQuestionMark: true },
  { q: "海豚睡覺時通常怎麼睡，才不會忘記浮出水面換氣？", opts: ["左右腦輪流睡", "潛到海底憋氣", "永遠不睡覺", "把尾巴掛在石頭上"], ans: 0, note: "海豚睡覺時一次只睡一半大腦，另一半保持清醒與一隻眼睛睜開。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Tursiops_truncatus_01-cropped.jpg/960px-Tursiops_truncatus_01-cropped.jpg", imageFit: "cover" },
  { q: "蝸牛的身體裡面，有沒有像人類一樣堅硬的「脊椎骨」？", opts: ["有 1 根", "有 10 根", "沒有", "只有幼年時有"], ans: 2, note: "蝸牛屬於軟體無脊椎動物，身體裡沒有脊椎骨，靠外殼保護身體。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Snail1web.jpg/960px-Snail1web.jpg", imageFit: "cover" },
  { q: "鯊魚的骨架主要是用什麼材質組成的？", opts: ["硬骨", "軟骨", "鐵質", "空心管"], ans: 1, note: "鯊魚屬於軟骨魚，彈性又輕盈的軟骨讓牠在海中游泳更靈活。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/White_shark.jpg/960px-White_shark.jpg", imageFit: "cover" },
  { q: "目前地球上已知體型最大的動物是哪一種？", opts: ["非洲象", "大白鯊", "藍鯨", "長頸鹿"], ans: 2, note: "藍鯨身長可達約 30 公尺，是地球史上已知體型最大的動物。", imageUrl: "", mysteryQuestionMark: true },
  { q: "駱駝背上的「駝峰」裡面主要儲存的是什麼？", opts: ["純水", "脂肪", "沙子", "空氣"], ans: 1, note: "駝峰裡存的是脂肪，代謝分解時可以提供能量並產生水分。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c4/Camelus_dromedarius_in_Nuweiba.jpg/960px-Camelus_dromedarius_in_Nuweiba.jpg", imageFit: "cover" },
  { q: "世界上體型最大，但「不會飛」的鳥類是哪一種？", opts: ["鴯鶓", "鴕鳥", "企鵝", "孔雀"], ans: 1, note: "鴕鳥是現存最大的鳥類，雖然不會飛，但奔跑速度非常快。", imageUrl: "", mysteryQuestionMark: true },
  { q: "海獺在海面上浮著睡覺時，為什麼常常會互相「手牽著手」？", opts: ["比較暖和", "玩躲貓貓", "怕睡著後被海流沖散", "比較容易抓魚"], ans: 2, note: "海獺睡覺時常牽手或捲住海藻，避免彼此被海浪沖得太遠。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/0/02/Sea_Otter_%28Enhydra_lutris%29_%2825169790524%29_crop.jpg", imageFit: "cover" },
  { q: "蚊子之中，主要是哪一種性別會叮咬人類吸血？", opts: ["公蚊子", "母蚊子", "公母都會", "幼蟲才會"], ans: 1, note: "母蚊子需要血液中的蛋白質來孕育蟲卵，公蚊子主要吸食植物汁液。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Aedes_aegypti.jpg/960px-Aedes_aegypti.jpg", imageFit: "cover" },
  { q: "貓頭鷹的頭部轉動範圍很大，大約可以轉動幾度？", opts: ["90 度", "120 度", "180 度", "270 度"], ans: 3, note: "貓頭鷹眼球不太能轉動，靠著比人類多的頸椎，頭部可轉約 270 度。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/American_Barn_Owl_%28Tyto_furcata_guatemalae%29%2C_Orange_Walk.jpg/960px-American_Barn_Owl_%28Tyto_furcata_guatemalae%29%2C_Orange_Walk.jpg", imageFit: "contain" },
  { q: "河馬皮膚常會分泌紅色液體（俗稱血汗），它的真正作用是什麼？", opts: ["真的在流血", "天然防曬與保濕抗菌", "用來寫字", "嚇跑小魚"], ans: 1, note: "那不是血液，而是河馬的天然「防曬乳」，也能保護皮膚保濕抗菌。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Portrait_Hippopotamus_in_the_water.jpg/960px-Portrait_Hippopotamus_in_the_water.jpg", imageFit: "cover" },
  { q: "哪一種海洋動物是由「爸爸」把受精卵放進育兒袋裡孵化？", opts: ["小丑魚", "海龜", "海馬", "章魚"], ans: 2, note: "母海馬把卵產進公海馬腹部的育兒袋，由海馬爸爸負責孵育寶寶。", imageUrl: "", mysteryQuestionMark: true },
  { q: "螞蟻找到食物後，通常會留下什麼訊號通知同伴路線？", opts: ["大聲叫喊", "氣味（費洛蒙）", "吐泡泡", "貼紙記號"], ans: 1, note: "螞蟻會在路上留下費洛蒙氣味，讓同伴順著味道排隊搬運食物。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/Red_Ant_-_March_2025.jpg/960px-Red_Ant_-_March_2025.jpg", imageFit: "cover" },
  { q: "牛的消化系統很特別，一共有幾個胃室來幫忙反芻消化？", opts: ["1 個", "2 個", "3 個", "4 個"], ans: 3, note: "牛有瘤胃、蜂巢胃、重瓣胃、皺胃共 4 個胃室，能分解植物纖維。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Holstein-Friesian_in_Dundee%2C_Quebec.jpg/960px-Holstein-Friesian_in_Dundee%2C_Quebec.jpg", imageFit: "cover" },
  { q: "大部分的螃蟹走路時，習慣往哪一個方向移動？", opts: ["倒著走", "橫著走", "跳著走", "轉圈走"], ans: 1, note: "螃蟹腿部關節構造的關係，讓牠橫向左右移動最快速順暢。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Cancer_pagurus.jpg/960px-Cancer_pagurus.jpg", imageFit: "cover" },
  { q: "地球繞太陽公轉一圈，大約需要多久的時間？", opts: ["24 小時", "30 天", "180 天", "365 天"], ans: 3, note: "地球公轉一圈約需 365 天，也就是我們說的一年。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Meteosat-12-fci-march-equinox-2025-noon.jpg/960px-Meteosat-12-fci-march-equinox-2025-noon.jpg", imageFit: "contain" },
  { q: "雨後出現的彩虹，一般情況下「最外側」是什麼顏色？", opts: ["紫色", "藍色", "紅色", "綠色"], ans: 2, note: "彩虹由外而內依序是紅、橙、黃、綠、藍、靛、紫，紅色在最外側。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/58/Dispersive_prism.png/960px-Dispersive_prism.png", imageFit: "contain" },
  { q: "植物主要靠哪一個器官來吸收土壤裡的水分與礦物質？", opts: ["花瓣", "葉子", "根", "果實"], ans: 2, note: "根部尤其是細小的根毛，能大大增加吸收水分和養分的表面積。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Container_garden_on_front_porch.jpg/960px-Container_garden_on_front_porch.jpg", imageFit: "cover" },
  { q: "仙人掌身上尖尖的「針刺」，其實是由植物的哪個部分演變來的？", opts: ["根", "花", "果實", "葉子"], ans: 3, note: "為了減少沙漠中水分蒸發並保護自己，仙人掌的葉子退化成了針刺。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Top_Chin_Cactus_Ooty_Jun25_A7CR_05768-856_zsp.jpg/960px-Top_Chin_Cactus_Ooty_Jun25_A7CR_05768-856_zsp.jpg", imageFit: "cover" },
  { q: "人類的手指頭泡水很久會起皺紋，科學研究認為這有什麼潛在功能？", opts: ["讓皮膚更快掉色", "幫助在潮濕環境增加抓握力", "代表手指在長高", "只是完全沒有用的意外"], ans: 1, note: "神經系統控制血管收縮形成皺紋，就像輪胎排水紋路一樣能增加止滑抓力。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/39/Wrinkly_fingers.jpg/960px-Wrinkly_fingers.jpg", imageFit: "cover" },
  { q: "人體之中哪一個部位的材質「最堅硬」，甚至比骨頭還硬？", opts: ["大腿骨", "頭蓋骨", "指甲", "牙齒琺瑯質"], ans: 3, note: "包覆在牙齒最外層的琺瑯質（牙釉質）是人體最堅硬的組織。", imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Da_Vinci_Vitruve_Luc_Viatour.jpg/960px-Da_Vinci_Vitruve_Luc_Viatour.jpg", imageFit: "contain" }
];

let s1Index = 0;
let s1Locked = false;
let s1ImageToken = 0;

function initStage1() {
  closeAnswerModal();
  showScreen("screen-stage1");
  s1Index = 0;
  renderStage1Question();
}

function renderStage1Image(item, currentIndex) {
  const imgEl = document.getElementById("s1-image");
  const loaderEl = document.getElementById("s1-media-loader");
  const fallbackEl = document.getElementById("s1-media-fallback");
  const mysteryEl = document.getElementById("s1-media-mystery");
  const frameEl = document.getElementById("s1-media-wrap");
  if (!imgEl || !frameEl) return;

  const token = ++s1ImageToken;
  const fitMode = item.imageFit === "contain" ? "fit-contain" : "fit-cover";

  imgEl.classList.remove("is-loaded", "fit-cover", "fit-contain");
  imgEl.classList.add(fitMode);
  imgEl.alt = item.q || "冷知識題目配圖";
  imgEl.dataset.retried = "0";
  if (fallbackEl) fallbackEl.classList.add("hidden");

  // 多種動物選一題型：不顯示圖片，僅顯示紅色問號以免顯露答案
  if (item.mysteryQuestionMark) {
    imgEl.onload = null;
    imgEl.onerror = null;
    imgEl.removeAttribute("src");
    imgEl.style.display = "none";
    if (loaderEl) loaderEl.classList.add("hidden");
    if (mysteryEl) mysteryEl.classList.remove("hidden");

    const nextItem = triviaQuestions[currentIndex + 1];
    if (nextItem && nextItem.imageUrl && typeof Image !== "undefined") {
      const preload = new Image();
      preload.referrerPolicy = "no-referrer";
      preload.src = nextItem.imageUrl;
    }
    return;
  }

  if (mysteryEl) mysteryEl.classList.add("hidden");
  imgEl.style.display = "";
  if (loaderEl) loaderEl.classList.remove("hidden");

  if (!item.imageUrl) {
    imgEl.style.display = "none";
    if (loaderEl) loaderEl.classList.add("hidden");
    if (fallbackEl) fallbackEl.classList.remove("hidden");
    return;
  }

  imgEl.onload = () => {
    if (token !== s1ImageToken) return;
    imgEl.classList.add("is-loaded");
    if (loaderEl) loaderEl.classList.add("hidden");
    if (fallbackEl) fallbackEl.classList.add("hidden");

    // 輕量預載下一題圖片，提升切題流暢度
    const nextItem = triviaQuestions[currentIndex + 1];
    if (nextItem && nextItem.imageUrl && typeof Image !== "undefined") {
      const preload = new Image();
      preload.referrerPolicy = "no-referrer";
      preload.src = nextItem.imageUrl;
    }
  };

  imgEl.onerror = () => {
    if (token !== s1ImageToken) return;
    // Wikimedia 雙節點備援：upload 失敗時自動嘗試 thumb 節點一次
    if (
      imgEl.dataset.retried === "0" &&
      item.imageUrl.includes("upload.wikimedia.org/wikipedia/commons/thumb/")
    ) {
      imgEl.dataset.retried = "1";
      imgEl.src = item.imageUrl.replace("https://upload.wikimedia.org/", "https://thumb.wikimedia.org/");
      return;
    }
    imgEl.style.display = "none";
    if (loaderEl) loaderEl.classList.add("hidden");
    if (fallbackEl) fallbackEl.classList.remove("hidden");
  };

  imgEl.src = item.imageUrl;
}

function renderStage1Question() {
  s1Locked = false;
  closeAnswerModal();
  const item = triviaQuestions[s1Index];
  document.getElementById("s1-progress").textContent = `第 ${s1Index + 1} / ${triviaQuestions.length} 題`;
  renderStage1Image(item, s1Index);
  document.getElementById("s1-question").textContent = item.q;

  const optionsEl = document.getElementById("s1-options");
  optionsEl.innerHTML = "";
  const labels = ["A", "B", "C", "D"];
  item.opts.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.type = "button";
    btn.textContent = `${labels[idx]}. ${optText}`;
    btn.onclick = () => checkStage1Answer(idx, btn);
    optionsEl.appendChild(btn);
  });
}

function checkStage1Answer(selectedIdx, btnElement) {
  if (s1Locked) return;
  s1Locked = true;
  clearFocus(btnElement);

  const item = triviaQuestions[s1Index];
  const allBtns = document.querySelectorAll("#s1-options .option-btn");
  allBtns.forEach(b => (b.disabled = true));

  const isCorrect = selectedIdx === item.ans;
  if (isCorrect) {
    playCorrect();
    btnElement.classList.add("correct");
  } else {
    playWrong();
    btnElement.classList.add("wrong");
    allBtns[item.ans]?.classList.add("correct");
  }

  const isLast = s1Index >= triviaQuestions.length - 1;
  openAnswerModal({
    icon: isCorrect ? "🎉" : "😅",
    title: isCorrect ? "答對了！" : `答錯囉！正解是：${item.opts[item.ans]}`,
    isCorrect,
    explanation: item.note,
    nextLabel: isLast ? "完成本關 🏆" : "下一題 ➔",
    onNext: () => nextStage1Question()
  });
}

function nextStage1Question() {
  if (!s1Locked) return;
  s1Index++;
  if (s1Index < triviaQuestions.length) {
    renderStage1Question();
  } else {
    showResultModal("🧠 第一關挑戰完成！", `你已經完成全部 ${triviaQuestions.length} 題冷知識大考驗！`, {
      context: "s1",
      showReplay: false,
      showNextRound: false
    });
  }
}

// ==========================================
// STAGE 2：記憶翻牌（一般版／惡魔版共用 3 回合）
// ==========================================
let s2IsDevil = false;
let s2Round = 0;
let s2PeekLeft = 2;
let s2BoardLocked = true;
let s2SwapRafId = null;
let flippedCards = [];
let matchedPairs = 0;

// 惡魔版第二關專屬柔和清晰倒數音效（避免使用刺耳的高音量 tick.wav）
function playDevilStage2Tick(secondsLeft) {
  ensureAudio();
  if (secondsLeft <= 3) {
    playTone(1046.5, 0.085, "triangle", 0.18, 0);
  } else {
    playTone(880, 0.075, "triangle", 0.14, 0);
  }
}

function getS2Configs() {
  return s2IsDevil
    ? [
        { pairs: 4, name: "惡魔第 1 回合：動物混亂（4對）", tabName: "1. 動物混亂（4對）", pool: animalPool, preview: 5, swaps: 2, peek: 2, swapMs: 550 },
        { pairs: 4, name: "惡魔第 2 回合：水果風暴（4對）", tabName: "2. 水果風暴（4對）", pool: fruitPool, preview: 4, swaps: 3, peek: 1, swapMs: 420 },
        { pairs: 6, name: "惡魔第 3 回合：終極煉獄（6對）", tabName: "3. 終極煉獄（6對）", pool: mixedPool, preview: 5, swaps: 4, peek: 0, swapMs: 320 }
      ]
    : [
        { pairs: 4, name: "第 1 回合：可愛動物（4對）", tabName: "1. 可愛動物（4對）", pool: animalPool, preview: 5, swaps: 0, peek: 2, swapMs: 550 },
        { pairs: 4, name: "第 2 回合：繽紛水果（4對）", tabName: "2. 繽紛水果（4對）", pool: fruitPool, preview: 6, swaps: 0, peek: 2, swapMs: 550 },
        { pairs: 6, name: "第 3 回合：綜合挑戰（6對）", tabName: "3. 綜合挑戰（6對）", pool: mixedPool, preview: 8, swaps: 0, peek: 2, swapMs: 550 }
      ];
}

function updateDevilStopwatch({ label, value, unit = "秒", state = "" }) {
  const box = document.getElementById("d2-stopwatch");
  const labelEl = document.getElementById("d2-stopwatch-label");
  const numEl = document.getElementById("d2-stopwatch-num");
  const unitEl = document.getElementById("d2-stopwatch-unit");
  if (!box) return;

  box.classList.toggle("hidden", !s2IsDevil);
  if (!s2IsDevil) return;

  box.classList.toggle("is-urgent", state === "urgent");
  box.classList.toggle("is-swapping", state === "swapping");
  box.classList.toggle("is-ready", state === "ready");

  if (labelEl) labelEl.textContent = label;
  if (numEl) numEl.textContent = String(value);
  if (unitEl) {
    unitEl.textContent = unit;
    unitEl.classList.toggle("hidden", !unit);
  }
}

function syncDevilStage2Controls() {
  const screenEl = document.getElementById("screen-stage2");
  const dockEl = document.getElementById("d2-action-dock");
  const stopwatchEl = document.getElementById("d2-stopwatch");

  screenEl?.classList.toggle("devil-s2-mode", s2IsDevil);
  dockEl?.classList.toggle("hidden", !s2IsDevil);
  stopwatchEl?.classList.toggle("hidden", !s2IsDevil);

  const peekSpan = document.getElementById("peek-count");
  if (peekSpan) peekSpan.textContent = String(s2PeekLeft);

  if (!s2IsDevil) return;

  const peekCountEl = document.getElementById("d2-peek-count");
  const btnPeek = document.getElementById("btn-d2-peek");

  if (peekCountEl) peekCountEl.textContent = String(s2PeekLeft);

  const unmatchedCount = document.querySelectorAll("#memory-board .mem-card:not(.matched)").length;
  if (btnPeek) {
    btnPeek.disabled = s2BoardLocked || s2PeekLeft <= 0 || unmatchedCount < 2;
  }
}

function updateRoundTabs() {
  const configs = getS2Configs();
  for (let i = 0; i < 3; i++) {
    const tabEl = document.getElementById(`round-tab-${i}`);
    if (tabEl) {
      tabEl.textContent = configs[i].tabName;
      tabEl.classList.toggle("active", i === s2Round);
      tabEl.classList.toggle("devil-tab", s2IsDevil);
    }
  }
  const pill = document.getElementById("s2-difficulty-pill");
  if (pill) {
    pill.classList.add("hidden");
  }
  syncDevilStage2Controls();
}

function initStage2(isDevil = false) {
  s2IsDevil = isDevil;
  s2Round = 0;
  showScreen("screen-stage2");
  updateRoundTabs();
  setupMemoryRound();
}

function selectMemoryRound(roundIdx) {
  if (roundIdx < 0 || roundIdx > 2) return;
  clearAllTimers();
  s2Round = roundIdx;
  updateRoundTabs();
  setupMemoryRound();
}

function replayCurrentRound() {
  document.getElementById("modal-result")?.classList.add("hidden");
  clearAllTimers();
  setupMemoryRound();
}

function goNextMemoryRound() {
  document.getElementById("modal-result")?.classList.add("hidden");
  if (s2Round < 2) {
    selectMemoryRound(s2Round + 1);
  } else {
    goHome();
  }
}

function updateStage2StatusDisplay() {
  const cfg = getS2Configs()[s2Round];
  if (!s2IsDevil) {
    const el = document.getElementById("s2-status");
    if (el) {
      el.className = "pill highlight";
      el.textContent = `已配對：${matchedPairs} / ${cfg.pairs} 對`;
    }
  }
  syncDevilStage2Controls();
}

function syncMemoryBoardCardNumbers() {
  const board = document.getElementById("memory-board");
  if (!board) return;
  Array.from(board.children).forEach((c, newIdx) => {
    c.dataset.index = String(newIdx);
    const backEl = c.querySelector(".card-back");
    if (backEl) backEl.textContent = String(newIdx + 1);
  });
}

function setupMemoryRound() {
  clearAllTimers();
  const roundGen = timerGeneration;
  flippedCards = [];
  matchedPairs = 0;
  s2BoardLocked = true;

  const cfg = getS2Configs()[s2Round];
  s2PeekLeft = cfg.peek;
  document.getElementById("s2-round").textContent = cfg.name;
  document.getElementById("peek-count").textContent = String(s2PeekLeft);
  const btnPeek = document.getElementById("btn-peek");
  btnPeek.disabled = true;

  const shuffledPool = shuffled(cfg.pool);
  const chosen = shuffledPool.slice(0, cfg.pairs);
  const deck = shuffled([...chosen, ...chosen]);

  const board = document.getElementById("memory-board");
  board.classList.toggle("angel-s2", !s2IsDevil);
  board.classList.toggle("grid-6pairs", cfg.pairs >= 6);
  board.classList.remove("round-clear", "is-shuffling");
  board.style.gridTemplateColumns = "repeat(4, 1fr)";
  board.innerHTML = "";

  deck.forEach((item, index) => {
    const cardNum = index + 1;
    const card = document.createElement("div");
    card.className = "mem-card flipped";
    card.dataset.label = item.label;
    card.dataset.index = String(index);
    card.style.setProperty("--card-idx", String(index));
    card.innerHTML = renderCardHTML("", item.emoji, item.label, cardNum, item.color);
    card.onclick = () => onCardClick(card);
    board.appendChild(card);
  });

  syncDevilStage2Controls();

  let previewSec = cfg.preview;
  const statusEl = document.getElementById("s2-status");

  if (s2IsDevil) {
    updateDevilStopwatch({
      label: "記憶預覽倒數",
      value: previewSec,
      unit: "秒",
      state: previewSec <= 3 ? "urgent" : ""
    });
  } else {
    statusEl.className = "pill warning";
    statusEl.textContent = `👀 記憶預覽：${previewSec} 秒`;
  }

  waitForImages(board, () => {
    if (roundGen !== timerGeneration) return;
    if (s2IsDevil) {
      playDevilStage2Tick(previewSec);
    }
    const previewTimer = setInterval(() => {
      if (roundGen !== timerGeneration) {
        clearInterval(previewTimer);
        return;
      }
      previewSec--;
      if (previewSec > 0) {
        if (s2IsDevil) {
          updateDevilStopwatch({
            label: "記憶預覽倒數",
            value: previewSec,
            unit: "秒",
            state: previewSec <= 3 ? "urgent" : ""
          });
          playDevilStage2Tick(previewSec);
        } else {
          statusEl.textContent = `👀 記憶預覽：${previewSec} 秒`;
          if (previewSec <= 3) playUrgentTick(previewSec === 1);
        }
      } else {
        clearInterval(previewTimer);
        playFlip();
        document.querySelectorAll("#memory-board .mem-card").forEach(c => c.classList.remove("flipped"));

        if (s2IsDevil && cfg.swaps > 0) {
          // 蓋牌後自動以瑪利歐派對風格依序換位（第1回合2對、第2回合3對、第3回合4對）
          updateDevilStopwatch({
            label: "準備換位",
            value: 0,
            unit: "秒",
            state: "swapping"
          });
          const shuffleT = setTimeout(() => {
            if (roundGen !== timerGeneration) return;
            performDevilAutoShuffles(cfg.swaps, roundGen);
          }, 600);
          activeTimeouts.push(shuffleT);
        } else {
          s2BoardLocked = false;
          btnPeek.disabled = s2PeekLeft <= 0;
          if (s2IsDevil) {
            updateDevilStopwatch({
              label: "開始翻牌",
              value: 0,
              unit: "秒",
              state: "ready"
            });
          }
          updateStage2StatusDisplay();
        }
      }
    }, 1000);
    activeIntervals.push(previewTimer);
  });
}

// 惡魔版第二關專屬：《瑪利歐派對》風格有節奏分段平滑弧線換位動畫
function animateSingleCardPairSwap(cardA, cardB, myGen, onDone) {
  const board = document.getElementById("memory-board");
  if (!board || !cardA || !cardB || myGen !== timerGeneration) return;

  // 先以原始未縮放位置計算中心距離，確保視覺終點與 DOM 槽位 100% 吻合
  const rectA = cardA.getBoundingClientRect();
  const rectB = cardB.getBoundingClientRect();
  const dx = (rectB.left + rectB.width / 2) - (rectA.left + rectA.width / 2);
  const dy = (rectB.top + rectB.height / 2) - (rectA.top + rectA.height / 2);
  const dist = Math.hypot(dx, dy) || 1;

  // 垂直法向量產生清楚的上下交錯弧線路徑，兩張牌絕不直線重疊穿透
  const px = -dy / dist;
  const py = dx / dist;
  const arcAmp = Math.min(74, Math.max(42, dist * 0.24));

  // 階段 1：高亮抬起（讓學生一眼鎖定即將移動的兩張牌）
  playSwapSound();
  cardA.classList.add("swap-preparing");
  cardB.classList.add("swap-preparing");

  const prepT = setTimeout(() => {
    if (myGen !== timerGeneration) return;

    cardA.classList.remove("swap-preparing");
    cardB.classList.remove("swap-preparing");
    cardA.classList.add("swapping");
    cardB.classList.add("swapping");

    cardA.style.transition = "none";
    cardB.style.transition = "none";
    cardA.style.zIndex = "36";
    cardB.style.zIndex = "34";

    // 階段 2：慢速平滑弧線滑動交錯（900ms easeInOutCubic）
    const glideMs = 900;
    const startTs = performance.now();

    function stepFrame(now) {
      if (myGen !== timerGeneration) {
        s2SwapRafId = null;
        return;
      }

      const t = Math.min(1, (now - startTs) / glideMs);
      const ease = t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const bulge = Math.sin(Math.PI * t);
      const scale = 1 + 0.08 * bulge;
      const tilt = 5.5 * bulge;

      const xA = dx * ease + px * arcAmp * bulge;
      const yA = dy * ease + py * arcAmp * bulge;
      const xB = -dx * ease - px * arcAmp * bulge;
      const yB = -dy * ease - py * arcAmp * bulge;

      cardA.style.transform = `translate3d(${xA.toFixed(2)}px, ${yA.toFixed(2)}px, 0) scale(${scale.toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
      cardB.style.transform = `translate3d(${xB.toFixed(2)}px, ${yB.toFixed(2)}px, 0) scale(${scale.toFixed(3)}) rotate(${(-tilt).toFixed(2)}deg)`;

      if (t < 1) {
        s2SwapRafId = requestAnimationFrame(stepFrame);
      } else {
        s2SwapRafId = null;

        // 階段 3：正式交換 DOM 節點，確保視覺位置、牌背編號與實際點擊結果 100% 一致
        const placeholder = document.createElement("div");
        board.insertBefore(placeholder, cardA);
        board.insertBefore(cardA, cardB);
        board.insertBefore(cardB, placeholder);
        board.removeChild(placeholder);

        [cardA, cardB].forEach(c => {
          c.style.transition = "none";
          c.style.transform = "";
          c.style.zIndex = "";
          c.classList.remove("swapping", "swap-preparing");
          void c.offsetWidth;
          c.style.transition = "";
          c.classList.add("swap-landed");
        });

        syncMemoryBoardCardNumbers();

        // 輕微抵達彈跳與停頓，再通知下一步
        const landT = setTimeout(() => {
          if (myGen !== timerGeneration) return;
          cardA.classList.remove("swap-landed");
          cardB.classList.remove("swap-landed");
          onDone();
        }, 260);
        activeTimeouts.push(landT);
      }
    }

    s2SwapRafId = requestAnimationFrame(stepFrame);
  }, 220);
  activeTimeouts.push(prepT);
}

// 蓋牌後自動依序進行多組瑪利歐派對式換位，結束穩定後才開放選牌
function performDevilAutoShuffles(totalSwaps, myGen) {
  const board = document.getElementById("memory-board");
  if (!board || myGen !== timerGeneration) return;

  const cards = Array.from(board.children);
  if (cards.length < 2 || totalSwaps <= 0) {
    s2BoardLocked = false;
    board.classList.remove("is-shuffling");
    updateDevilStopwatch({
      label: "開始翻牌",
      value: 0,
      unit: "秒",
      state: "ready"
    });
    syncDevilStage2Controls();
    return;
  }

  s2BoardLocked = true;
  board.classList.add("is-shuffling");
  syncDevilStage2Controls();

  // 優先挑選不重複的牌組進行連續換位，並避免相鄰兩步剛好換回同一對
  const swapPairs = [];
  let unusedPool = shuffled(cards);
  let lastPair = null;

  for (let i = 0; i < totalSwaps; i++) {
    if (unusedPool.length < 2) {
      unusedPool = shuffled(cards);
    }
    let cardA = unusedPool.shift();
    let cardB = unusedPool.shift();
    if (
      lastPair &&
      ((cardA === lastPair[0] && cardB === lastPair[1]) ||
        (cardA === lastPair[1] && cardB === lastPair[0]))
    ) {
      const alt = cards.find(c => c !== cardA && c !== cardB);
      if (alt) cardB = alt;
    }
    swapPairs.push([cardA, cardB]);
    lastPair = [cardA, cardB];
  }

  function runPairStep(stepIdx) {
    if (myGen !== timerGeneration) return;
    if (stepIdx >= swapPairs.length) {
      const settleT = setTimeout(() => {
        if (myGen !== timerGeneration) return;
        board.classList.remove("is-shuffling");
        s2BoardLocked = false;
        updateDevilStopwatch({
          label: "開始翻牌",
          value: 0,
          unit: "秒",
          state: "ready"
        });
        syncDevilStage2Controls();
      }, 280);
      activeTimeouts.push(settleT);
      return;
    }

    updateDevilStopwatch({
      label: "惡魔換位中",
      value: `${stepIdx + 1} / ${swapPairs.length}`,
      unit: "",
      state: "swapping"
    });

    const [cardA, cardB] = swapPairs[stepIdx];
    animateSingleCardPairSwap(cardA, cardB, myGen, () => {
      if (myGen !== timerGeneration) return;
      if (stepIdx + 1 < swapPairs.length) {
        const pauseT = setTimeout(() => {
          runPairStep(stepIdx + 1);
        }, 360);
        activeTimeouts.push(pauseT);
      } else {
        runPairStep(stepIdx + 1);
      }
    });
  }

  runPairStep(0);
}

function onCardClick(card) {
  if (s2BoardLocked) return;
  if (card.classList.contains("flipped") || card.classList.contains("matched")) return;

  playFlip();
  card.classList.add("flipped");
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    s2BoardLocked = true;
    syncDevilStage2Controls();
    const cfg = getS2Configs()[s2Round];
    const [c1, c2] = flippedCards;
    if (c1.dataset.label === c2.dataset.label) {
      playCorrect();
      c1.classList.add("matched");
      c2.classList.add("matched");
      if (!s2IsDevil) {
        c1.classList.add("match-pop");
        c2.classList.add("match-pop");
        const popT = setTimeout(() => {
          c1.classList.remove("match-pop");
          c2.classList.remove("match-pop");
        }, 620);
        activeTimeouts.push(popT);
      }
      flippedCards = [];
      matchedPairs++;
      s2BoardLocked = false;
      updateStage2StatusDisplay();

      if (matchedPairs === cfg.pairs) {
        document.getElementById("btn-peek").disabled = true;
        if (s2IsDevil) {
          s2BoardLocked = true;
          syncDevilStage2Controls();
          updateDevilStopwatch({
            label: "回合完成",
            value: "✓",
            unit: "",
            state: "ready"
          });
        } else {
          const board = document.getElementById("memory-board");
          if (board) board.classList.add("round-clear");
          const statusEl = document.getElementById("s2-status");
          if (statusEl) {
            statusEl.className = "pill celebrate";
            statusEl.textContent = `🎉 ${cfg.name} 全數配對完成！`;
          }
        }
        const t = setTimeout(() => {
          showResultModal(
            `🃏 ${cfg.name} 完成！`,
            "太棒了！成功配對了全部可愛卡片！",
            {
              context: s2IsDevil ? "devil-s2" : "normal-s2",
              showReplay: true,
              showNextRound: s2Round < 2
            }
          );
        }, s2IsDevil ? 700 : 900);
        activeTimeouts.push(t);
      }
    } else {
      playWrong();
      if (!s2IsDevil) {
        const shakeT = setTimeout(() => {
          c1.classList.add("mismatch-shake");
          c2.classList.add("mismatch-shake");
        }, 220);
        activeTimeouts.push(shakeT);
      }
      const t = setTimeout(() => {
        playFlip();
        c1.classList.remove("flipped", "mismatch-shake");
        c2.classList.remove("flipped", "mismatch-shake");
        flippedCards = [];
        s2BoardLocked = false;
        syncDevilStage2Controls();
      }, 1100);
      activeTimeouts.push(t);
    }
  }
}

function triggerPeek() {
  if (s2BoardLocked || s2PeekLeft <= 0) return;
  const unmatched = document.querySelectorAll("#memory-board .mem-card:not(.matched)");
  if (unmatched.length < 2) return;

  s2PeekLeft--;
  document.getElementById("peek-count").textContent = String(s2PeekLeft);
  const btnPeek = document.getElementById("btn-peek");
  btnPeek.disabled = true;
  s2BoardLocked = true;
  syncDevilStage2Controls();

  flippedCards = [];
  unmatched.forEach(c => {
    c.classList.add("flipped");
    if (!s2IsDevil) c.classList.add("peeking");
  });

  let peekSec = 3;
  const statusEl = document.getElementById("s2-status");
  if (s2IsDevil) {
    updateDevilStopwatch({
      label: "偷看倒數",
      value: peekSec,
      unit: "秒",
      state: "urgent"
    });
    playDevilStage2Tick(peekSec);
  } else {
    statusEl.className = "pill warning";
    statusEl.textContent = `👁️ 偷看時間：${peekSec} 秒`;
  }

  const peekGen = timerGeneration;
  const peekTimer = setInterval(() => {
    if (peekGen !== timerGeneration) {
      clearInterval(peekTimer);
      return;
    }
    peekSec--;
    if (peekSec > 0) {
      if (s2IsDevil) {
        updateDevilStopwatch({
          label: "偷看倒數",
          value: peekSec,
          unit: "秒",
          state: "urgent"
        });
        playDevilStage2Tick(peekSec);
      } else {
        statusEl.textContent = `👁️ 偷看時間：${peekSec} 秒`;
        playUrgentTick(false);
      }
    } else {
      clearInterval(peekTimer);
      playFlip();
      unmatched.forEach(c => c.classList.remove("flipped", "peeking"));
      s2BoardLocked = false;
      btnPeek.disabled = s2PeekLeft <= 0;
      if (s2IsDevil) {
        updateDevilStopwatch({
          label: "開始翻牌",
          value: 0,
          unit: "秒",
          state: "ready"
        });
      }
      updateStage2StatusDisplay();
    }
  }, 1000);
  activeIntervals.push(peekTimer);
}

function triggerShuffle() {
  playShuffleSound();
  selectMemoryRound(s2Round);
}

// ==========================================
// 惡魔版第三關獨立題庫（15 題日常語詞諧音，與一般版第三關完全分離）
// ==========================================
const s1DevilQuestions = [
  {
    file: "devil-homophone-01", emoji: "🐗", ansText: "無聊", hintInitials: "ㄨㄌ",
    breakdown: "「無＋獠」諧音",
    design: "一隻沒有「獠」牙的小野豬照著鏡子，托腮一臉放空發呆（「無獠」諧音「無聊」）。畫面刻意把原本該長獠牙的嘴角留白，讓學生一眼聯想到「無獠」。"
  },
  {
    file: "devil-homophone-02", emoji: "🍕", ansText: "得意", hintInitials: "ㄉㄧ",
    breakdown: "「德＋義」諧音",
    design: "一片德國國旗配色的披薩（或戴著德國啤酒節帽子的義大利麵），雙手叉腰、戴墨鏡露出一臉驕傲神氣的表情（「德＋義」諧音「得意」）。"
  },
  {
    file: "devil-homophone-03", emoji: "🪙", ansText: "緊張", hintInitials: "ㄐㄓ",
    breakdown: "「金＋章」諧音",
    design: "一顆閃閃發光的純金印章，站在懸崖邊緣（或考場門口）滿頭大汗、雙腿發抖（「金＋章」諧音「緊張」）。"
  },
  {
    file: "devil-homophone-04", emoji: "🍓", ansText: "倒楣", hintInitials: "ㄉㄇ",
    breakdown: "「倒＋莓」諧音",
    design: "一顆紅通通的草莓四腳朝天絆倒在地上，頭頂還飄著一朵小烏雲（「倒＋莓」諧音「倒楣」）。",
    tip: "若學生寫出同音異字（如「倒霉」與「倒楣」），建議皆判定得分。"
  },
  {
    file: "devil-homophone-05", emoji: "🪡", ansText: "認真", hintInitials: "ㄖㄓ",
    breakdown: "「人＋針」諧音",
    design: "一根擬人化的金屬縫衣針戴著粗框眼鏡，正在書桌前埋頭苦讀寫筆記（「人＋針」諧音「認真」）。"
  },
  {
    file: "devil-homophone-06", emoji: "🥤", ansText: "可愛", hintInitials: "ㄎㄞ",
    breakdown: "「可＋愛」諧音",
    design: "一罐冰涼的可樂雙手捧著一顆粉紅大愛心，臉紅害羞地微笑（「可＋愛」組成「可愛」）。"
  },
  {
    file: "devil-homophone-07", emoji: "🎣", ansText: "勇敢", hintInitials: "ㄩㄍ",
    breakdown: "「泳＋桿」諧音",
    design: "一根穿著泳褲、戴蛙鏡的釣魚竿，站在高台跳水板上挺胸準備勇敢一躍（「泳＋桿」諧音「勇敢」）。"
  },
  {
    file: "devil-homophone-08", emoji: "🍪", ansText: "大方", hintInitials: "ㄉㄈ",
    breakdown: "「大＋方」諧音",
    design: "一塊體積巨大的正方形方塊酥（或巨大魔術方塊），正豪邁地把身上的餅乾分送給大家（「大＋方」組成「大方」）。"
  },
  {
    file: "devil-homophone-09", emoji: "👾", ansText: "奇怪", hintInitials: "ㄑㄍ",
    breakdown: "「騎＋怪」諧音",
    design: "一位小騎士正騎在一隻長相滑稽、有三隻眼睛的綠色小怪獸背上（「騎＋怪」諧音「奇怪」）。"
  },
  {
    file: "devil-homophone-10", emoji: "🍰", ansText: "高興", hintInitials: "ㄍㄒ",
    breakdown: "「糕＋星」諧音",
    design: "一塊草莓鮮奶油蛋糕（糕）與一顆黃色五角星星（星）手牽手一起跳起來歡呼（「糕＋星」諧音「高興」）。"
  },
  {
    file: "devil-homophone-11", emoji: "🌲", ansText: "輕鬆", hintInitials: "ㄑㄙ",
    breakdown: "「青＋松」諧音",
    design: "一棵翠綠色的松樹正躺在海灘吊床上喝椰子汁、戴墨鏡悠閒曬太陽（「青＋松」諧音「輕鬆」）。"
  },
  {
    file: "devil-homophone-12", emoji: "🥒", ansText: "辛苦", hintInitials: "ㄒㄎ",
    breakdown: "「心＋苦」諧音",
    design: "一顆紅心正在大口咬著綠色的山苦瓜，表情皺成一團、額頭流下汗水（「心＋苦」組成「辛苦」）。"
  },
  {
    file: "devil-homophone-13", emoji: "🐌", ansText: "浪漫", hintInitials: "ㄌㄇ",
    breakdown: "「浪＋慢」諧音",
    design: "藍色海浪旁邊，一隻背著殼的小蝸牛正在沙灘上慢慢散步、周圍飄著粉紅泡泡（「浪＋慢」諧音「浪漫」）。"
  },
  {
    file: "devil-homophone-14", emoji: "🥬", ansText: "天才", hintInitials: "ㄊㄘ",
    breakdown: "「甜＋菜」諧音",
    design: "一顆穿著學士服、拿著第一名獎盃的甜菜根（或撒滿糖霜的白菜），散發智慧光芒（「甜＋菜」諧音「天才」）。"
  },
  {
    file: "devil-homophone-15", emoji: "🧶", ansText: "羨慕", hintInitials: "ㄒㄇ",
    breakdown: "「線＋木」諧音",
    design: "一捆毛線球與一塊小木頭並排坐著，眼冒愛心盯著旁邊吃大餐的人流口水（「線＋木」諧音「羨慕」）。"
  },
];

// ==========================================
// STAGE 3：瘋狂看圖猜謎（一般版原版 45 題，四大主題順序編排）
// 題庫來源：玩咖出任務_第一關題庫與選項總表.docx；圖片對應 images.zip（與惡魔版完全分離）
// 註：第 4 題「事事順利」對應 images/事事如意.jpg；第 22 題「一箭雙鵰」對應 images/一箭雙雕.jpg
// ==========================================
const pictureQuiz = [
  // 1~15：日常語詞諧音（15 題）
  { category: "日常語詞諧音", file: "焦慮", emoji: "🍌😰", macro: false, opts: ["焦慮", "緊張", "疲倦", "害羞"], ansText: "焦慮", explain: "綠色香蕉在廚房流淚發抖冒冷汗＝「蕉綠」諧音「焦慮」。" },
  { category: "日常語詞諧音", file: "肌肉", emoji: "🐓💪", macro: false, opts: ["肌肉", "雞排", "力量", "健身"], ansText: "肌肉", explain: "健美大公雞在健身房穿著背心舉啞鈴秀二頭肌＝「雞肉」諧音「肌肉」。" },
  { category: "日常語詞諧音", file: "開心", emoji: "🔑❤️", macro: false, opts: ["開心", "心動", "熱情", "浪漫"], ansText: "開心", explain: "金色鑰匙打開一顆燦笑發光的紅心＝「開＋心」組成「開心」。" },
  { category: "日常語詞諧音", file: "事事如意", emoji: "🍅👍", macro: false, opts: ["事事順利", "好運連連", "心想事成", "大吉大利"], ansText: "事事順利", explain: "披著紅色超人披風比出大拇指讚的橘紅柿子＝「柿柿順利」諧音「事事順利」。" },
  { category: "日常語詞諧音", file: "寧靜", emoji: "🍋🎧", macro: false, opts: ["寧靜", "專心", "放鬆", "悠閒"], ansText: "寧靜", explain: "戴耳罩式耳機安靜看書的檸檬＝「檸靜」諧音「寧靜」。" },
  { category: "日常語詞諧音", file: "馬賽克", emoji: "🐴🟦", macro: false, opts: ["馬賽克", "斑馬線", "拼圖", "像素"], ansText: "馬賽克", explain: "草原上的駿馬身體變成立體像素方塊＝「馬＋賽克」。" },
  { category: "日常語詞諧音", file: "舉重", emoji: "🍊🏋️", macro: false, opts: ["舉重", "推舉", "硬舉", "重訓"], ansText: "舉重", explain: "努力舉大槓鈴冒汗的橘子＝「橘重」諧音「舉重」。" },
  { category: "日常語詞諧音", file: "冷靜", emoji: "🧊🍵", macro: false, opts: ["冷靜", "涼爽", "清醒", "沉著"], ansText: "冷靜", explain: "晶瑩剔透的冰塊戴著耳機在沙發上安靜喝熱茶＝「冷＋靜」組成「冷靜」。" },
  { category: "日常語詞諧音", file: "聰明", emoji: "🧅💡", macro: false, opts: ["聰明", "靈感", "機智", "學霸"], ansText: "聰明", explain: "大蔥戴博士帽、頭頂亮起大燈泡＝「蔥＋明」諧音「聰明」。" },
  { category: "日常語詞諧音", file: "生氣", emoji: "🥬😤", macro: false, opts: ["生氣", "發火", "氣呼呼", "賭氣"], ansText: "生氣", explain: "綠色結球生菜鼓起紅通通腮幫子、頭頂冒出白煙＝「生＋氣」組成「生氣」。" },
  { category: "日常語詞諧音", file: "小心", emoji: "🔍❤️", macro: false, opts: ["小心", "細心", "留意", "謹慎"], ansText: "小心", explain: "黃銅放大鏡底下照著一顆精緻的迷你小愛心＝「小＋心」組成「小心」。" },
  { category: "日常語詞諧音", file: "犀利", emoji: "🍐🕶️", macro: false, opts: ["犀利", "精明", "老練", "俐落"], ansText: "犀利", explain: "穿筆挺黑西裝打領帶、戴墨鏡雙手抱胸的梨子特務＝「西＋梨」諧音「犀利」。" },
  { category: "日常語詞諧音", file: "傻眼", emoji: "🏖️👀", macro: false, opts: ["傻眼", "驚呆", "錯愕", "發愣"], ansText: "傻眼", explain: "一堆黃色細沙旁邊放著一雙瞪大的眼睛＝「沙＋眼」諧音「傻眼」。" },
  { category: "日常語詞諧音", file: "離譜", emoji: "🍐🎼", macro: false, opts: ["離譜", "誇張", "荒唐", "扯淡"], ansText: "離譜", explain: "對著亂飛五線譜大吃一驚的梨子＝「梨＋譜」諧音「離譜」。" },
  { category: "日常語詞諧音", file: "白目", emoji: "🍚👀", macro: false, opts: ["白目", "迷糊", "呆萌", "天然呆"], ansText: "白目", explain: "一碗熱騰騰的白飯上面長出一雙大眼睛＝「白＋目」組成「白目」。" },
  // 16~25：成語諧音（10 題）
  { category: "成語諧音", file: "壓力山大", emoji: "🦆🍐⛰️", macro: false, opts: ["壓力山大", "重擔在肩", "負重前行", "喘不過氣"], ansText: "壓力山大", explain: "小鴨子與梨子一起扛著一座大山＝「鴨梨山大」諧音「壓力山大」。" },
  { category: "成語諧音", file: "平平安安", emoji: "🍎🧧", macro: false, opts: ["平平安安", "出入平安", "歲歲平安", "吉祥如意"], ansText: "平平安安", explain: "抱著紅色平安符的紅蘋果＝「蘋平安安」諧音「平平安安」。" },
  { category: "成語諧音", file: "虎虎生風", emoji: "🐯💨", macro: false, opts: ["虎虎生風", "生龍活虎", "虎視眈眈", "威風凜凜"], ansText: "虎虎生風", explain: "兩隻小老虎面對面比讚、周圍吹起陣陣微風＝「虎虎生風」。" },
  { category: "成語諧音", file: "畫蛇添足", emoji: "🐍➕🦶", macro: false, opts: ["畫蛇添足", "多此一舉", "錦上添花", "弄巧成拙"], ansText: "畫蛇添足", explain: "小蛇旁邊硬要畫上好幾雙腿，多此一舉＝「畫蛇添足」。" },
  { category: "成語諧音", file: "雞飛狗跳", emoji: "🐔✈️🐶", macro: false, opts: ["雞飛狗跳", "人仰馬翻", "兵荒馬亂", "吵翻天"], ansText: "雞飛狗跳", explain: "公雞拍翅飛起、小狗跳到半空中，全場亂成一團＝「雞飛狗跳」。" },
  { category: "成語諧音", file: "狐假虎威", emoji: "🦊👑🐯", macro: false, opts: ["狐假虎威", "仗勢欺人", "借力使力", "扮豬吃老虎"], ansText: "狐假虎威", explain: "小狐狸站在巨大老虎身影前得意叉腰裝兇＝「狐假虎威」。" },
  { category: "成語諧音", file: "一箭雙雕", emoji: "🏹🦅🦅", macro: false, opts: ["一箭雙鵰", "一舉兩得", "百步穿楊", "彈無虛發"], ansText: "一箭雙鵰", explain: "一支羽箭同時射中兩隻目標＝「一箭雙鵰」。" },
  { category: "成語諧音", file: "對牛彈琴", emoji: "🐮🎻🎵", macro: false, opts: ["對牛彈琴", "牛頭不對馬嘴", "自說自話", "曲高和寡"], ansText: "對牛彈琴", explain: "對著一臉放空的乳牛認真拉琴演奏＝「對牛彈琴」。" },
  { category: "成語諧音", file: "亡羊補牢", emoji: "🐑🕳️🔧", macro: false, opts: ["亡羊補牢", "未雨綢繆", "防患未然", "痛定思痛"], ansText: "亡羊補牢", explain: "羊圈破洞後趕緊拿木板釘補圍籬＝「亡羊補牢」。" },
  { category: "成語諧音", file: "守株待兔", emoji: "🌳💤🐇", macro: false, opts: ["守株待兔", "坐享其成", "因小失大", "緣木求魚"], ansText: "守株待兔", explain: "靠在樹幹旁坐等兔子自己撞上來＝「守株待兔」。" },
  // 26~35：動物特寫（10 題・微距特寫）
  { category: "動物特寫", file: "斑馬", emoji: "🦓", macro: true, focus: "37% 47%", opts: ["斑馬", "老虎", "條紋貓", "海馬"], ansText: "斑馬", explain: "高對比黑白流線條紋局部特寫，拉遠後即可看見整隻草原斑馬。" },
  { category: "動物特寫", file: "長頸鹿", emoji: "🦒", macro: true, focus: "50% 50%", opts: ["長頸鹿", "花豹", "梅花鹿", "蟒蛇"], ansText: "長頸鹿", explain: "金黃底色搭配棕褐色多邊形網狀斑紋，拉遠後露出修長脖子的長頸鹿。" },
  { category: "動物特寫", file: "老虎", emoji: "🐯", macro: true, focus: "50% 50%", opts: ["老虎", "斑馬", "獅子", "山貓"], ansText: "老虎", explain: "橘黃色毛皮搭配粗黑橫向虎紋，拉遠後即可看見威風的大老虎。" },
  { category: "動物特寫", file: "小豬", emoji: "🐷", macro: true, focus: "50% 50%", opts: ["小豬", "兔子", "水豚", "河馬"], ansText: "小豬", explain: "粉嫩豬鼻子與兩個鼻孔、紅潤臉頰特寫，拉遠後露出圓滾滾的小豬。" },
  { category: "動物特寫", file: "烏龜", emoji: "🐢", macro: true, focus: "59% 47%", opts: ["烏龜", "穿山甲", "犰狳", "鱷魚"], ansText: "烏龜", explain: "深綠與褐色相間的六角形龜甲盾片紋理，拉遠後即可看見整隻小烏龜。" },
  { category: "動物特寫", file: "孔雀", emoji: "🦚", macro: true, focus: "43% 73%", opts: ["孔雀", "翠鳥", "蝴蝶", "金剛鸚鵡"], ansText: "孔雀", explain: "藍綠漸層金屬光澤羽毛與眼狀斑紋特寫，拉遠後露出開屏的美麗孔雀。" },
  { category: "動物特寫", file: "企鵝", emoji: "🐧", macro: true, focus: "16% 64%", opts: ["企鵝", "海豹", "海鷗", "鵜鶘"], ansText: "企鵝", explain: "黑白分明羽衣與頸側金橘色漸層紋理，拉遠後露出搖擺可愛的國王企鵝。" },
  { category: "動物特寫", file: "刺蝟", emoji: "🦔", macro: true, focus: "50% 50%", opts: ["刺蝟", "豪豬", "海膽", "仙人掌"], ansText: "刺蝟", explain: "深棕與米白交錯的尖銳硬刺特寫，拉遠後露出尖鼻頭的小刺蝟。" },
  { category: "動物特寫", file: "變色龍", emoji: "🦎", macro: true, focus: "50% 50%", opts: ["變色龍", "壁虎", "青蛙", "樹懶"], ansText: "變色龍", explain: "螺旋捲曲尾巴與色彩漸層顆粒鱗片特寫，拉遠後即可看見樹枝上的變色龍。" },
  { category: "動物特寫", file: "龍蝦", emoji: "🦞", macro: true, focus: "54% 74%", opts: ["龍蝦", "螃蟹", "章魚", "蝦姑"], ansText: "龍蝦", explain: "鮮豔紅橘色甲殼關節與節肢紋理特寫，拉遠後露出揮舞大螯的紅龍蝦。" },
  // 36~45：食物特寫（10 題・微距特寫）
  { category: "食物特寫", file: "披薩", emoji: "🍕", macro: true, focus: "50% 50%", opts: ["披薩", "蛋餅", "千層麵", "烤吐司"], ansText: "披薩", explain: "金黃融化起司與圓形紅臘腸切片特寫，拉遠後露出整片香濃起司披薩。" },
  { category: "食物特寫", file: "甜甜圈", emoji: "🍩", macro: true, focus: "50% 50%", opts: ["甜甜圈", "杯子蛋糕", "馬卡龍", "泡芙"], ansText: "甜甜圈", explain: "粉紅草莓糖霜與七彩糖針特寫，拉遠後露出圓圓的草莓甜甜圈。" },
  { category: "食物特寫", file: "西瓜", emoji: "🍉", macro: true, focus: "50% 50%", opts: ["西瓜", "火龍果", "草莓", "木瓜"], ansText: "西瓜", explain: "鮮紅多汁果肉與水滴狀黑籽特寫，拉遠後露出清涼的切片大西瓜。" },
  { category: "食物特寫", file: "壽司", emoji: "🍣", macro: true, focus: "48% 56%", opts: ["壽司", "御飯糰", "生魚片丼", "手捲"], ansText: "壽司", explain: "橘白油花鮭魚生魚片與粒粒醋飯特寫，拉遠後露出整貫鮭魚握壽司。" },
  { category: "食物特寫", file: "格子鬆餅", emoji: "🧇", macro: true, focus: "50% 50%", opts: ["格子鬆餅", "銅鑼燒", "雞蛋糕", "可麗餅"], ansText: "格子鬆餅", explain: "金黃酥脆方格凹槽烤皮特寫，拉遠後露出淋上蜂蜜與奶油的格子鬆餅。" },
  { category: "食物特寫", file: "可頌麵包", emoji: "🥐", macro: true, focus: "50% 50%", opts: ["可頌麵包", "菠蘿麵包", "吐司", "貝果"], ansText: "可頌麵包", explain: "層層酥脆蜂巢狀氣孔與焦糖色酥皮特寫，拉遠後露出牛角造型的可頌麵包。" },
  { category: "食物特寫", file: "奇異果", emoji: "🥝", macro: true, focus: "63% 79%", opts: ["奇異果", "芭樂", "酪梨", "青蘋果"], ansText: "奇異果", explain: "翠綠果肉、白色果心與放射狀黑籽圈特寫，拉遠後露出對半切開的奇異果。" },
  { category: "食物特寫", file: "提拉米蘇", emoji: "🍰", macro: true, focus: "50% 50%", opts: ["提拉米蘇", "布丁", "起司蛋糕", "奶酪"], ansText: "提拉米蘇", explain: "深棕可可粉灑面與細緻奶霜夾層特寫，拉遠後露出精緻的提拉米蘇蛋糕。" },
  { category: "食物特寫", file: "烤玉米", emoji: "🌽", macro: true, focus: "50% 50%", opts: ["烤玉米", "玉米濃湯", "小米", "地瓜"], ansText: "烤玉米", explain: "飽滿金黃玉米粒排列與焦香烤痕特寫，拉遠後露出整根竹籤烤玉米。" },
  { category: "食物特寫", file: "章魚燒", emoji: "🐙", macro: true, focus: "50% 50%", opts: ["章魚燒", "丸子湯", "煎餃", "炸花枝"], ansText: "章魚燒", explain: "金黃圓潤麵衣、深色醬汁與美乃滋擠花線條特寫，拉遠後露出船形盤章魚燒。" }
];

function parseFocusPoint(focusStr) {
  const parts = String(focusStr || "50% 50%").trim().split(/\s+/);
  const rawX = parseFloat(parts[0]);
  const rawY = parseFloat(parts[1]);
  const x = Number.isFinite(rawX) ? Math.min(100, Math.max(0, rawX)) : 50;
  const y = Number.isFinite(rawY) ? Math.min(100, Math.max(0, rawY)) : 50;
  return { x, y };
}

function buildMacroTransform(focusStr, scale) {
  const { x, y } = parseFocusPoint(focusStr);
  const origin = `${x}% ${y}%`;
  if (scale <= 1) {
    return { origin, transform: "translate(0%, 0%) scale(1)", x, y };
  }
  const desiredTx = 50 - x;
  const desiredTy = 50 - y;
  const minTx = (1 - scale) * (100 - x);
  const maxTx = (scale - 1) * x;
  const minTy = (1 - scale) * (100 - y);
  const maxTy = (scale - 1) * y;
  const tx = Math.min(maxTx, Math.max(minTx, desiredTx));
  const ty = Math.min(maxTy, Math.max(minTy, desiredTy));
  return {
    origin,
    transform: `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${scale})`,
    x,
    y
  };
}

let s3Index = 0;
let s3Phase = "guessing"; // "guessing" | "zoom15" | "zoom8" | "revealed"
let s3CurrentCorrectIdx = 0;
let s3CurrentCorrectNum = 1;

function initStage3() {
  clearAllTimers();
  closeAnswerModal();
  s3Index = 0;
  s3Phase = "guessing";
  showScreen("screen-stage3");
  renderStage3();
}

function jumpStage3Section(startIdx) {
  clearAllTimers();
  closeAnswerModal();
  s3Index = startIdx;
  s3Phase = "guessing";
  renderStage3();
}

function updateStage3Tabs() {
  let activeTab = 0;
  if (s3Index >= 35) activeTab = 3;
  else if (s3Index >= 25) activeTab = 2;
  else if (s3Index >= 15) activeTab = 1;

  for (let i = 0; i < 4; i++) {
    document.getElementById(`s3-tab-${i}`)?.classList.toggle("active", i === activeTab);
  }
}

function syncStage3Controls() {
  const btnZoom8 = document.getElementById("btn-s3-zoom8");
  const btnReveal = document.getElementById("btn-s3-reveal");
  const btnNext = document.getElementById("btn-s3-next");
  if (!btnZoom8 || !btnReveal || !btnNext) return;

  const isLast = s3Index >= pictureQuiz.length - 1;
  btnZoom8.classList.toggle("hidden", s3Phase !== "zoom15");
  btnReveal.classList.toggle("hidden", s3Phase !== "guessing" && s3Phase !== "zoom8");
  btnNext.classList.toggle("hidden", s3Phase !== "revealed");
  btnNext.textContent = isLast ? "完成本關 🏆" : "下一題 ➔";
}

function renderStage3() {
  updateStage3Tabs();

  const item = pictureQuiz[s3Index];
  s3Phase = item.macro ? "zoom15" : "guessing";

  const progressEl = document.getElementById("s3-progress");
  progressEl.className = "pill";
  progressEl.textContent = `第 ${s3Index + 1} / ${pictureQuiz.length} 題`;

  document.getElementById("s3-hint").textContent = item.macro
    ? `${item.category} ｜ 🔍 15.0× 微距特寫，分組討論猜猜看！`
    : `${item.category} ｜ 💡 分組討論，看圖猜出對應的詞語！`;

  closeAnswerModal();

  const imgBox = document.getElementById("s3-img-container");
  const macroTf = item.macro ? buildMacroTransform(item.focus || "50% 50%", 15) : buildMacroTransform("50% 50%", 1);
  const macroClass = item.macro ? "s3-macro-img s3-macro-15" : "s3-normal-img";
  const styleAttr = `style="display:none; transform: ${macroTf.transform}; transform-origin: ${macroTf.origin};"`;
  const badgeHTML = item.macro
    ? `<div id="s3-macro-badge" class="macro-badge s3-badge-15" data-stage="15">🔍 15.0× 微距特寫</div>`
    : "";

  if (item.file) {
    imgBox.innerHTML = `
      ${badgeHTML}
      <span class="img-loading" style="font-size:1.2rem; color:#94a3b8; font-weight:700;">⏳ 圖片載入中...</span>
      <img id="s3-main-img" src="images/${item.file}.jpg" data-step="0" alt="猜謎圖片"
           class="${macroClass}" ${styleAttr}
           onload="handleImgLoad(this)"
           onerror="handleImgError(this, '${item.file}')" />
      <span style="display:none; font-size:4.5rem;">${item.emoji}</span>
    `;
  } else {
    imgBox.innerHTML = `
      <span style="font-size: clamp(3.6rem, 9vw, 5.2rem); letter-spacing: 0.14em; line-height: 1.25; text-align: center; padding: 0 16px;">${item.emoji}</span>
    `;
  }

  const shuffledOpts = shuffled(item.opts);
  const correctIdx = shuffledOpts.indexOf(item.ansText);
  s3CurrentCorrectIdx = correctIdx >= 0 ? correctIdx : 0;
  s3CurrentCorrectNum = s3CurrentCorrectIdx + 1;

  const optContainer = document.getElementById("s3-options");
  optContainer.innerHTML = "";

  shuffledOpts.forEach((optText, idx) => {
    const card = document.createElement("div");
    card.className = "s3-option-card";
    const numSpan = document.createElement("span");
    numSpan.className = "s3-opt-num";
    numSpan.textContent = `${idx + 1}`;
    const textSpan = document.createElement("span");
    textSpan.className = "s3-opt-text";
    textSpan.textContent = optText;
    card.appendChild(numSpan);
    card.appendChild(textSpan);
    optContainer.appendChild(card);
  });

  syncStage3Controls();
}

function stepStage3ZoomTo8() {
  const item = pictureQuiz[s3Index];
  if (!item || !item.macro || s3Phase !== "zoom15") return;

  playClick();
  s3Phase = "zoom8";

  const imgEl = document.getElementById("s3-main-img");
  if (imgEl) {
    const tf = buildMacroTransform(item.focus || "50% 50%", 8);
    imgEl.classList.remove("s3-macro-15", "s3-macro-1");
    imgEl.classList.add("s3-macro-8");
    imgEl.style.transformOrigin = tf.origin;
    imgEl.style.transform = tf.transform;
  }

  const badgeEl = document.getElementById("s3-macro-badge");
  if (badgeEl) {
    badgeEl.textContent = "🔍 8.0× 微距特寫";
    badgeEl.dataset.stage = "8";
    badgeEl.className = "macro-badge s3-badge-8";
  }

  document.getElementById("s3-hint").textContent = `${item.category} ｜ 🔍 8.0× 微距特寫，再仔細觀察看看！`;
  syncStage3Controls();
}

function revealStage3Answer() {
  const item = pictureQuiz[s3Index];
  if (!item) return;
  if (item.macro && s3Phase !== "zoom8") return;
  if (!item.macro && s3Phase !== "guessing") return;

  playCorrect();
  s3Phase = "revealed";

  const optContainer = document.getElementById("s3-options");
  if (optContainer) {
    Array.from(optContainer.children).forEach((card, idx) => {
      if (idx === s3CurrentCorrectIdx) {
        card.classList.add("s3-option-correct");
        card.classList.remove("s3-option-dim");
      } else {
        card.classList.add("s3-option-dim");
        card.classList.remove("s3-option-correct");
      }
    });
  }

  if (item.macro) {
    const imgEl = document.getElementById("s3-main-img");
    if (imgEl) {
      const tf = buildMacroTransform(item.focus || "50% 50%", 1);
      imgEl.classList.remove("s3-macro-15", "s3-macro-8");
      imgEl.classList.add("s3-macro-1");
      imgEl.style.transformOrigin = tf.origin;
      imgEl.style.transform = tf.transform;
    }

    const badgeEl = document.getElementById("s3-macro-badge");
    if (badgeEl) {
      badgeEl.textContent = "📷 1.0× 完整原圖";
      badgeEl.dataset.stage = "1";
      badgeEl.className = "macro-badge s3-badge-1";
    }

    document.getElementById("s3-hint").textContent = `${item.category} ｜ ✨ 1.0× 完整原圖揭曉！`;
    syncStage3Controls();
    return;
  }

  document.getElementById("s3-hint").textContent = `${item.category} ｜ ✨ 答案揭曉！`;
  syncStage3Controls();

  const isLast = s3Index >= pictureQuiz.length - 1;
  const t = setTimeout(() => {
    openAnswerModal({
      icon: "🎯",
      title: `正確答案：${s3CurrentCorrectNum}. ${item.ansText}`,
      isCorrect: true,
      explanation: item.explain,
      nextLabel: isLast ? "完成本關 🏆" : "下一題 ➔",
      allowClose: true,
      onNext: () => nextStage3Question()
    });
  }, 1500);
  activeTimeouts.push(t);
}

function nextStage3Question() {
  if (s3Phase !== "revealed") return;
  clearAllTimers();
  closeAnswerModal();
  s3Index++;
  if (s3Index < pictureQuiz.length) {
    renderStage3();
  } else {
    showResultModal("🖼️ 看圖猜謎全破關！", `你完成了全部 ${pictureQuiz.length} 題四大主題看圖猜謎挑戰！`);
  }
}

// ==========================================
// STAGE 4：觀察記憶王
// ==========================================
const observationQuiz = [
  {
    file: "觀察1", emoji: "🏮",
    q: "剛剛的夜市小吃攤位，右下角擺著甚麼東西？",
    opts: ["紅燈籠", "黃背包", "雨傘", "燒烤"],
    ans: 2,
    explain: "攤位右下角是一把綠雨傘。"
  },
  {
    file: "觀察2", emoji: "👒",
    q: "正在參加森林野餐派對的小兔子，頭上戴著什麼顏色的草帽？",
    opts: ["白色", "黃色", "紅色", "綠色"],
    ans: 1,
    explain: "小兔子頭上戴著一頂亮黃色的編織草帽（兩隻耳朵從帽子頂端穿出來）。"
  },
  {
    file: "觀察3", emoji: "⏰",
    q: "剛剛教室黑板正上方的圓形掛鐘，指針顯示的時間是幾點整？",
    opts: ["12 點整", "3 點整", "6 點整", "9 點整"],
    ans: 1,
    explain: "牆上的大圓鐘時針指向 3、分針指向 12，剛好是下午 3 點整。"
  },
  {
    file: "觀察4", emoji: "🍱",
    q: "剛剛那盒超豐盛的便當裡，有雞腿、香腸與滷蛋，但「沒有」哪一樣配菜？",
    opts: ["滷蛋", "炸雞腿", "豆芽菜", "青花菜"],
    ans: 2,
    explain: "便當裡有大雞腿、香腸、滷蛋、青花菜與炒高麗菜，就是沒有豆芽菜喔！"
  },
  {
    file: "觀察5", emoji: "🐠",
    q: "在畫面「右下角」輕輕搖曳的海葵旁邊，躲著哪一種海洋生物？",
    opts: ["橘色小丑魚", "大章魚", "小海馬", "藍色水母"],
    ans: 0,
    explain: "右下角的軟海葵叢裡躲著一隻非常顯眼的橘白相間小丑魚（尼莫）。"
  },
  {
    file: "觀察6", emoji: "🚉",
    q: "剛剛在月台邊，販售的是甚麼？",
    opts: ["小熊軟糖", "鐵路便當", "包子", "茶葉蛋"],
    ans: 1,
    explain: "賣的是鐵路便當喔！"
  },
  {
    file: "觀察7", emoji: "🎈",
    q: "站在遊樂園與摩天輪前面的紅衣小男孩，手上拿著什麼東西？",
    opts: ["冰淇淋", "氣球", "爆米花", "小風車"],
    ans: 1,
    explain: "小男孩左手緊抓著一串紅色的充氣彩色氣球。"
  },
  {
    file: "觀察8", emoji: "🚀",
    q: "剛剛的外太空探險畫面中，總共有幾位太空人在漂浮？",
    opts: ["1 位", "2 位", "3 位", "4 位"],
    ans: 1,
    explain: "畫面中總共只有 2 位太空人在地球與土星之間無重力漂浮揮手。"
  },
  {
    file: "觀察9", emoji: "🎂",
    q: "剛剛桌上的草莓奶油生日蛋糕頂端，總共插了幾根點亮的蠟燭？",
    opts: ["3 根", "5 根", "7 根", "8 根"],
    ans: 1,
    explain: "蛋糕中央呈圓形整齊插著 5 根彩紋生日蠟燭，正發出溫暖微光。"
  },
  {
    file: "觀察10", emoji: "🦁",
    q: "在遊園車經過的草原中，趴在畫面大岩石上的是哪一種動物？",
    opts: ["長頸鹿", "大象", "大獅子", "斑馬"],
    ans: 2,
    explain: "左側是站立的長頸鹿，右側大岩石上趴著一隻威風凜凜的大公獅。"
  },
  {
    file: "觀察11", emoji: "🏖️",
    q: "沙灘正插著遮陽的大海灘傘，是什麼花紋？",
    opts: ["藍白條紋", "純黃色", "紅白條紋", "綠色圓點"],
    ans: 2,
    explain: "沙灘插著一把醒目的紅色與白色相間條紋（紅白條紋）遮陽傘。"
  },
  {
    file: "觀察12", emoji: "🦉",
    q: "坐在厚厚舊書堆上的那隻貓頭鷹，臉上戴著什麼特別的配件？",
    opts: ["圓框眼鏡", "黑色墨鏡", "方框眼鏡", "隱形眼鏡"],
    ans: 0,
    explain: "貓頭鷹眼眶周圍架著一副復古的圓框眼鏡（圓滾滾的鏡框十分逗趣）。"
  },
  {
    file: "觀察13", emoji: "🚶",
    q: "剛剛正在過斑馬線（人行道）的行人，總共有幾位？",
    opts: ["1 位", "2 位", "3 位", "5 位"],
    ans: 2,
    explain: "畫面中在斑馬線上並排前行的共有 3 位行人（一位女生、兩位男生）。"
  },
  {
    file: "觀察14", emoji: "🍨",
    q: "甜點店鋪的玻璃冷藏櫥窗裡擺滿美味，但「沒有」出現哪一樣東西？",
    opts: ["甜甜圈", "馬卡龍", "布丁", "冰淇淋"],
    ans: 3,
    explain: "櫥窗裡擺滿了甜甜圈、馬卡龍、杯子蛋糕與布丁，沒有出現冰淇淋喔！"
  },
  {
    file: "觀察15", emoji: "🏕️",
    q: "畫面中的杯子是甚麼顏色？",
    opts: ["白色", "綠色", "紅色", "黃色"],
    ans: 2,
    explain: "是紅色喔！"
  },
  {"file": "觀察1", "emoji": "🖼️", "q": "剛剛的圖片中有幾個燈籠？", "opts": ["2 個", "3 個", "4 個", "5 個"], "ans": 2, "explain": "正確答案是4 個，一起在圖片中找找看！"},
  {"file": "觀察1", "emoji": "🖼️", "q": "右邊的男生身穿甚麼顏色的衣服？", "opts": ["紅色", "藍色", "綠色", "白色"], "ans": 3, "explain": "正確答案是白色，一起在圖片中找找看！"},
  {"file": "觀察2", "emoji": "🖼️", "q": "圖中有幾片西瓜？", "opts": ["2 片", "1 片", "3 片", "4 片"], "ans": 0, "explain": "正確答案是2 片，一起在圖片中找找看！"},
  {"file": "觀察2", "emoji": "🖼️", "q": "圖中有幾隻蝴蝶？", "opts": ["3 隻", "5 隻", "4 隻", "6 隻"], "ans": 1, "explain": "正確答案是5 隻，一起在圖片中找找看！"},
  {"file": "觀察3", "emoji": "🖼️", "q": "黑板上畫著幾位小朋友？", "opts": ["2 位", "3 位", "4 位", "5 位"], "ans": 2, "explain": "正確答案是4 位，一起在圖片中找找看！"},
  {"file": "觀察4", "emoji": "🖼️", "q": "圖中有幾片香腸？", "opts": ["3 片", "4 片", "6 片", "5 片"], "ans": 3, "explain": "正確答案是5 片，一起在圖片中找找看！"},
  {"file": "觀察5", "emoji": "🖼️", "q": "圖中有幾隻多莉魚（藍色的魚）？", "opts": ["2 隻", "1 隻", "3 隻", "4 隻"], "ans": 0, "explain": "正確答案是2 隻，一起在圖片中找找看！"},
  {"file": "觀察6", "emoji": "🖼️", "q": "坐在椅子上的女生，身穿甚麼顏色的衣服？", "opts": ["白色", "綠色", "紅色", "藍色"], "ans": 1, "explain": "正確答案是綠色，一起在圖片中找找看！"},
  {"file": "觀察6", "emoji": "🖼️", "q": "掛在椅子上的雨傘是甚麼顏色？", "opts": ["紅色", "藍色", "黃色", "紫色"], "ans": 2, "explain": "正確答案是黃色，一起在圖片中找找看！"},
  {"file": "觀察7", "emoji": "🖼️", "q": "後面的工作人員身穿甚麼動物的玩偶裝？", "opts": ["兔子", "熊", "老虎", "獅子"], "ans": 3, "explain": "正確答案是獅子，一起在圖片中找找看！"},
  {"file": "觀察9", "emoji": "🖼️", "q": "左下角的禮物是甚麼顏色的？", "opts": ["藍色", "紅色", "黃色", "綠色"], "ans": 0, "explain": "正確答案是藍色，一起在圖片中找找看！"},
  {"file": "觀察9", "emoji": "🖼️", "q": "兔子面前的盤子放著甚麼東西？", "opts": ["餅乾", "杯子蛋糕", "甜甜圈", "水果"], "ans": 1, "explain": "正確答案是杯子蛋糕，一起在圖片中找找看！"},
  {"file": "觀察11", "emoji": "🖼️", "q": "右上角的風箏是甚麼顏色？", "opts": ["紅色", "黃色", "彩色", "藍色"], "ans": 2, "explain": "正確答案是彩色，一起在圖片中找找看！"},
  {"file": "觀察11", "emoji": "🖼️", "q": "圖中右邊是甚麼動物？", "opts": ["貓", "兔子", "鳥", "狗"], "ans": 3, "explain": "正確答案是狗，一起在圖片中找找看！"},
  {"file": "觀察12", "emoji": "🖼️", "q": "桌面上有幾本翻開的書？", "opts": ["2 本", "1 本", "3 本", "4 本"], "ans": 0, "explain": "正確答案是2 本，一起在圖片中找找看！"},
  {"file": "觀察13", "emoji": "🖼️", "q": "圖中右邊是甚麼店？", "opts": ["麵包店", "水果店", "書店", "玩具店"], "ans": 1, "explain": "正確答案是水果店，一起在圖片中找找看！"},
  {"file": "觀察15", "emoji": "🖼️", "q": "圖中有幾個帳篷？", "opts": ["1 個", "2 個", "3 個", "4 個"], "ans": 2, "explain": "正確答案是3 個，一起在圖片中找找看！"}
];

// 第四關「觀察記憶王」：每張圖片依序觀察 10 秒（第1題）、3 秒（第2題）、3 秒（第3題）
const observationGroups = [...observationQuiz.reduce((map, item) => {
  if (!map.has(item.file)) map.set(item.file, []);
  map.get(item.file).push(item);
  return map;
}, new Map())].map(([file, questions]) => ({ file, emoji: questions[0].emoji, questions }));

let s4GroupIndex = 0;
let s4QuestionIndex = 0;
let s4Phase = "intro"; // "intro" | "lifting" | "observe" | "closing" | "question" | "reveal" | "transition"
let s4Paused = false;
let s4ObserveRemain = 10;
let s4ObserveTimer = null;
let s4IntroTimer = null;
let s4IntroShown = false;

function playStage4CountdownTick(secondsLeft) {
  ensureAudio();
  if (secondsLeft <= 3) {
    playTone(1046.5, 0.085, "triangle", 0.22, 0);
  } else {
    playTone(880, 0.075, "triangle", 0.18, 0);
  }
}

function stopStage4Timers() {
  if (s4ObserveTimer !== null) {
    clearInterval(s4ObserveTimer);
    s4ObserveTimer = null;
  }
  if (s4IntroTimer !== null) {
    clearInterval(s4IntroTimer);
    s4IntroTimer = null;
  }
}

function initStage4() {
  clearAllTimers();
  closeAnswerModal();
  s4GroupIndex = 0;
  s4QuestionIndex = 0;
  s4IntroShown = false;
  s4Paused = false;
  s4Phase = "intro";
  showScreen("screen-stage4");
  startStage4Intro();
}

function updateStage4PauseBtn() {
  const btn = document.getElementById("btn-s4-pause");
  if (!btn) return;
  if (s4Phase !== "observe") {
    btn.classList.add("hidden");
    btn.classList.remove("paused");
    return;
  }
  btn.classList.remove("hidden");
  if (s4Paused) {
    btn.textContent = "▶️ 繼續倒數";
    btn.classList.add("paused");
  } else {
    btn.textContent = "⏸️ 暫停觀察";
    btn.classList.remove("paused");
  }
}

function toggleStage4Pause() {
  if (s4Phase !== "observe") return;
  s4Paused = !s4Paused;
  updateStage4PauseBtn();
  const badge = document.getElementById("s4-phase-badge");
  const stopwatch = document.getElementById("s4-stopwatch");
  if (badge) {
    badge.textContent = s4Paused
      ? `⏸️ 已暫停（剩 ${s4ObserveRemain} 秒）`
      : `👀 觀察倒數：${s4ObserveRemain} 秒`;
  }
  if (stopwatch) {
    stopwatch.classList.toggle("is-paused", s4Paused);
  }
}

function updateStage4Progress() {
  const group = observationGroups[s4GroupIndex];
  const progressEl = document.getElementById("s4-progress");
  if (progressEl && group) {
    progressEl.textContent =
      `圖片 ${s4GroupIndex + 1} / ${observationGroups.length}｜本圖第 ${s4QuestionIndex + 1} / ${group.questions.length} 題`;
  }
}

function syncStage4TeacherBar() {
  const bar = document.getElementById("s4-teacher-bar");
  const btnReveal = document.getElementById("btn-s4-reveal");
  const btnNext = document.getElementById("btn-s4-next");
  if (!bar || !btnReveal || !btnNext) return;

  const showReveal = s4Phase === "question";
  const showNext = s4Phase === "reveal";
  bar.classList.toggle("hidden", !showReveal && !showNext);
  btnReveal.classList.toggle("hidden", !showReveal);
  btnNext.classList.toggle("hidden", !showNext);

  if (showNext) {
    const group = observationGroups[s4GroupIndex];
    const isLastInGroup = s4QuestionIndex === group.questions.length - 1;
    const isLastGroup = s4GroupIndex === observationGroups.length - 1;
    btnNext.textContent = isLastInGroup
      ? (isLastGroup ? "完成本關 🏆" : "下一張圖片 ➔")
      : "下一題 ➔";
  }
}

function updateStage4Stopwatch(sec) {
  const sw = document.getElementById("s4-stopwatch");
  const numEl = document.getElementById("s4-stopwatch-num");
  if (numEl) {
    numEl.textContent = String(sec);
    numEl.classList.remove("s4-tick-pulse");
    if (typeof numEl.offsetWidth !== "undefined") void numEl.offsetWidth;
    numEl.classList.add("s4-tick-pulse");
  }
  if (sw) {
    sw.classList.toggle("is-urgent", sec <= 3);
  }
}

function renderStage4Image(group) {
  const imgBox = document.getElementById("s4-img-container");
  if (!imgBox) return null;
  imgBox.innerHTML = `
    <span class="img-loading" style="font-size:1.2rem; color:#94a3b8; font-weight:700;">⏳ 圖片載入中...</span>
    <img src="images/${group.file}.jpg" data-step="0" alt="觀察場景"
         style="display:none;"
         onload="handleImgLoad(this)"
         onerror="handleImgError(this, '${group.file}')" />
    <span style="display:none; font-size:4.5rem;">${group.emoji}</span>
  `;
  return imgBox;
}

function startStage4Intro() {
  clearAllTimers();
  const generation = timerGeneration;
  s4Phase = "intro";
  s4Paused = false;

  const group = observationGroups[s4GroupIndex];
  updateStage4Progress();
  updateStage4PauseBtn();
  syncStage4TeacherBar();

  const curtain = document.getElementById("s4-curtain");
  const introOverlay = document.getElementById("s4-intro-overlay");
  const introNum = document.getElementById("s4-intro-num");
  const curtainWait = document.getElementById("s4-curtain-wait");
  const qaArea = document.getElementById("s4-qa-area");
  const stopwatch = document.getElementById("s4-stopwatch");
  const badge = document.getElementById("s4-phase-badge");

  if (qaArea) qaArea.classList.add("hidden");
  if (stopwatch) stopwatch.classList.add("hidden");
  if (curtainWait) curtainWait.classList.add("hidden");
  if (curtain) {
    curtain.classList.add("s4-no-transition", "closed");
    if (typeof curtain.offsetWidth !== "undefined") void curtain.offsetWidth;
    curtain.classList.remove("s4-no-transition");
  }

  // 在紅色布幕後方先預載第 1 張圖片，避免布幕拉起時空白
  const imgBox = renderStage4Image(group);

  if (badge) {
    badge.className = "pill highlight";
    badge.textContent = "🎬 準備觀察：3 秒";
  }

  let introRemain = 3;
  if (introOverlay) introOverlay.classList.remove("hidden");
  if (introNum) introNum.textContent = String(introRemain);

  const runIntroCountdown = () => {
    if (generation !== timerGeneration) return;
    playStage4CountdownTick(introRemain);
    s4IntroTimer = setInterval(() => {
      if (generation !== timerGeneration) {
        stopStage4Timers();
        return;
      }
      introRemain--;
      if (introRemain > 0) {
        if (introNum) {
          introNum.textContent = String(introRemain);
          introNum.classList.remove("s4-tick-pulse");
          if (typeof introNum.offsetWidth !== "undefined") void introNum.offsetWidth;
          introNum.classList.add("s4-tick-pulse");
        }
        if (badge) badge.textContent = `🎬 準備觀察：${introRemain} 秒`;
        playStage4CountdownTick(introRemain);
      } else {
        stopStage4Timers();
        s4IntroShown = true;
        if (introOverlay) introOverlay.classList.add("hidden");
        startStage4Observation(false);
      }
    }, 1000);
    activeIntervals.push(s4IntroTimer);
  };

  if (imgBox) {
    waitForImages(imgBox, runIntroCountdown);
  } else {
    runIntroCountdown();
  }
}

function startStage4Observation(shouldReloadImage = true) {
  stopStage4Timers();
  const generation = timerGeneration;
  s4Phase = "lifting";
  s4Paused = false;

  const group = observationGroups[s4GroupIndex];
  const duration = s4QuestionIndex === 0 ? 10 : 3;
  s4ObserveRemain = duration;

  updateStage4Progress();
  updateStage4PauseBtn();
  syncStage4TeacherBar();

  const curtain = document.getElementById("s4-curtain");
  const introOverlay = document.getElementById("s4-intro-overlay");
  const curtainWait = document.getElementById("s4-curtain-wait");
  const qaArea = document.getElementById("s4-qa-area");
  const answerReveal = document.getElementById("s4-answer-reveal");
  const stopwatch = document.getElementById("s4-stopwatch");
  const badge = document.getElementById("s4-phase-badge");

  if (introOverlay) introOverlay.classList.add("hidden");
  if (curtainWait) curtainWait.classList.add("hidden");
  if (qaArea) qaArea.classList.add("hidden");
  if (answerReveal) answerReveal.classList.add("hidden");
  if (stopwatch) {
    stopwatch.classList.add("hidden");
    stopwatch.classList.remove("is-paused", "is-urgent");
  }
  if (curtain) curtain.classList.add("closed");

  const beginLiftAndCountdown = () => {
    if (generation !== timerGeneration) return;

    // 拉起紅色布幕，全畫面呈現圖片
    if (curtain) curtain.classList.remove("closed");

    const liftTimer = setTimeout(() => {
      if (generation !== timerGeneration) return;
      s4Phase = "observe";
      s4ObserveRemain = duration;
      updateStage4PauseBtn();
      syncStage4TeacherBar();

      if (badge) {
        badge.className = "pill warning";
        badge.textContent = `👀 觀察倒數：${s4ObserveRemain} 秒`;
      }
      if (stopwatch) stopwatch.classList.remove("hidden");
      updateStage4Stopwatch(s4ObserveRemain);
      playStage4CountdownTick(s4ObserveRemain);

      s4ObserveTimer = setInterval(() => {
        if (generation !== timerGeneration) {
          stopStage4Timers();
          return;
        }
        if (s4Paused) return;
        s4ObserveRemain--;
        if (s4ObserveRemain > 0) {
          if (badge) badge.textContent = `👀 觀察倒數：${s4ObserveRemain} 秒`;
          updateStage4Stopwatch(s4ObserveRemain);
          playStage4CountdownTick(s4ObserveRemain);
        } else {
          stopStage4Timers();
          closeCurtainForStage4Question();
        }
      }, 1000);
      activeIntervals.push(s4ObserveTimer);
    }, 650);
    activeTimeouts.push(liftTimer);
  };

  if (shouldReloadImage) {
    if (badge) {
      badge.className = "pill warning";
      badge.textContent = "⏳ 載入下一張圖片…";
    }
    const imgBox = renderStage4Image(group);
    if (imgBox) {
      waitForImages(imgBox, beginLiftAndCountdown);
    } else {
      beginLiftAndCountdown();
    }
  } else {
    beginLiftAndCountdown();
  }
}

function closeCurtainForStage4Question() {
  const generation = timerGeneration;
  s4Phase = "closing";
  s4Paused = false;
  updateStage4PauseBtn();
  syncStage4TeacherBar();

  const stopwatch = document.getElementById("s4-stopwatch");
  const curtain = document.getElementById("s4-curtain");
  const curtainWait = document.getElementById("s4-curtain-wait");
  const badge = document.getElementById("s4-phase-badge");

  if (stopwatch) stopwatch.classList.add("hidden");
  if (curtainWait) curtainWait.classList.add("hidden");
  if (badge) {
    badge.className = "pill danger";
    badge.textContent = "🎭 紅色布幕拉下中…";
  }

  if (curtain) curtain.classList.add("closed");

  // 等紅色布幕完全拉下後，才顯示題目與選項
  const closeTimer = setTimeout(() => {
    if (generation !== timerGeneration) return;
    enterStage4QuestionPhase();
  }, 680);
  activeTimeouts.push(closeTimer);
}

function enterStage4QuestionPhase() {
  s4Phase = "question";
  updateStage4PauseBtn();
  updateStage4Progress();

  const badge = document.getElementById("s4-phase-badge");
  if (badge) {
    badge.className = "pill danger";
    badge.textContent = "🎭 布幕已拉下｜請分組討論作答";
  }

  const group = observationGroups[s4GroupIndex];
  const item = group.questions[s4QuestionIndex];

  const qEl = document.getElementById("s4-question");
  if (qEl) qEl.textContent = item.q;

  const optContainer = document.getElementById("s4-options");
  if (optContainer) {
    optContainer.innerHTML = "";
    item.opts.forEach((optText, idx) => {
      const card = document.createElement("div");
      card.className = "s4-option-card";
      const numSpan = document.createElement("span");
      numSpan.className = "s4-opt-num";
      numSpan.textContent = `${idx + 1}`;
      const textSpan = document.createElement("span");
      textSpan.className = "s4-opt-text";
      textSpan.textContent = optText;
      card.appendChild(numSpan);
      card.appendChild(textSpan);
      optContainer.appendChild(card);
    });
  }

  const answerReveal = document.getElementById("s4-answer-reveal");
  if (answerReveal) answerReveal.classList.add("hidden");

  const qaArea = document.getElementById("s4-qa-area");
  if (qaArea) qaArea.classList.remove("hidden");

  syncStage4TeacherBar();
}

function revealStage4Answer() {
  if (s4Phase !== "question") return;
  s4Phase = "reveal";
  playCorrect();

  const group = observationGroups[s4GroupIndex];
  const item = group.questions[s4QuestionIndex];

  const optContainer = document.getElementById("s4-options");
  if (optContainer) {
    Array.from(optContainer.children).forEach((card, idx) => {
      if (idx === item.ans) {
        card.classList.add("s4-option-correct");
        card.classList.remove("s4-option-dim");
      } else {
        card.classList.add("s4-option-dim");
        card.classList.remove("s4-option-correct");
      }
    });
  }

  const badge = document.getElementById("s4-phase-badge");
  if (badge) {
    badge.className = "pill highlight";
    badge.textContent = "✨ 正確答案揭曉";
  }

  const answerEl = document.getElementById("s4-reveal-answer");
  const revealBox = document.getElementById("s4-answer-reveal");
  if (answerEl) answerEl.textContent = `${item.ans + 1}. ${item.opts[item.ans]}`;
  if (revealBox) revealBox.classList.remove("hidden");

  syncStage4TeacherBar();
}

function nextStage4Question() {
  if (s4Phase !== "reveal") return;
  s4Phase = "transition";
  clearAllTimers();
  closeAnswerModal();

  const group = observationGroups[s4GroupIndex];
  if (s4QuestionIndex < group.questions.length - 1) {
    // 同一張圖片的第 2 題、第 3 題：布幕拉起顯示同一張圖並倒數 3 秒
    s4QuestionIndex++;
    startStage4Observation(false);
    return;
  }

  if (s4GroupIndex < observationGroups.length - 1) {
    // 切換至全新圖片：直接拉起布幕開始 10 秒倒數，不重播 3-2-1 提示
    s4GroupIndex++;
    s4QuestionIndex = 0;
    startStage4Observation(true);
  } else {
    const totalQuestions = observationQuiz.length;
    showResultModal("🎭 觀察記憶王全破關！", `你完成了 ${observationGroups.length} 張圖片、共 ${totalQuestions} 道觀察挑戰，細節記憶力超強！`);
  }
}

// ==========================================
// 惡魔版第一關（成語 Emoji）& 第三關（詞諧音）共用畫面
// ==========================================
const devilIdiomQuiz = [
  { emoji: "👀😲👄😶", ansText: "目瞪口呆", explain: "形容因為非常吃驚或害怕，眼睛睜得大大的、嘴巴張開說不出話來，整個人呆住的樣子。" },
  { emoji: "🕳️⬇️🐸", ansText: "井底之蛙", explain: "比喻像住在深井裡的青蛙，只能看見井口那一小片天空，形容人的見識淺薄、眼光狹小。" },
  { emoji: "❌👂👋🔔", ansText: "掩耳盜鈴", explain: "比喻像摀住自己耳朵去偷鈴鐺一樣，以為自己聽不見別人就也聽不見，形容自欺欺人的愚蠢行為。" },
  { emoji: "🚶‍♂️🐎👀🌸", ansText: "走馬看花", explain: "原本形容騎馬賞花時心情愉快；後來多用來比喻看事情草率粗略，沒有仔細深入了解。" },
  { emoji: "1️⃣🪨2️⃣🐦", ansText: "一石二鳥", explain: "丟出一顆石頭同時打中兩隻鳥，比喻做一件事就能同時獲得兩種好處。" },
  { emoji: "🔥⬆️➕🛢️", ansText: "火上加油", explain: "在燃燒的火上再淋油，火勢會更猛烈；比喻在原本已經很糟糕或緊張的情況下，又讓事情變得更嚴重。" },
  { emoji: "❄️🀄️🎁🔥", ansText: "雪中送炭", explain: "在下大雪的寒冷天氣裡送上溫暖的木炭；比喻在別人最困難、最需要幫助的時候，及時伸出援手。" },
  { emoji: "3️⃣❤️2️⃣💡", ansText: "三心二意", explain: "形容心意不專一、猶豫不決，一下想這樣、一下想那樣，很難下定決心。" },
  { emoji: "7️⃣⬆️8️⃣⬇️", ansText: "七上八下", explain: "形容心裡非常緊張、焦慮或不安，心情起起伏伏、定不下來。" },
  { emoji: "👐🦶😱❓", ansText: "手足無措", explain: "形容遇到突發狀況時非常慌張，不知道手腳該往哪裡擺，完全不知該怎麼辦才好。" },
  { emoji: "💧⬇️🪨🕳️", ansText: "水滴石穿", explain: "水滴不斷滴在同一個地方，久了也能把堅硬的石頭滴穿；比喻只要有恆心、持續努力，再困難的事也能成功。" },
  { emoji: "🐎🏁🏆🎉", ansText: "馬到成功", explain: "戰馬一到戰場就獲得勝利；形容事情進行得非常順利，一開始就能很快取得成功。" },
  { emoji: "🧑‍🦯✋🐘", ansText: "盲人摸象", explain: "比喻只看到事物的一小部分，就以為了解全部，形容看事情以偏概全、不夠完整。" },
  { emoji: "✋🆙👑🔮", ansText: "掌上明珠", explain: "捧在手心裡的珍貴珍珠；比喻極受父母疼愛的孩子（特別常指女兒），或非常珍視的寶貝。" },
  { emoji: "🌊⬇️🪨📤", ansText: "水落石出", explain: "水位退去後，原本藏在水底的石頭就露出來了；比喻經過調查或時間推移，事情的真相終於完全明白。" },
  { emoji: "🧍🪵⏳🐇", ansText: "守株待兔", explain: "守在樹樁旁等兔子自己撞上來；比喻不想努力付出，只想靠運氣白白得到收穫，也形容做事不知變通。" },
  { emoji: "🦊🎭🐯👑", ansText: "狐假虎威", explain: "狐狸借用老虎的威風去嚇唬其他動物；比喻自己沒本事，卻仗著別人的勢力來欺負人。" },
  { emoji: "🐮🎹🎵", ansText: "對牛彈琴", explain: "對著聽不懂音樂的牛彈琴；比喻對不懂道理的人講道理，白費力氣、毫無作用。" },
  { emoji: "🐑💨🔨🚧", ansText: "亡羊補牢", explain: "羊跑掉了才趕緊修補羊圈；比喻犯錯或出問題之後，只要及時改正補救，就能避免再受損失，還不算太晚。" },
  { emoji: "🔪🚣⚽️🗡️", ansText: "刻舟求劍", explain: "劍掉進河裡卻只在船身刻記號，船開走了才照記號下水找；比喻死守老方法、不知隨著環境變化而變通。" },
  { emoji: "🥛🏹🐍😨", ansText: "杯弓蛇影", explain: "把倒映在酒杯裡的弓影誤認成小蛇，結果嚇出一身病；比喻疑神疑鬼、自己嚇自己。" },
  { emoji: "🖌️🐉👁️✨", ansText: "畫龍點睛", explain: "畫好龍後點上眼睛，整條龍立刻活了起來；比喻在說話、寫文章或做事的關鍵處加上精彩的一筆，讓整體更生動出色。" },
  { emoji: "🐔💨🐕🏃", ansText: "雞飛狗跳", explain: "雞嚇得亂飛、狗急得亂跳；形容受到驚嚇或騷動時，現場一片混亂吵鬧的樣子。" },
  { emoji: "👄✅❤️❌", ansText: "口是心非", explain: "嘴巴上說的是一套，心裡想的卻是另一套；形容言行不一致、虛偽不誠實。" },
  { emoji: "🐺🍖🐯🍗", ansText: "狼吞虎嚥", explain: "像飢餓的狼和老虎一樣大口吃東西；形容吃東西又急又猛、很快吞下肚的樣子。" },
  { emoji: "🌬️🎁☀️🏞️", ansText: "風和日麗", explain: "微風輕輕吹拂、陽光溫暖明亮；形容天氣非常晴朗舒適。" },
  { emoji: "🚗💦🐎🐲", ansText: "車水馬龍", explain: "車子像流水、馬匹像游龍般接連不斷；形容街道繁華熱鬧，往來的車輛與人潮非常多。" },
  { emoji: "1️⃣🙋2️⃣🎁", ansText: "一舉兩得", explain: "做一個行動就同時得到兩個好處；形容方法巧妙、省力又有雙重收穫。" },
  { emoji: "✋🤐🔒🍾", ansText: "守口如瓶", explain: "把嘴巴像瓶口一樣緊緊封住；形容非常嚴守祕密，絕對不隨便說出口。" },
  { emoji: "🐔🐕😵‍💫🏠", ansText: "雞犬不寧", explain: "連雞和狗都被吵得不得安寧；形容受到嚴重的騷擾或破壞，整個環境動盪不安、無法平靜。" }
];

let dbMode = "idiom"; // "idiom" | "homophone"
let dbIndex = 0;
let dbLocked = false;
let dbRevealed = new Set();

function getDevilBlankList() {
  return dbMode === "idiom" ? devilIdiomQuiz : s1DevilQuestions;
}

function initDevilStage1() {
  dbMode = "idiom";
  dbIndex = 0;
  showScreen("screen-devil-blank");
  renderDevilBlankQuestion();
}

function initDevilStage3() {
  dbMode = "homophone";
  dbIndex = 0;
  showScreen("screen-devil-blank");
  renderDevilBlankQuestion();
}

function renderDevilBlankQuestion() {
  dbLocked = false;
  dbRevealed = new Set();
  const list = getDevilBlankList();
  const item = list[dbIndex];
  const chars = Array.from(item.ansText);

  document.getElementById("screen-devil-blank")?.classList.toggle("db-mode-idiom", dbMode === "idiom");
  document.getElementById("db-progress").textContent = `😈 第 ${dbIndex + 1} / ${list.length} 題`;
  document.getElementById("db-instruction").textContent =
    dbMode === "idiom"
      ? "👀 看 Emoji 組合，在小白板寫出「四字成語」！（無選項）"
      : "🖼️ 看圖片或 Emoji 諧音線索，在小白板寫出「二字日常語詞」！（無選項）";

  const promptBox = document.getElementById("db-prompt-box");
  if (dbMode === "idiom") {
    promptBox.innerHTML = `<div class="emoji-showcase">${item.emoji}</div>`;
  } else if (item.file) {
    promptBox.innerHTML = `
      <div class="img-showcase">
        <span class="img-loading" style="font-size:1.2rem; color:#94a3b8; font-weight:700;">⏳ 圖片載入中...</span>
        <img src="images/${item.file}.jpg" alt="諧音提示圖" data-step="0"
             style="display:none;"
             onload="handleImgLoad(this)"
             onerror="handleImgError(this, '${item.file}')" />
        <span style="display:none; font-size:5rem;">${item.emoji}</span>
      </div>
    `;
  } else {
    promptBox.innerHTML = `<div class="emoji-showcase">${item.emoji}</div>`;
  }

  const slotsEl = document.getElementById("db-slots");
  slotsEl.innerHTML = "";
  chars.forEach(() => {
    const slot = document.createElement("div");
    slot.className = "char-slot";
    slot.textContent = "＿";
    slotsEl.appendChild(slot);
  });

  const hintBtn = document.getElementById("db-hint-btn");
  hintBtn.disabled = false;
  hintBtn.textContent = `💡 ${dbMode === "homophone" ? "提示注音音首" : "提示一個字"}（剩 ${chars.length} 字）`;

  document.getElementById("db-reveal-btn").disabled = false;
  document.getElementById("db-feedback")?.classList.add("hidden");
  document.getElementById("db-idiom-reveal")?.classList.add("hidden");
  const idiomExplainEl = document.getElementById("db-idiom-explain-text");
  if (idiomExplainEl) idiomExplainEl.textContent = "";
}

function revealDevilBlankHint() {
  if (dbLocked) return;
  const item = getDevilBlankList()[dbIndex];
  const chars = Array.from(item.ansText);
  const remaining = [];
  for (let i = 0; i < chars.length; i++) {
    if (!dbRevealed.has(i)) remaining.push(i);
  }
  if (remaining.length === 0) return;

  playFlip();
  const pick = remaining[Math.floor(Math.random() * remaining.length)];
  dbRevealed.add(pick);

  const slotsEl = document.getElementById("db-slots");
  const targetSlot = slotsEl?.children[pick];
  if (targetSlot) {
    targetSlot.textContent = dbMode === "homophone" ? item.hintInitials[pick] : chars[pick];
    targetSlot.classList.add("revealed-hint");
  }

  const leftCount = remaining.length - 1;
  const hintBtn = document.getElementById("db-hint-btn");
  if (leftCount > 0) {
    hintBtn.textContent = `💡 ${dbMode === "homophone" ? "提示注音音首" : "提示一個字"}（剩 ${leftCount} 字）`;
  } else {
    hintBtn.textContent = "✅ 已全部提示";
    hintBtn.disabled = true;
  }
}

function revealDevilBlankAnswer() {
  if (dbLocked) return;
  dbLocked = true;

  const list = getDevilBlankList();
  const item = list[dbIndex];
  const chars = Array.from(item.ansText);
  const slotsEl = document.getElementById("db-slots");

  if (dbMode === "idiom") {
    // 惡魔版第一關專屬柔和公布音效，不更動共用 playFlip()
    playDevilIdiomRevealSound();

    // 將四字成語完整填入四個方格（同步更新先前已提示的方格）
    chars.forEach((ch, i) => {
      const slot = slotsEl?.children[i];
      if (slot) {
        slot.textContent = ch;
        slot.classList.remove("revealed-hint");
        slot.classList.add("revealed-answer");
      }
    });

    document.getElementById("db-hint-btn").disabled = true;
    document.getElementById("db-reveal-btn").disabled = true;

    const idiomExplainEl = document.getElementById("db-idiom-explain-text");
    if (idiomExplainEl) idiomExplainEl.textContent = item.explain;

    const idiomNextBtn = document.getElementById("db-idiom-next-btn");
    if (idiomNextBtn) {
      idiomNextBtn.textContent = dbIndex === list.length - 1 ? "完成本關" : "下一題 ➔";
    }

    document.getElementById("db-idiom-reveal")?.classList.remove("hidden");
    return;
  }

  // 惡魔版第三關（詞諧音大挑戰）：完全保留原有行為與音效
  playFlip();
  chars.forEach((ch, i) => {
    const slot = slotsEl?.children[i];
    if (slot) {
      slot.textContent = ch;
      slot.classList.remove("revealed-hint");
      slot.classList.add("revealed-answer");
    }
  });

  document.getElementById("db-hint-btn").disabled = true;
  document.getElementById("db-reveal-btn").disabled = true;

  const resLine = document.getElementById("db-result-line");
  resLine.textContent = `✨ 標準答案：${item.ansText}`;
  resLine.style.color = "#4ade80";

  const noteBox = document.getElementById("db-note-box");
  const tipHtml = item.tip ? `<div class="teacher-tip">💡 ${item.tip}</div>` : "";
  noteBox.innerHTML = `<strong>${item.breakdown}</strong>：${item.design}${tipHtml}`;

  openAnswerModal({ icon: "😈", title: `標準答案：${item.ansText}`, isCorrect: true,
    explanation: noteBox.textContent,
    nextLabel: dbIndex === list.length - 1 ? "完成本關 🏆" : "下一題 ➔",
    onNext: nextDevilBlankQuestion });
}

function nextDevilBlankQuestion() {
  if (!dbLocked) return;
  const list = getDevilBlankList();
  dbIndex++;
  if (dbIndex < list.length) {
    renderDevilBlankQuestion();
  } else {
    const isIdiom = dbMode === "idiom";
    const title = isIdiom ? "🀄 成語大挑戰破關！" : "🎭 詞諧音大挑戰破關！";
    const modalOptions = {
      context: isIdiom ? "devil-s1" : "devil-s3",
      showReplay: false,
      showNextRound: false
    };
    if (isIdiom) {
      modalOptions.customWinSound = playDevilIdiomWinSound;
    }
    showResultModal(title, `你已完成全部 ${list.length} 題手寫挑戰！`, modalOptions);
  }
}

// ==========================================
// 惡魔版第四關：冷知識終極大挑戰（20 題國小進階版）
// ==========================================
const devilTriviaQuiz = [
  {
    q: "吃起來超級辣的「辣椒」，其實並不是味道，而是刺激口腔的哪一種感覺？",
    hint1: "舌頭味蕾其實嘗不出「辣味」。",
    hint2: "跟碰到熱水或被針刺到類似的感覺。",
    ansText: "痛覺（或熱痛覺）",
    note: "辣椒素會刺激口腔神經的痛覺與溫覺受器，讓大腦誤以為嘴巴被燙傷了。"
  },
  {
    q: "剛煮熟的熱水與冷水同時放進冷凍庫，哪一種在特定條件下反而可能「先結冰」？",
    hint1: "打破一般常識、讓人意想不到的那一杯。",
    hint2: "寫「熱水」或「冷水」。",
    ansText: "熱水",
    note: "因為熱水蒸發較快減少水量，加上內部對流散熱快，在特定條件下反而會比冷水更早結冰。"
  },
  {
    q: "人在打噴嚏的時候，眼睛能不能在完全不靠手撐開的情況下「睜開」？",
    hint1: "寫「能」或「不能」。",
    hint2: "這是大腦為了保護眼球不受傷的自動反射動作。",
    ansText: "不能（會自動閉上）",
    note: "打噴嚏時胸腔與臉部壓力瞬間變大，大腦會發出保護指令讓眼皮緊閉。"
  },
  {
    q: "地球上製造最多「氧氣」的地方，並不是亞馬遜熱帶雨林，而是哪裡？",
    hint1: "占了地球表面積約 70% 的地方。",
    hint2: "裡面有許多鯨魚、海豚與海藻生活的地方。",
    ansText: "海洋（大海）",
    note: "地球超過一半的氧氣是由海洋裡面的微小浮游植物與海藻行光合作用製造出來的！"
  },
  {
    q: "許多牛仔褲右側大口袋上方，還有一個連手指都很難伸進去的「迷你小口袋」，最初設計用來裝什麼？",
    hint1: "以前人們看時間隨身攜帶的圓形計時器。",
    hint2: "「懷○」（用鍊子掛在身上的小鐘錶）。",
    ansText: "懷錶（小手錶）",
    note: "早期牛仔褲設計時，專門在褲袋上方縫一個小口袋，用來收納易碎的「懷錶」。"
  },
  {
    q: "「袋熊」是世界上唯一能排出「正方體（方形）」大便的動物，這個方塊形狀對牠們有什麼好處？",
    hint1: "袋熊習慣把大便堆在領地邊界做記號。",
    hint2: "方形跟圓球形比起來，比較不容易發生什麼事？",
    ansText: "不容易滾走（方便堆疊做記號）",
    note: "袋熊視力不好，習慣把便便堆成小山劃分地盤，正方體形狀才不會隨便滾落！"
  },
  {
    q: "把一顆新鮮雞蛋放進「純水」裡會沉到底部；若想讓這顆雞蛋「浮起來」，只要在水裡加入大量什麼調味料？",
    hint1: "廚房裡最常見、吃起來鹹鹹的白色調味料。",
    hint2: "兩個字，叫做「○巴」。",
    ansText: "鹽巴（食鹽）",
    note: "水裡加入大量鹽巴會變重（密度變大），浮力增加就會把雞蛋托起來浮在水面上！"
  },
  {
    q: "幾千年前的古埃及人在建造金字塔時期，就已經發明了現代人每天早上刷牙都會用到的哪兩樣清潔用品？",
    hint1: "每天起床刷牙必備的兩樣東西（寫出其中一樣就算對）。",
    hint2: "一個拿在手上刷，一個擠在上面。",
    ansText: "牙刷與牙膏",
    note: "古埃及人早在幾千年前就用蛋殼粉與植物調製「牙膏」，並把樹枝前端磨散製成最早的「牙刷」。"
  },
  {
    q: "「無尾熊」明明叫做熊，但牠們的寶寶跟袋鼠一樣，剛出生時是躲在媽媽身體哪裡長大的？",
    hint1: "並不是背在背上，也不是抱在懷裡。",
    hint2: "肚子前面有一個專門裝寶寶的口袋。",
    ansText: "育兒袋（肚子上的袋子）",
    note: "無尾熊其實不是熊，而是跟袋鼠一樣的「有袋類動物」，寶寶會在媽媽肚子的育兒袋裡喝奶長大。"
  },
  {
    q: "我們在公園吹泡泡，不管是用圓形、三角形還是愛心形的吹泡泡棒，吹出來的泡泡最後都會變成什麼形狀？",
    hint1: "請畫出或寫出一個立體形狀。",
    hint2: "跟籃球、地球一樣的形狀。",
    ansText: "圓形（球形）",
    note: "空氣在泡泡膜裡面會往四面八方平均推擠，所以不管框框什麼形狀，泡泡都會縮成最省力的「圓球形」。"
  },
  {
    q: "小朋友小時候的「乳牙」總共有 20 顆，換牙長大成人的「恆牙」（含智齒）最多會有幾顆？",
    hint1: "比 20 顆還要多，大約在 30 顆左右。",
    hint2: "30 到 34 之間的一個雙數。",
    ansText: "32 顆（28～32 顆皆算對）",
    note: "成人恆牙上下排各 16 顆，總共 32 顆（如果沒有長出 4 顆智齒則是 28 顆）。"
  },
  {
    q: "過馬路時看到的「斑馬線」，為什麼要畫成「一黑一白」相間的條紋，而不是全部塗成白色？",
    hint1: "跟開車駕駛的眼睛視覺有關。",
    hint2: "黑白相間在遠處看起來比較「醒○」（不容易看漏）。",
    ansText: "更醒目（對比強烈容易看見）",
    note: "柏油路是深灰黑色的，加上白色條紋形成強烈黑白對比，讓駕駛老遠就能一眼注意到行人穿越道。"
  },
  {
    q: "我們常說「蜜蜂採花蜜」，那勤勞的工蜂用尾巴的毒針螫完敵人之後，這隻蜜蜂通常會發生什麼事？",
    hint1: "並不會飛走沒事。",
    hint2: "因為毒針上有倒鉤拔不出來，連內臟都會被拉出。",
    ansText: "會死掉",
    note: "蜜蜂的螫針有倒鉤，刺進皮膚後拔不出來，飛走時會連帶拉傷腹部器官，所以很快就會死掉。"
  },
  {
    q: "我們常吃的「爆米花」是用玉米粒爆出來的，那軟綿綿的「棉花糖」裡面有沒有含有一丁點真正的「棉花」？",
    hint1: "寫「有」或「沒有」。",
    hint2: "它全部都是用「砂糖」加熱融化甩成細絲做的。",
    ansText: "沒有（全部都是糖絲）",
    note: "棉花糖完全不含棉花，而是把砂糖加熱融化後，透過高速旋轉離心力甩出細如棉絮的糖絲。"
  },
  {
    q: "「企鵝」雖然是鳥類，但牠們不會在天上飛，那企鵝在「水裡面」游泳的速度跟人類奧運游泳選手比，誰比較快？",
    hint1: "寫「企鵝」或「人類」。",
    hint2: "企鵝的翅膀在水裡就像超強划槳，時速可達 30 多公里！",
    ansText: "企鵝（快非常多）",
    note: "人類游泳世界紀錄時速約 8 公里，而巴布亞企鵝在水裡衝刺時速可達 36 公里，是人類的 4 倍多！"
  },
  {
    q: "夏天的時候，太陽曬在「黑色衣服」和「白色衣服」上面，穿哪一種顏色的衣服會覺得比較熱？",
    hint1: "寫「黑色」或「白色」。",
    hint2: "這個顏色會把太陽光全部吸進去不反射。",
    ansText: "黑色衣服",
    note: "白色會把大部分陽光反射掉，而「黑色」會吸收最多太陽光熱能，所以穿黑衣服會更熱。"
  },
  {
    q: "人類全身上下唯一「一出生就跟長大後差不多大」、幾乎不會再長大的器官是哪一個？",
    hint1: "在臉上的五官之一。",
    hint2: "這也是為什麼小嬰兒看起來都水汪汪、大眼睛的原因。",
    ansText: "眼睛（眼球）",
    note: "人剛出生時眼球大小就已經接近大人的 70%～80%，之後幾乎不再長大，所以嬰兒眼睛看起來特別大。"
  },
  {
    q: "「公雞」每天早上太陽升起時都會「咕咕咕」大叫，如果把公雞關在全黑、完全看不到太陽的房間裡，牠早上還會準時叫嗎？",
    hint1: "寫「會」或「不會」。",
    hint2: "公雞身體裡面有非常準時的「生理時鐘」。",
    ansText: "會（體內有生理時鐘）",
    note: "科學實驗發現，就算關在全黑房間看不到陽光，公雞體內的生理時鐘依然會讓牠在清晨準時啼叫。"
  },
  {
    q: "我們喝珍珠奶茶或飲料時使用的「吸管」，之所以能把飲料吸進嘴巴裡，主要是靠什麼力量把飲料「壓」上來的？",
    hint1: "並不是嘴巴直接把飲料「吸」起來，而是外面有股看不見的力量把飲料推進管子裡。",
    hint2: "跟地球周圍包覆著我們的「空氣」有關，是一種物理「○力」（四個字）。",
    ansText: "大氣壓力（空氣壓力）",
    note: "吸走吸管內空氣後管內壓力變小，杯子外面較大的「大氣壓力」就會把飲料推進吸管送進嘴裡。"
  },
  {
    q: "台灣有「水果王國」的美稱，其中外皮長滿尖刺、果肉金黃香甜，常被做成台灣伴手禮糕餅的是哪一種水果？",
    hint1: "台語發音叫做「旺來」，代表好運旺旺來。",
    hint2: "兩個字的水果名稱。",
    ansText: "鳳梨",
    note: "鳳梨台語諧音「旺來」，象徵好運興旺，也是台灣最著名的代表性農產水果之一。"
  }
];

let d4Index = 0;
let d4Locked = false;
let d4HintShown = false;

function initDevilStage4() {
  clearAllTimers();
  d4Index = 0;
  d4Locked = false;
  d4HintShown = false;
  showScreen("screen-devil-stage4");
  renderDevilStage4Question();
}

function renderDevilStage4Question() {
  clearAllTimers();
  d4Locked = false;
  d4HintShown = false;

  const item = devilTriviaQuiz[d4Index];
  const numStr = String(d4Index + 1).padStart(2, "0");
  const totalStr = String(devilTriviaQuiz.length).padStart(2, "0");

  const progressEl = document.getElementById("d4-progress");
  if (progressEl) progressEl.textContent = `第 ${numStr} / ${totalStr} 題`;

  const questionEl = document.getElementById("d4-question");
  if (questionEl) questionEl.textContent = item.q;

  const qWrap = document.getElementById("d4-question-wrap");
  if (qWrap) {
    qWrap.classList.remove("d4-enter");
    if (typeof qWrap.offsetWidth !== "undefined") void qWrap.offsetWidth;
    qWrap.classList.add("d4-enter");
  }

  // 重設提示區：線索 1 一開始即顯示，線索 2 預設隱藏（絕不延續上一題狀態）
  const hint1El = document.getElementById("d4-hint1-text");
  const hint2El = document.getElementById("d4-hint2-text");
  if (hint1El) hint1El.textContent = item.hint1;
  if (hint2El) hint2El.textContent = item.hint2;

  const hintPanel = document.getElementById("d4-hint-panel");
  if (hintPanel) {
    hintPanel.classList.remove("hidden", "d4-hint-open");
  }
  const hint2Row = document.getElementById("d4-hint2-row");
  if (hint2Row) {
    hint2Row.classList.add("hidden");
    hint2Row.classList.remove("d4-hint-open");
  }

  // 重設操作按鈕區：顯示「顯示提示」與「公布答案」
  const preActions = document.getElementById("d4-pre-actions");
  if (preActions) preActions.classList.remove("hidden");

  const hintBtn = document.getElementById("d4-hint-btn");
  if (hintBtn) {
    hintBtn.disabled = false;
    hintBtn.textContent = "💡 顯示提示";
  }

  const revealBtn = document.getElementById("d4-reveal-btn");
  if (revealBtn) {
    revealBtn.disabled = false;
  }

  // 重設答案、解析與下一題按鈕（未公布答案前一律隱藏）
  const answerZone = document.getElementById("d4-answer-zone");
  const answerCard = document.getElementById("d4-answer-card");
  const explainCard = document.getElementById("d4-explain-card");
  const nextWrap = document.getElementById("d4-next-wrap");
  const resLine = document.getElementById("d4-result-line");
  const principleEl = document.getElementById("d4-principle-text");

  if (answerZone) answerZone.classList.add("hidden");
  if (answerCard) answerCard.classList.remove("d4-reveal-in");
  if (explainCard) {
    explainCard.classList.add("hidden");
    explainCard.classList.remove("d4-explain-in");
  }
  if (nextWrap) {
    nextWrap.classList.add("hidden");
    nextWrap.classList.remove("d4-explain-in");
  }
  if (resLine) resLine.textContent = "";
  if (principleEl) principleEl.textContent = "";
}

function revealDevilStage4Hint() {
  if (d4Locked || d4HintShown) return;
  d4HintShown = true;
  playClick();

  const hint2Row = document.getElementById("d4-hint2-row");
  if (hint2Row) {
    hint2Row.classList.remove("hidden", "d4-hint-open");
    if (typeof hint2Row.offsetWidth !== "undefined") void hint2Row.offsetWidth;
    hint2Row.classList.add("d4-hint-open");
  }

  const hintBtn = document.getElementById("d4-hint-btn");
  if (hintBtn) {
    hintBtn.disabled = true;
    hintBtn.textContent = "✅ 已顯示提示";
  }
}

function revealDevilStage4Answer() {
  if (d4Locked) return;
  d4Locked = true;
  const myGen = timerGeneration;

  playDevilStage4RevealSound();

  const item = devilTriviaQuiz[d4Index];
  const hintPanel = document.getElementById("d4-hint-panel");
  const preActions = document.getElementById("d4-pre-actions");
  const hintBtn = document.getElementById("d4-hint-btn");
  const revealBtn = document.getElementById("d4-reveal-btn");

  // 公布答案後不再顯示提示區與答題前操作按鈕
  if (hintPanel) hintPanel.classList.add("hidden");
  if (hintBtn) hintBtn.disabled = true;
  if (revealBtn) revealBtn.disabled = true;
  if (preActions) preActions.classList.add("hidden");

  const answerZone = document.getElementById("d4-answer-zone");
  const answerCard = document.getElementById("d4-answer-card");
  const explainCard = document.getElementById("d4-explain-card");
  const nextWrap = document.getElementById("d4-next-wrap");
  const nextBtn = document.getElementById("d4-next-btn");
  const resLine = document.getElementById("d4-result-line");
  const principleEl = document.getElementById("d4-principle-text");

  if (resLine) resLine.textContent = item.ansText;
  if (principleEl) principleEl.textContent = item.note;
  if (nextBtn) {
    nextBtn.textContent = d4Index === devilTriviaQuiz.length - 1 ? "完成本關 🏆" : "下一題 ➔";
  }

  // 先呈現正確答案，隨後柔和顯示完整解析與下一題按鈕（原畫面顯示，不跳彈窗）
  if (answerZone) answerZone.classList.remove("hidden");
  if (answerCard) {
    answerCard.classList.remove("d4-reveal-in");
    if (typeof answerCard.offsetWidth !== "undefined") void answerCard.offsetWidth;
    answerCard.classList.add("d4-reveal-in");
  }

  const explainTimer = setTimeout(() => {
    if (myGen !== timerGeneration) return;
    if (explainCard) {
      explainCard.classList.remove("hidden", "d4-explain-in");
      if (typeof explainCard.offsetWidth !== "undefined") void explainCard.offsetWidth;
      explainCard.classList.add("d4-explain-in");
    }
    if (nextWrap) {
      nextWrap.classList.remove("hidden", "d4-explain-in");
      if (typeof nextWrap.offsetWidth !== "undefined") void nextWrap.offsetWidth;
      nextWrap.classList.add("d4-explain-in");
    }
  }, 240);
  activeTimeouts.push(explainTimer);
}

function nextDevilStage4Question() {
  if (!d4Locked) return;
  d4Index++;
  if (d4Index < devilTriviaQuiz.length) {
    renderDevilStage4Question();
  } else {
    showResultModal(
      "⚡ 冷知識終極大挑戰破關！",
      `恭喜完成全部 ${devilTriviaQuiz.length} 題惡魔級冷知識終極挑戰！`,
      {
        context: "devil-s4",
        showReplay: false,
        showNextRound: false,
        customWinSound: playDevilStage4WinSound
      }
    );
  }
}

// ==========================================
// 關閉開場歡迎彈窗、保留既有隊伍分數並套用新組數
// ==========================================
function enterGame(event) {
  // 啟動按鈕採用防護式處理：音效初始化失敗不得阻止遊戲開始。
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }
  try { playClick(); } catch (err) { console.warn("啟動音效播放失敗，略過音效：", err); }
  const checkedRadio = document.querySelector('input[name="team-count"]:checked');
  const selectedCount = checkedRadio ? parseInt(checkedRadio.value, 10) : 0;

  if (selectedCount === 0) {
    teamCount = 0;
    teamScores = [];
    scoreboardCollapsed = false;
  } else {
    const nextScores = new Array(selectedCount).fill(0);
    for (let i = 0; i < Math.min(teamScores.length, selectedCount); i++) {
      nextScores[i] = teamScores[i] || 0;
    }
    teamCount = selectedCount;
    teamScores = nextScores;
    scoreboardCollapsed = false;
  }

  saveScores();
  renderScoreboard();
  syncScoreboardOffset();
  const welcomeModal = document.getElementById("modal-welcome");
  if (welcomeModal) {
    welcomeModal.classList.add("hidden");
    welcomeModal.setAttribute("aria-hidden", "true");
  }
}
