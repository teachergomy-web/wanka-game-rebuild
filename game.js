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

const bgmMelody = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 698.46,
  659.25, 0, 523.25, 392.00, 440.00, 523.25, 587.33, 0,
  523.25, 0, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33,
  523.25, 659.25, 587.33, 493.88, 523.25, 0, 0, 0
];

// 原創電影風格離線音軌；音樂與音效分開控制。
const cinematicMusic = new Audio("audio/bgm.wav");
cinematicMusic.loop = true;
cinematicMusic.volume = 0.68;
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
function stopDevilAmbience() { cinematicMusic.pause(); cinematicMusic.currentTime = 0; }
function hauntedBeat() {
  if (cinematicMusic.paused && bgmEnabled) cinematicMusic.play().catch(() => {});
}
function startBGMIfNeeded() {
  if (bgmEnabled && currentGameMode === "devil") hauntedBeat();
  if (!bgmEnabled || bgmTimer) return;
  bgmTimer = setInterval(() => {
    if (!bgmEnabled || !audioCtx || audioCtx.state !== "running") return;
    if (currentGameMode === "devil") hauntedBeat(bgmStep);
    else {
      const freq = bgmMelody[bgmStep % bgmMelody.length];
      if (freq > 0) playTone(freq, 0.22, "sine", 0.04);
    }
    bgmStep++;
  }, 260);
}

function toggleBGM() {
  ensureAudio();
  bgmEnabled = !bgmEnabled;
  const btn = document.getElementById("btn-bgm");
  if (bgmEnabled) {
    btn.textContent = "🎵 音樂：開";
    startBGMIfNeeded();
    playClick();
  } else {
    btn.textContent = "🔇 音樂：關";
    clearInterval(bgmTimer); bgmTimer = null; stopDevilAmbience();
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
function saveScores() { try { localStorage.setItem("playka-v11", JSON.stringify({teamCount, teamScores})); } catch (_) {} }
function restoreScores() { try { const v = JSON.parse(localStorage.getItem("playka-v11")); if (!v || ![0,2,3,4,5,6].includes(v.teamCount) || !Array.isArray(v.teamScores) || v.teamScores.length !== v.teamCount || !v.teamScores.every(n => Number.isSafeInteger(n) && n >= 0)) return; teamCount=v.teamCount; teamScores=v.teamScores; const radio=document.querySelector(`input[name="team-count"][value="${teamCount}"]`); if(radio) radio.checked=true; renderScoreboard(); } catch (_) {} }
window.addEventListener("DOMContentLoaded", restoreScores);

function setupTeams(count) {
  teamCount = count;
  teamScores = new Array(count).fill(0);
  renderScoreboard();
}

function renderScoreboard() {
  const bar = document.getElementById("scoreboard-bar");
  const container = document.getElementById("team-scores-container");
  if (!bar || !container) return;

  if (teamCount <= 0) {
    bar.classList.add("hidden");
    return;
  }

  bar.classList.remove("hidden");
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
}

function addTeamScore(idx, delta) {
  if (idx < 0 || idx >= teamCount) return;
  teamScores[idx] = Math.max(0, teamScores[idx] + delta);
  saveScores();
  const numEl = document.getElementById(`team-score-${idx}`);
  if (numEl) numEl.textContent = teamScores[idx];

  if (delta > 0) {
    playCorrect();
    const chip = document.getElementById(`team-chip-${idx}`);
    if (chip) {
      const floatEl = document.createElement("span");
      floatEl.className = "plus-one-float";
      floatEl.textContent = "+1";
      chip.appendChild(floatEl);
      setTimeout(() => floatEl.remove(), 750);
    }
  } else {
    playClick();
  }
}

function resetTeamScores() {
  if (!confirm("確定將所有組別分數歸零？")) return;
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
      desc: "趣味動物與自然科學四選一冷知識，答題後立即揭曉科學原理講解。",
      meta: "45 題 · 四選一",
      logoSrc: "images/title-angel-1.png"
    },
    {
      stageNum: 2,
      name: "極限記憶翻牌",
      desc: "動物、水果與綜合三回合記憶配對挑戰，開局亮牌預覽並支援偷看與洗牌。",
      meta: "3 回合 · 配對挑戰",
      logoSrc: "images/title-angel-2.png"
    },
    {
      stageNum: 3,
      name: "瘋狂看圖猜謎",
      desc: "涵蓋日常語詞諧音、成語諧音與 5.0x 動物食物微距特寫，四大主題自由切換。",
      meta: "45 題 · 四大主題",
      logoSrc: "images/title-angel-3.png"
    },
    {
      stageNum: 4,
      name: "觀察記憶王",
      desc: "每張圖片限時觀察 10 秒後拉下布幕，憑記憶連續回答畫面中的所有細節題。",
      meta: "15 張圖 · 共 32 題",
      logoSrc: "images/title-angel-4.png"
    }
  ],
  devil: [
    {
      stageNum: 1,
      name: "成語大挑戰",
      desc: "根據螢幕上的 Emoji 組合在小白板手寫四字成語，支援單字提示與詳解。",
      meta: "30 題 · 小白板手寫",
      logoSrc: "images/title-devil-1.png"
    },
    {
      stageNum: 2,
      name: "超硬核極限記憶翻牌",
      desc: "三回合蓋牌後全面隨機換位洗牌，回合越高換位越快、偷看次數逐回遞減。",
      meta: "3 回合 · 換位洗牌",
      logoSrc: "images/title-devil-2.png"
    },
    {
      stageNum: 3,
      name: "詞諧音大挑戰",
      desc: "看諧音圖在小白板手寫二字日常語詞，支援注音音首提示與完整諧音解析。",
      meta: "15 題 · 小白板手寫",
      logoSrc: "images/title-devil-3.png"
    },
    {
      stageNum: 4,
      name: "冷知識終極大挑戰",
      desc: "國小進階無選項手寫冷知識，提供兩階段提示與原理小教室深度解析。",
      meta: "20 題 · 進階手寫",
      logoSrc: "images/title-devil-4.png"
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
  stopDevilAmbience();
  currentGameMode = mode;
  // 切換模式時一律回到第一關，不保留前一個模式的關卡索引
  currentStageIndex = 0;
  bgmStep = 0;
  playClick();
  const isDevil = mode === "devil";
  if (isDevil && isModeChanged) cinematic("intro", 0.52);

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
    title: "第一關：冷知識大考驗",
    rules: [
      "共有 <strong>45 題</strong> 趣味動物與自然科學四選一冷知識。",
      "每題選定答案後會立即公布對錯並顯示科學原理講解。",
      "若想挑戰無選項手寫版，請回主畫面切換至「惡魔版」。"
    ]
  },
  2: {
    icon: "🃏",
    title: "第二關：極限記憶翻牌",
    rules: [
      "共有 <strong>3 個回合</strong>（動物 4 對、水果 4 對、綜合 6 對）。",
      "開局會先亮牌預覽 5～8 秒，蓋牌後點擊翻出相同配對。",
      "每回合可使用 <strong>2 次「👁 偷看」</strong>，亦可隨時洗牌重玩。"
    ]
  },
  3: {
    icon: "🖼️",
    title: "第三關：瘋狂看圖猜謎",
    rules: [
      "共有 <strong>45 題</strong>，涵蓋日常語詞諧音、成語諧音、動物特寫與食物特寫。",
      "特寫題會局部放大 5.0 倍，觀察細節選出正確答案！",
      "點擊上方分頁標籤可隨時跳轉到不同主題。"
    ]
  },
  4: {
    icon: "🎭",
    title: "第四關：觀察記憶王",
    rules: [
      "每題先觀看圖片 <strong>10 秒</strong>，時間到後會拉下遮布。",
      "觀察期間可點擊右上角按鈕暫停計時。",
      "憑記憶回答題目，答完立即揭曉圖片與解析！"
    ]
  }
};

const devilStageRulesConfig = {
  1: {
    icon: "🀄",
    title: "惡魔版第一關：成語大挑戰（30 題）",
    rules: [
      "根據螢幕上的 <strong>Emoji 組合</strong> 在小白板手寫四字成語（無選項）。",
      "卡關時可點擊 <strong>「💡 提示一個字」</strong> 隨機亮出其中一個字。",
      "作答完畢後按下 <strong>「📢 公布答案」</strong> 補齊並顯示解析。"
    ]
  },
  2: {
    icon: "🔥",
    title: "惡魔版第二關：超硬核極限記憶翻牌",
    rules: [
      "共有 <strong>3 個回合</strong>，蓋牌後<strong>全都會進行隨機換位洗牌</strong>！",
      "回合越高，換位次數越多、移動速度越快、預覽時間越緊湊。",
      "偷看次數逐回遞減：第 1 回合 <strong>2 次</strong>、第 2 回合 <strong>1 次</strong>、第 3 回合 <strong>0 次</strong>。"
    ]
  },
  3: {
    icon: "🎭",
    title: "惡魔版第三關：詞諧音大挑戰（15 題）",
    rules: [
      "看諧音圖猜出 <strong>2 字日常語詞</strong>（無選項手寫版）。",
      "支援注音音首提示與完整諧音設計解析。"
    ]
  },
  4: {
    icon: "⚡",
    title: "惡魔版第四關：冷知識終極大挑戰（20 題）",
    rules: [
      "專為國小進階挑戰設計的 <strong>20 題</strong> 手寫冷知識（無選項）。",
      "預設顯示題目與提示 1，可按 <strong>「💡 顯示提示 2」</strong> 取得更多線索。",
      "點擊 <strong>「📢 公布答案」</strong> 揭曉標準答案與原理小教室。"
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
  if (typeof s4ObserveTimer !== "undefined" && s4ObserveTimer !== null) {
    clearInterval(s4ObserveTimer);
    s4ObserveTimer = null;
  }
}

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId)?.classList.add("active");
  const btnHome = document.getElementById("btn-home");
  if (btnHome) {
    btnHome.classList.toggle("hidden", screenId === "screen-menu");
  }
  syncScoreboardOffset();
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
  playWin();
  resultModalContext = options.context || "normal-s2";
  document.getElementById("result-title").textContent = title;
  document.getElementById("result-desc").textContent = desc;
  renderResultPodium();

  const replayBtn = document.getElementById("btn-modal-replay");
  const nextRoundBtn = document.getElementById("btn-modal-next-round");
  if (replayBtn) replayBtn.classList.toggle("hidden", !options.showReplay);
  if (nextRoundBtn) nextRoundBtn.classList.toggle("hidden", !options.showNextRound);

  document.getElementById("modal-result")?.classList.remove("hidden");
}

function closeResultAndHome() {
  document.getElementById("modal-result")?.classList.add("hidden");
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

function openAnswerModal({ icon, title, isCorrect, explanation, nextLabel = "下一題 ➔", onNext }) {
  const modal = document.getElementById("modal-answer-explain");
  const iconEl = document.getElementById("answer-modal-icon");
  const titleEl = document.getElementById("answer-modal-title");
  const bodyEl = document.getElementById("answer-modal-body");
  const nextBtn = document.getElementById("answer-modal-next-btn");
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
// STAGE 1：一般版 45 題冷知識大考驗（四選一）
// （若之後找到原本的 triviaQuestions，整段覆蓋此陣列即可）
// ==========================================
const triviaQuestions = [
  { q: "章魚的身體裡一共有幾顆心臟？", opts: ["1 顆", "2 顆", "3 顆", "4 顆"], ans: 2, note: "章魚擁有三顆心臟，其中兩顆稱為鰓心，負責將血液泵入鰓進行氣體交換，第三顆稱為全身心臟，負責將充氧血液分配到身體的其他部位。這種多心臟結構，使最初的章魚能夠在低氧環境中高效地供應氧氣，滿足其高代謝需求。" },
  { q: "長頸鹿的脖子非常長，那牠的脖子有幾塊頸椎骨？", opts: ["7 塊", "12 塊", "18 塊", "25 塊"], ans: 0, note: "長頸鹿跟人類一樣都只有 7 塊頸椎骨，脖子可達約 2～2.4 公尺，單節頸椎常超過 28 公分" },
  { q: "下列哪一種動物可以「站著睡覺」也不容易摔倒？", opts: ["大象", "馬", "熊", "老虎"], ans: 1, note: "馬的前後腿骨骼、肌腱、韌帶與軟組織能像卡榫一樣，在肌肉放鬆時穩住肩、膝、踝關節，不用一直出力就能站著休息。" },
  { q: "蝴蝶主要是用身體的哪一個部位來「嘗味道」？", opts: ["翅膀", "尾巴", "腳", "背殼"], ans: 2, note: "蝴蝶的腳上有味覺受器，踩到葉子就能判斷適不適合停留或產卵。" },
  { q: "北極熊白白的毛髮底下，真正的「皮膚」是什麼顏色？", opts: ["粉紅色", "白色", "淡黃色", "黑色"], ans: 3, note: "北極熊毛髮其實是透明中空的，底下是黑皮膚，有助於吸收陽光熱能。" },
  { q: "哪一種鳥類可以在空中「往後倒退」飛行？", opts: ["麻雀", "老鷹", "蜂鳥", "企鵝"], ans: 2, note: "蜂鳥的翅膀會呈 8 字形快速拍打，因此能懸停甚至倒著飛！" },
  { q: "海豚睡覺時通常怎麼睡，才不會忘記浮出水面換氣？", opts: ["左右腦輪流睡", "潛到海底憋氣", "永遠不睡覺", "把尾巴掛在石頭上"], ans: 0, note: "海豚睡覺時一次只睡一半大腦，另一半保持清醒與一隻眼睛睜開。" },
  { q: "蝸牛的身體裡面，有沒有像人類一樣堅硬的「脊椎骨」？", opts: ["有 1 根", "有 10 根", "沒有", "只有幼年時有"], ans: 2, note: "蝸牛屬於軟體無脊椎動物，身體裡沒有脊椎骨，靠外殼保護身體。" },
  { q: "鯊魚的骨架主要是用什麼材質組成的？", opts: ["硬骨", "軟骨", "鐵質", "空心管"], ans: 1, note: "鯊魚屬於軟骨魚，彈性又輕盈的軟骨讓牠在海中游泳更靈活。" },
  { q: "目前地球上已知體型最大的動物是哪一種？", opts: ["非洲象", "大白鯊", "藍鯨", "長頸鹿"], ans: 2, note: "藍鯨身長可達約 30 公尺，是地球史上已知體型最大的動物。" },
  { q: "駱駝背上的「駝峰」裡面主要儲存的是什麼？", opts: ["純水", "脂肪", "沙子", "空氣"], ans: 1, note: "駝峰裡存的是脂肪，代謝分解時可以提供能量並產生水分。" },
  { q: "變色龍改變體色，最主要的目的通常包含下列哪一項？", opts: ["嚇唬大象", "溝通情緒與調節體溫", "讓自己變透明", "吸引人類"], ans: 1, note: "除了躲避天敵，變色龍更常藉由變色表達情緒、求偶及調節體溫。" },
  { q: "世界上體型最大，但「不會飛」的鳥類是哪一種？", opts: ["鴯鶓", "鴕鳥", "企鵝", "孔雀"], ans: 1, note: "鴕鳥是現存最大的鳥類，雖然不會飛，但奔跑速度非常快。" },
  { q: "海獺在海面上浮著睡覺時，為什麼常常會互相「手牽著手」？", opts: ["比較暖和", "玩躲貓貓", "怕睡著後被海流沖散", "比較容易抓魚"], ans: 2, note: "海獺睡覺時常牽手或捲住海藻，避免彼此被海浪沖得太遠。" },
  { q: "蚊子之中，主要是哪一種性別會叮咬人類吸血？", opts: ["公蚊子", "母蚊子", "公母都會", "幼蟲才會"], ans: 1, note: "母蚊子需要血液中的蛋白質來孕育蟲卵，公蚊子主要吸食植物汁液。" },
  { q: "貓頭鷹的頭部轉動範圍很大，大約可以轉動幾度？", opts: ["90 度", "120 度", "180 度", "270 度"], ans: 3, note: "貓頭鷹眼球不太能轉動，靠著比人類多的頸椎，頭部可轉約 270 度。" },
  { q: "樹懶行動緩慢，牠消化一整頓樹葉食物大約需要多久？", opts: ["10 分鐘", "2 小時", "半天", "好幾天甚至數週"], ans: 3, note: "樹懶的新陳代謝非常慢，消化樹葉常常需要好幾天到好幾週。" },
  { q: "河馬皮膚常會分泌紅色液體（俗稱血汗），它的真正作用是什麼？", opts: ["真的在流血", "天然防曬與保濕抗菌", "用來寫字", "嚇跑小魚"], ans: 1, note: "那不是血液，而是河馬的天然「防曬乳」，也能保護皮膚保濕抗菌。" },
  { q: "哪一種海洋動物是由「爸爸」把受精卵放進育兒袋裡孵化？", opts: ["小丑魚", "海龜", "海馬", "章魚"], ans: 2, note: "母海馬把卵產進公海馬腹部的育兒袋，由海馬爸爸負責孵育寶寶。" },
  { q: "螞蟻找到食物後，通常會留下什麼訊號通知同伴路線？", opts: ["大聲叫喊", "氣味（費洛蒙）", "吐泡泡", "貼紙記號"], ans: 1, note: "螞蟻會在路上留下費洛蒙氣味，讓同伴順著味道排隊搬運食物。" },
  { q: "蜻蜓擁有兩顆巨大的複眼，這帶給牠什麼厲害的優勢？", opts: ["晚上看書不傷眼", "幾乎 360 度的超廣視野", "能看見地底寶藏", "不用眨眼也不怕風"], ans: 1, note: "超大的複眼讓蜻蜓能同時注意到四面八方的動靜，方便捕食飛蟲。" },
  { q: "牛的消化系統很特別，一共有幾個胃室來幫忙反芻消化？", opts: ["1 個", "2 個", "3 個", "4 個"], ans: 3, note: "牛有瘤胃、蜂巢胃、重瓣胃、皺胃共 4 個胃室，能分解植物纖維。" },
  { q: "大部分的螃蟹走路時，習慣往哪一個方向移動？", opts: ["倒著走", "橫著走", "跳著走", "轉圈走"], ans: 1, note: "螃蟹腿部關節構造的關係，讓牠橫向左右移動最快速順暢。" },
  { q: "青蛙在吞嚥較大的食物時，身體的哪一個部位會幫忙往下壓？", opts: ["眼球", "耳朵", "前腳", "肚皮"], ans: 0, note: "由於青蛙沒有牙齒可以咀嚼，必須整隻吞下獵物。吞嚥時，牠們會收縮眼部肌肉把眼球往下、往口腔內壓，就像兩根小活塞一樣直接頂住食物，將獵物推向食道。" },
  { q: "太陽系的八大行星中，體積最大的是哪一顆？", opts: ["地球", "火星", "木星", "金星"], ans: 2, note: "木星是氣態巨行星，體積大到能裝進超過一千顆地球。" },
  { q: "地球繞太陽公轉一圈，大約需要多久的時間？", opts: ["24 小時", "30 天", "180 天", "365 天"], ans: 3, note: "地球公轉一圈約需 365 天，也就是我們說的一年。" },
  { q: "地球自己不停「自轉」一圈，會造成哪一種日常現象？", opts: ["日夜交替", "四季變化", "火山爆發", "彩虹出現"], ans: 0, note: "地球自轉讓面向太陽的地方是白天，背向太陽的地方是黑夜。" },
  { q: "我們晚上看到的明亮月亮，其實是怎麼發光的？", opts: ["自己燃燒發光", "反射太陽光", "反射城市燈光", "月亮上有手電筒"], ans: 1, note: "月球本身不會發光，我們看到的是它反射太陽光的光線。" },
  { q: "在幾乎沒有空氣的「外太空」，如果物體發生碰撞能直接聽到爆炸聲嗎？", opts: ["非常大聲", "很小聲", "不能", "只有晚上能聽見"], ans: 2, note: "聲音需要空氣、水或固體等介質傳播，外太空是真空，無法直接傳聲。" },
  { q: "閃電和打雷同時發生，為什麼總是「先看到閃電、再聽到雷聲」？", opts: ["雷聲比較膽小", "光速比音速快很多", "閃電位置離地面比較近", "耳朵反應太慢"], ans: 1, note: "光速每秒約 30 萬公里，音速在空氣中每秒約 340 公尺，差距非常大。" },
  { q: "雨後出現的彩虹，一般情況下「最外側」是什麼顏色？", opts: ["紫色", "藍色", "紅色", "綠色"], ans: 2, note: "彩虹由外而內依序是紅、橙、黃、綠、藍、靛、紫，紅色在最外側。" },
  { q: "在一般海平面大氣壓力下，純水加熱到攝氏幾度會沸騰？", opts: ["50 度", "80 度", "100 度", "120 度"], ans: 2, note: "標準大氣壓下，純水 0°C 結冰、100°C 沸騰。" },
  { q: "冰塊放在水裡會浮起來，代表冰的密度比液態水大還是小？", opts: ["比水大", "比水小", "一模一樣", "看容器決定"], ans: 1, note: "水結成冰時體積會膨脹、密度變小，因此冰塊能浮在水面上。" },
  { q: "地球的空氣成分中，含量「最多」的是哪一種氣體？", opts: ["氧氣", "二氧化碳", "氮氣", "氫氣"], ans: 2, note: "空氣中氮氣約占 78%，氧氣約占 21%，其他氣體約占 1%。" },
  { q: "植物行光合作用製造養分時，需要吸收空氣中的哪一種氣體？", opts: ["二氧化碳", "氮氣", "氦氣", "一氧化碳"], ans: 0, note: "植物吸收二氧化碳和水，利用光能製造養分並釋放氧氣。" },
  { q: "植物主要靠哪一個器官來吸收土壤裡的水分與礦物質？", opts: ["花瓣", "葉子", "根", "果實"], ans: 2, note: "根部尤其是細小的根毛，能大大增加吸收水分和養分的表面積。" },
  { q: "仙人掌身上尖尖的「針刺」，其實是由植物的哪個部分演變來的？", opts: ["根", "花", "果實", "葉子"], ans: 3, note: "為了減少沙漠中水分蒸發並保護自己，仙人掌的葉子退化成了針刺。" },
  { q: "年輕的向日葵花盤常會隨著太陽微微轉向，這主要與什麼有關？", opts: ["根在走路", "光照與生長素分布", "風吹的方向", "蝴蝶停的位置"], ans: 1, note: "莖部向陽與背陽兩側的生長速度受生長素影響不同，導致花盤向光轉動。" },
  { q: "人類的手指頭泡水很久會起皺紋，科學研究認為這有什麼潛在功能？", opts: ["讓皮膚更快掉色", "幫助在潮濕環境增加抓握力", "代表手指在長高", "只是完全沒有用的意外"], ans: 1, note: "神經系統控制血管收縮形成皺紋，就像輪胎排水紋路一樣能增加止滑抓力。" },
  { q: "人類血液呈現紅色，主要是因為紅血球裡含有哪一種含鐵蛋白質？", opts: ["膠原蛋白", "葉綠素", "血紅素", "角蛋白"], ans: 2, note: "血紅素含有鐵離子，結合氧氣後會呈現鮮紅色。" },
  { q: "人體之中哪一個部位的材質「最堅硬」，甚至比骨頭還硬？", opts: ["大腿骨", "頭蓋骨", "指甲", "牙齒琺瑯質"], ans: 3, note: "包覆在牙齒最外層的琺瑯質（牙釉質）是人體最堅硬的組織。" },
  { q: "切洋蔥時常常會不小心流眼淚，最直接的原因是什麼？", opts: ["洋蔥太辣碰到手指", "釋放出刺激性氣體刺激眼睛", "空氣太乾燥", "刀子反光刺眼"], ans: 1, note: "洋蔥細胞破裂後會產生揮發性刺激物質，眼睛反射性流淚是為了沖淡它。" },
  { q: "磁鐵有 N 極和 S 極，把兩個「N 極」靠在一起時會發生什麼事？", opts: ["緊緊吸在一起", "互相排斥", "失去磁性", "發出音樂"], ans: 1, note: "磁鐵的基本性質是「同極相斥、異極相吸」。" },
  { q: "指南針的指針會穩定指向南北方向，主要是受到什麼的影響？", opts: ["太陽風", "地球磁場", "空氣對流", "月亮引力"], ans: 1, note: "地球本身像一顆巨大磁鐵，產生的地磁會引導磁針指向磁極方向。" },
  { q: "一般來說，我們應該面對太陽還是背對太陽站立，才容易看到彩虹？", opts: ["面對太陽", "背對太陽", "低頭看地板", "太陽正頭頂時"], ans: 1, note: "彩虹通常出現在太陽的對面天空，所以要背對太陽往有水滴的方向看。" }
];

let s1Index = 0;
let s1Locked = false;

function initStage1() {
  closeAnswerModal();
  showScreen("screen-stage1");
  s1Index = 0;
  renderStage1Question();
}

function renderStage1Question() {
  s1Locked = false;
  closeAnswerModal();
  const item = triviaQuestions[s1Index];
  document.getElementById("s1-progress").textContent = `第 ${s1Index + 1} / ${triviaQuestions.length} 題`;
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
let flippedCards = [];
let matchedPairs = 0;

function getS2Configs() {
  return s2IsDevil
    ? [
        { pairs: 4, name: "惡魔第 1 回合：動物混亂（4對）", pool: animalPool, preview: 5, swaps: 2, peek: 2, swapMs: 550 },
        { pairs: 4, name: "惡魔第 2 回合：水果風暴（4對）", pool: fruitPool, preview: 4, swaps: 3, peek: 1, swapMs: 420 },
        { pairs: 6, name: "惡魔第 3 回合：終極煉獄（6對）", pool: mixedPool, preview: 5, swaps: 4, peek: 0, swapMs: 320 }
      ]
    : [
        { pairs: 4, name: "第 1 回合：可愛動物（4對）", pool: animalPool, preview: 5, swaps: 0, peek: 2, swapMs: 550 },
        { pairs: 4, name: "第 2 回合：繽紛水果（4對）", pool: fruitPool, preview: 6, swaps: 0, peek: 2, swapMs: 550 },
        { pairs: 6, name: "第 3 回合：綜合挑戰（6對）", pool: mixedPool, preview: 8, swaps: 0, peek: 2, swapMs: 550 }
      ];
}

function updateRoundTabs() {
  for (let i = 0; i < 3; i++) {
    const tabEl = document.getElementById(`round-tab-${i}`);
    tabEl?.classList.toggle("active", i === s2Round);
    tabEl?.classList.toggle("devil-tab", s2IsDevil);
  }
  const pill = document.getElementById("s2-difficulty-pill");
  if (pill) {
    if (s2IsDevil) {
      const cfg = getS2Configs()[s2Round];
      pill.textContent = `🔥 預覽 ${cfg.preview} 秒・換位 ${cfg.swaps} 次・偷看 ${cfg.peek} 次`;
      pill.classList.remove("hidden");
    } else {
      pill.classList.add("hidden");
    }
  }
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
  const el = document.getElementById("s2-status");
  if (el) {
    el.className = "pill highlight";
    el.textContent = `已配對：${matchedPairs} / ${cfg.pairs} 對`;
  }
  const peekSpan = document.getElementById("peek-count");
  if (peekSpan) peekSpan.textContent = String(s2PeekLeft);
}

function setupMemoryRound() {
  clearAllTimers();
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
  board.style.gridTemplateColumns = "repeat(4, 1fr)";
  board.innerHTML = "";

  deck.forEach((item, index) => {
    const cardNum = index + 1;
    const card = document.createElement("div");
    card.className = "mem-card flipped";
    card.dataset.label = item.label;
    card.dataset.index = String(index);
    card.innerHTML = renderCardHTML("", item.emoji, item.label, cardNum, item.color);
    card.onclick = () => onCardClick(card);
    board.appendChild(card);
  });

  let previewSec = cfg.preview;
  const statusEl = document.getElementById("s2-status");
  statusEl.className = "pill warning";
  statusEl.textContent = cfg.swaps > 0
    ? `😈 惡魔預覽：${previewSec} 秒（稍後將換位 ${cfg.swaps} 次！）`
    : `👀 記憶預覽：${previewSec} 秒`;

  waitForImages(board, () => {
  const previewTimer = setInterval(() => {
    previewSec--;
    if (previewSec > 0) {
      statusEl.textContent = cfg.swaps > 0
        ? `😈 惡魔預覽：${previewSec} 秒（稍後將換位 ${cfg.swaps} 次！）`
        : `👀 記憶預覽：${previewSec} 秒`;
      if (previewSec <= 3) playUrgentTick(previewSec === 1);
    } else {
      clearInterval(previewTimer);
      playFlip();
      document.querySelectorAll("#memory-board .mem-card").forEach(c => c.classList.remove("flipped"));

      if (cfg.swaps > 0) {
        const t = setTimeout(() => {
          performDevilShuffles(cfg.swaps);
        }, 550);
        activeTimeouts.push(t);
      } else {
        s2BoardLocked = false;
        btnPeek.disabled = s2PeekLeft <= 0;
        updateStage2StatusDisplay();
      }
    }
  }, 1000);
  activeIntervals.push(previewTimer);
  });
}

function performDevilShuffles(timesLeft) {
  const cfg = getS2Configs()[s2Round];
  const statusEl = document.getElementById("s2-status");
  const btnPeek = document.getElementById("btn-peek");

  if (timesLeft <= 0) {
    s2BoardLocked = false;
    btnPeek.disabled = s2PeekLeft <= 0;
    updateStage2StatusDisplay();
    return;
  }

  statusEl.className = "pill danger";
  statusEl.textContent = `😈 惡魔洗牌換位中…（剩 ${timesLeft} 次）`;

  const board = document.getElementById("memory-board");
  const cards = Array.from(board.children);
  const total = cards.length;

  const idxA = Math.floor(Math.random() * total);
  let idxB = Math.floor(Math.random() * total);
  while (idxB === idxA) {
    idxB = Math.floor(Math.random() * total);
  }

  const cardA = cards[idxA];
  const cardB = cards[idxB];
  const rectA = cardA.getBoundingClientRect();
  const rectB = cardB.getBoundingClientRect();

  const dx = rectB.left - rectA.left;
  const dy = rectB.top - rectA.top;

  playSwapSound();
  cardA.classList.add("swapping");
  cardB.classList.add("swapping");

  cardA.style.transition = `transform ${cfg.swapMs}ms cubic-bezier(0.34, 1.56, 0.64, 1)`;
  cardB.style.transition = `transform ${cfg.swapMs}ms cubic-bezier(0.34, 1.56, 0.64, 1)`;
  cardA.style.transform = `translate(${dx}px, ${dy}px)`;
  cardB.style.transform = `translate(${-dx}px, ${-dy}px)`;

  const t = setTimeout(() => {
    const placeholder = document.createElement("div");
    board.insertBefore(placeholder, cardA);
    board.insertBefore(cardA, cardB);
    board.insertBefore(cardB, placeholder);
    board.removeChild(placeholder);

    [cardA, cardB].forEach(c => {
      c.style.transition = "none";
      c.style.transform = "";
      c.classList.remove("swapping");
      void c.offsetWidth;
      c.style.transition = "";
    });

    Array.from(board.children).forEach((c, newIdx) => {
      c.dataset.index = String(newIdx);
      const backEl = c.querySelector(".card-back");
      if (backEl) backEl.textContent = String(newIdx + 1);
    });

    const nextT = setTimeout(() => {
      performDevilShuffles(timesLeft - 1);
    }, 200);
    activeTimeouts.push(nextT);
  }, cfg.swapMs + 30);

  activeTimeouts.push(t);
}

function onCardClick(card) {
  if (s2BoardLocked) return;
  if (card.classList.contains("flipped") || card.classList.contains("matched")) return;

  playFlip();
  card.classList.add("flipped");
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    s2BoardLocked = true;
    const cfg = getS2Configs()[s2Round];
    const [c1, c2] = flippedCards;
    if (c1.dataset.label === c2.dataset.label) {
      playCorrect();
      c1.classList.add("matched");
      c2.classList.add("matched");
      flippedCards = [];
      matchedPairs++;
      s2BoardLocked = false;
      updateStage2StatusDisplay();

      if (matchedPairs === cfg.pairs) {
        document.getElementById("btn-peek").disabled = true;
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
        }, 700);
        activeTimeouts.push(t);
      }
    } else {
      playWrong();
      const t = setTimeout(() => {
        playFlip();
        c1.classList.remove("flipped");
        c2.classList.remove("flipped");
        flippedCards = [];
        s2BoardLocked = false;
      }, 1100);
      activeTimeouts.push(t);
    }
  }
}

function triggerPeek() {
  if (s2BoardLocked || s2PeekLeft <= 0) return;
  s2PeekLeft--;
  document.getElementById("peek-count").textContent = String(s2PeekLeft);
  const btnPeek = document.getElementById("btn-peek");
  btnPeek.disabled = true;
  s2BoardLocked = true;

  flippedCards = [];
  const unmatched = document.querySelectorAll("#memory-board .mem-card:not(.matched)");
  unmatched.forEach(c => c.classList.add("flipped"));

  let peekSec = 3;
  const statusEl = document.getElementById("s2-status");
  statusEl.className = "pill warning";
  statusEl.textContent = `👁️ 偷看時間：${peekSec} 秒`;

  const peekTimer = setInterval(() => {
    peekSec--;
    if (peekSec > 0) {
      statusEl.textContent = `👁️ 偷看時間：${peekSec} 秒`;
      playUrgentTick(false);
    } else {
      clearInterval(peekTimer);
      playFlip();
      unmatched.forEach(c => c.classList.remove("flipped"));
      s2BoardLocked = false;
      btnPeek.disabled = s2PeekLeft <= 0;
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
  // 26~35：動物特寫（10 題・5.0x 微距）
  { category: "動物特寫", file: "斑馬", emoji: "🦓", macro: true, focus: "50% 50%", opts: ["斑馬", "老虎", "條紋貓", "海馬"], ansText: "斑馬", explain: "高對比黑白流線條紋局部特寫，拉遠後即可看見整隻草原斑馬。" },
  { category: "動物特寫", file: "長頸鹿", emoji: "🦒", macro: true, focus: "50% 50%", opts: ["長頸鹿", "花豹", "梅花鹿", "蟒蛇"], ansText: "長頸鹿", explain: "金黃底色搭配棕褐色多邊形網狀斑紋，拉遠後露出修長脖子的長頸鹿。" },
  { category: "動物特寫", file: "老虎", emoji: "🐯", macro: true, focus: "50% 50%", opts: ["老虎", "斑馬", "獅子", "山貓"], ansText: "老虎", explain: "橘黃色毛皮搭配粗黑橫向虎紋，拉遠後即可看見威風的大老虎。" },
  { category: "動物特寫", file: "小豬", emoji: "🐷", macro: true, focus: "50% 50%", opts: ["小豬", "兔子", "水豚", "河馬"], ansText: "小豬", explain: "粉嫩豬鼻子與兩個鼻孔、紅潤臉頰特寫，拉遠後露出圓滾滾的小豬。" },
  { category: "動物特寫", file: "烏龜", emoji: "🐢", macro: true, focus: "50% 50%", opts: ["烏龜", "穿山甲", "犰狳", "鱷魚"], ansText: "烏龜", explain: "深綠與褐色相間的六角形龜甲盾片紋理，拉遠後即可看見整隻小烏龜。" },
  { category: "動物特寫", file: "孔雀", emoji: "🦚", macro: true, focus: "50% 50%", opts: ["孔雀", "翠鳥", "蝴蝶", "金剛鸚鵡"], ansText: "孔雀", explain: "藍綠漸層金屬光澤羽毛與眼狀斑紋特寫，拉遠後露出開屏的美麗孔雀。" },
  { category: "動物特寫", file: "企鵝", emoji: "🐧", macro: true, focus: "50% 50%", opts: ["企鵝", "海豹", "海鷗", "鵜鶘"], ansText: "企鵝", explain: "黑白分明羽衣與頸側金橘色漸層紋理，拉遠後露出搖擺可愛的國王企鵝。" },
  { category: "動物特寫", file: "刺蝟", emoji: "🦔", macro: true, focus: "50% 50%", opts: ["刺蝟", "豪豬", "海膽", "仙人掌"], ansText: "刺蝟", explain: "深棕與米白交錯的尖銳硬刺特寫，拉遠後露出尖鼻頭的小刺蝟。" },
  { category: "動物特寫", file: "變色龍", emoji: "🦎", macro: true, focus: "50% 50%", opts: ["變色龍", "壁虎", "青蛙", "樹懶"], ansText: "變色龍", explain: "螺旋捲曲尾巴與色彩漸層顆粒鱗片特寫，拉遠後即可看見樹枝上的變色龍。" },
  { category: "動物特寫", file: "龍蝦", emoji: "🦞", macro: true, focus: "50% 50%", opts: ["龍蝦", "螃蟹", "章魚", "蝦姑"], ansText: "龍蝦", explain: "鮮豔紅橘色甲殼關節與節肢紋理特寫，拉遠後露出揮舞大螯的紅龍蝦。" },
  // 36~45：食物特寫（10 題・5.0x 微距）
  { category: "食物特寫", file: "披薩", emoji: "🍕", macro: true, focus: "50% 50%", opts: ["披薩", "蛋餅", "千層麵", "烤吐司"], ansText: "披薩", explain: "金黃融化起司與圓形紅臘腸切片特寫，拉遠後露出整片香濃起司披薩。" },
  { category: "食物特寫", file: "甜甜圈", emoji: "🍩", macro: true, focus: "50% 50%", opts: ["甜甜圈", "杯子蛋糕", "馬卡龍", "泡芙"], ansText: "甜甜圈", explain: "粉紅草莓糖霜與七彩糖針特寫，拉遠後露出圓圓的草莓甜甜圈。" },
  { category: "食物特寫", file: "西瓜", emoji: "🍉", macro: true, focus: "50% 50%", opts: ["西瓜", "火龍果", "草莓", "木瓜"], ansText: "西瓜", explain: "鮮紅多汁果肉與水滴狀黑籽特寫，拉遠後露出清涼的切片大西瓜。" },
  { category: "食物特寫", file: "壽司", emoji: "🍣", macro: true, focus: "50% 50%", opts: ["壽司", "御飯糰", "生魚片丼", "手捲"], ansText: "壽司", explain: "橘白油花鮭魚生魚片與粒粒醋飯特寫，拉遠後露出整貫鮭魚握壽司。" },
  { category: "食物特寫", file: "格子鬆餅", emoji: "🧇", macro: true, focus: "50% 50%", opts: ["格子鬆餅", "銅鑼燒", "雞蛋糕", "可麗餅"], ansText: "格子鬆餅", explain: "金黃酥脆方格凹槽烤皮特寫，拉遠後露出淋上蜂蜜與奶油的格子鬆餅。" },
  { category: "食物特寫", file: "可頌麵包", emoji: "🥐", macro: true, focus: "50% 50%", opts: ["可頌麵包", "菠蘿麵包", "吐司", "貝果"], ansText: "可頌麵包", explain: "層層酥脆蜂巢狀氣孔與焦糖色酥皮特寫，拉遠後露出牛角造型的可頌麵包。" },
  { category: "食物特寫", file: "奇異果", emoji: "🥝", macro: true, focus: "50% 50%", opts: ["奇異果", "芭樂", "酪梨", "青蘋果"], ansText: "奇異果", explain: "翠綠果肉、白色果心與放射狀黑籽圈特寫，拉遠後露出對半切開的奇異果。" },
  { category: "食物特寫", file: "提拉米蘇", emoji: "🍰", macro: true, focus: "50% 50%", opts: ["提拉米蘇", "布丁", "起司蛋糕", "奶酪"], ansText: "提拉米蘇", explain: "深棕可可粉灑面與細緻奶霜夾層特寫，拉遠後露出精緻的提拉米蘇蛋糕。" },
  { category: "食物特寫", file: "烤玉米", emoji: "🌽", macro: true, focus: "50% 50%", opts: ["烤玉米", "玉米濃湯", "小米", "地瓜"], ansText: "烤玉米", explain: "飽滿金黃玉米粒排列與焦香烤痕特寫，拉遠後露出整根竹籤烤玉米。" },
  { category: "食物特寫", file: "章魚燒", emoji: "🐙", macro: true, focus: "50% 50%", opts: ["章魚燒", "丸子湯", "煎餃", "炸花枝"], ansText: "章魚燒", explain: "金黃圓潤麵衣、深色醬汁與美乃滋擠花線條特寫，拉遠後露出船形盤章魚燒。" }
];

let s3Index = 0;
let s3Locked = false;

function initStage3() {
  closeAnswerModal();
  s3Index = 0;
  showScreen("screen-stage3");
  renderStage3();
}

function jumpStage3Section(startIdx) {
  clearAllTimers();
  closeAnswerModal();
  s3Index = startIdx;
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

function renderStage3() {
  s3Locked = false;
  updateStage3Tabs();

  const item = pictureQuiz[s3Index];
  const progressEl = document.getElementById("s3-progress");
  progressEl.className = "pill";
  progressEl.textContent = `第 ${s3Index + 1} / ${pictureQuiz.length} 題`;

  document.getElementById("s3-hint").textContent = item.macro
    ? `${item.category} ｜ 🔍 猜猜 5.0x 微距特寫是什麼？`
    : `${item.category} ｜ 💡 看圖猜出對應的詞語！`;
  closeAnswerModal();

  const imgBox = document.getElementById("s3-img-container");
  const macroClass = item.macro ? "macro-zoom" : "";
  const styleAttr = item.macro
    ? `style="display:none; transform-origin: ${item.focus || "50% 50%"};"`
    : `style="display:none;"`;
  const badgeHTML = item.macro ? `<div id="s3-macro-badge" class="macro-badge">🔍 5.0x 微距特寫</div>` : "";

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

  const optContainer = document.getElementById("s3-options");
  optContainer.innerHTML = "";

  shuffledOpts.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.type = "button";
    btn.textContent = `${idx + 1}. ${optText}`;
    btn.onclick = () => checkStage3Answer(idx, btn, item, correctIdx, optContainer);
    optContainer.appendChild(btn);
  });
}

function checkStage3Answer(selectedIdx, btnElement, item, correctIdx, optContainer) {
  if (s3Locked) return;
  s3Locked = true;
  clearFocus(btnElement);
  Array.from(optContainer.children).forEach(b => (b.disabled = true));

  let waitForZoom = false;
  if (item.macro) {
    const imgEl = document.getElementById("s3-main-img");
    const badgeEl = document.getElementById("s3-macro-badge");
    if (imgEl && imgEl.style.display !== "none") {
      waitForZoom = true;
      imgEl.style.transition = "transform 0.85s cubic-bezier(0.22, 1, 0.36, 1)";
      imgEl.classList.remove("macro-zoom");
      if (badgeEl) badgeEl.textContent = "📷 1.0x 完整原圖";
    }
  }

  const isCorrect = selectedIdx === correctIdx;
  if (isCorrect) {
    playCorrect();
    btnElement.classList.add("correct");
  } else {
    playWrong();
    btnElement.classList.add("wrong");
    if (correctIdx >= 0) optContainer.children[correctIdx]?.classList.add("correct");
  }

  const isLast = s3Index >= pictureQuiz.length - 1;
  const showExplain = () => {
    openAnswerModal({
      icon: isCorrect ? "⭕" : "❌",
      title: isCorrect
        ? `完全正確！答案是「${correctIdx + 1}. ${item.ansText}」`
        : `正確答案是「${correctIdx + 1}. ${item.ansText}」`,
      isCorrect,
      explanation: item.explain,
      nextLabel: isLast ? "完成本關 🏆" : "下一題 ➔",
      onNext: () => nextStage3Question()
    });
  };

  if (waitForZoom) {
    const t = setTimeout(showExplain, 950);
    activeTimeouts.push(t);
  } else {
    showExplain();
  }
}

function nextStage3Question() {
  if (!s3Locked) return;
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

// 第四關改為「每張圖片觀察一次，再連續回答該圖片的所有題目」
const observationGroups = [...observationQuiz.reduce((map, item) => {
  if (!map.has(item.file)) map.set(item.file, []);
  map.get(item.file).push(item);
  return map;
}, new Map())].map(([file, questions]) => ({ file, emoji: questions[0].emoji, questions }));

let s4GroupIndex = 0;
let s4QuestionIndex = 0;
let s4Phase = "observe"; // "observe" | "question" | "reveal"
let s4Paused = false;
let s4ObserveRemain = 10;
let s4ObserveTimer = null;
let s4Locked = false;

function initStage4() {
  s4GroupIndex = 0;
  s4QuestionIndex = 0;
  showScreen("screen-stage4");
  startStage4Observation();
}

function updateStage4PauseBtn() {
  const btn = document.getElementById("btn-s4-pause");
  if (!btn) return;
  if (s4Phase !== "observe") {
    btn.style.display = "none";
    return;
  }
  btn.style.display = "inline-block";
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
  if (s4Paused) {
    badge.textContent = `⏸️ 已暫停（剩 ${s4ObserveRemain} 秒）`;
  } else {
    badge.textContent = `👀 觀察倒數：${s4ObserveRemain} 秒`;
  }
}

function updateStage4Progress() {
  const group = observationGroups[s4GroupIndex];
  document.getElementById("s4-progress").textContent =
    `圖片 ${s4GroupIndex + 1} / ${observationGroups.length}｜本圖第 ${s4QuestionIndex + 1} / ${group.questions.length} 題`;
}

function startStage4Observation() {
  clearInterval(s4ObserveTimer);
  s4ObserveTimer = null;
  s4Phase = "observe";
  s4Paused = false;
  s4Locked = false;
  s4QuestionIndex = 0;
  s4ObserveRemain = 10;

  const group = observationGroups[s4GroupIndex];
  updateStage4Progress();
  document.getElementById("s4-instruction").textContent =
    `👀 快記住「${group.file.replace("觀察", "第 ")} 張圖片」中的所有細節！10 秒後布幕就會拉下，接著連續回答本圖 ${group.questions.length} 道問題！`;

  const badge = document.getElementById("s4-phase-badge");
  badge.className = "pill warning";
  badge.textContent = `👀 觀察倒數：${s4ObserveRemain} 秒`;
  updateStage4PauseBtn();

  const imgBox = document.getElementById("s4-img-container");
  imgBox.innerHTML = `
    <span class="img-loading" style="font-size:1.2rem; color:#94a3b8; font-weight:700;">⏳ 圖片載入中...</span>
    <img src="images/${group.file}.jpg" data-step="0" alt="觀察場景"
         style="display:none;"
         onload="handleImgLoad(this)"
         onerror="handleImgError(this, '${group.file}')" />
    <span style="display:none; font-size:4.5rem;">${group.emoji}</span>
  `;
  document.getElementById("s4-curtain").classList.remove("closed");
  document.getElementById("s4-qa-area").classList.add("hidden");
  document.getElementById("s4-feedback").classList.add("hidden");

  badge.textContent = "圖片載入中…";
  waitForImages(imgBox, () => {
    const image = imgBox.querySelector("img");
    if (!image || !image.naturalWidth) {
      badge.textContent = "圖片無法載入";
      document.getElementById("s4-instruction").textContent = "圖片缺失，請返回主選單檢查資源。";
      return;
    }
    badge.textContent = `👀 觀察倒數：${s4ObserveRemain} 秒`;
    s4ObserveTimer = setInterval(() => {
      if (s4Paused) return;
      s4ObserveRemain--;
      if (s4ObserveRemain > 0) {
        badge.textContent = `👀 觀察倒數：${s4ObserveRemain} 秒`;
        if (s4ObserveRemain <= 3) playUrgentTick(s4ObserveRemain === 1);
      } else {
        clearInterval(s4ObserveTimer);
        s4ObserveTimer = null;
        enterStage4QuestionPhase();
      }
    }, 1000);
    activeIntervals.push(s4ObserveTimer);
  });
}

function enterStage4QuestionPhase() {
  s4Phase = "question";
  s4Locked = false;
  updateStage4PauseBtn();
  playFlip();
  document.getElementById("s4-curtain").classList.add("closed");
  const badge = document.getElementById("s4-phase-badge");
  badge.className = "pill danger";
  badge.textContent = "🎭 布幕已拉下（不限時作答）";
  document.getElementById("s4-instruction").textContent =
    "🧠 同一張圖片只觀察一次！請依照剛才的記憶，連續回答這張圖片的問題：";
  renderStage4Question();
}

function renderStage4Question() {
  const group = observationGroups[s4GroupIndex];
  const item = group.questions[s4QuestionIndex];
  updateStage4Progress();
  document.getElementById("s4-question").textContent = item.q;
  const optContainer = document.getElementById("s4-options");
  optContainer.innerHTML = "";
  item.opts.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = `${idx + 1}. ${optText}`;
    btn.onclick = () => checkStage4Answer(idx, btn);
    optContainer.appendChild(btn);
  });
  document.getElementById("s4-qa-area").classList.remove("hidden");
}

function checkStage4Answer(selectedIdx, btnElement) {
  if (s4Locked) return;
  s4Locked = true;
  s4Phase = "reveal";
  clearFocus(btnElement);

  const group = observationGroups[s4GroupIndex];
  const item = group.questions[s4QuestionIndex];
  const allBtns = document.querySelectorAll("#s4-options .option-btn");
  allBtns.forEach(b => (b.disabled = true));

  const fb = document.getElementById("s4-feedback");
  const resLine = document.getElementById("s4-result-line");
  const noteBox = document.getElementById("s4-note-box");
  document.getElementById("s4-curtain").classList.remove("closed");
  const badge = document.getElementById("s4-phase-badge");
  badge.className = "pill highlight";
  badge.textContent = "✨ 布幕拉開核對真相";
  document.getElementById("s4-instruction").textContent = "🔍 布幕拉開囉！快看看剛才答對了沒有：";

  const isCorrect = selectedIdx === item.ans;
  if (isCorrect) {
    playCorrect();
    btnElement.classList.add("correct");
    resLine.textContent = `⭕ 觀察力驚人！正確答案就是「${item.ans + 1}. ${item.opts[item.ans]}」`;
    resLine.style.color = "#4ade80";
  } else {
    playWrong();
    btnElement.classList.add("wrong");
    allBtns[item.ans]?.classList.add("correct");
    resLine.textContent = `❌ 差一點點！正確答案是「${item.ans + 1}. ${item.opts[item.ans]}」`;
    resLine.style.color = "#f87171";
  }

  noteBox.textContent = `💡 細節核對：${item.explain}`;
  fb.classList.add("hidden");
  const isLastQuestionInGroup = s4QuestionIndex === group.questions.length - 1;
  const isLastGroup = s4GroupIndex === observationGroups.length - 1;
  openAnswerModal({
    title: resLine.textContent,
    isCorrect,
    explanation: item.explain,
    nextLabel: isLastQuestionInGroup
      ? (isLastGroup ? "完成本關 🏆" : "下一張圖片 ➔")
      : "下一題 ➔",
    onNext: nextStage4Question
  });
}

function nextStage4Question() {
  if (!s4Locked) return;
  const group = observationGroups[s4GroupIndex];
  if (s4QuestionIndex < group.questions.length - 1) {
    s4QuestionIndex++;
    enterStage4QuestionPhase();
    return;
  }
  if (s4GroupIndex < observationGroups.length - 1) {
    s4GroupIndex++;
    s4QuestionIndex = 0;
    startStage4Observation();
  } else {
    const totalQuestions = observationQuiz.length;
    showResultModal("🎭 觀察記憶王全破關！", `你完成了 ${observationGroups.length} 張圖片、共 ${totalQuestions} 道觀察挑戰，細節記憶力超強！`);
  }
}

// ==========================================
// 惡魔版第一關（成語 Emoji）& 第三關（詞諧音）共用畫面
// ==========================================
const devilIdiomQuiz = [
  { emoji: "👀😲👄😶", ansText: "目瞪口呆", explain: "眼睛睜大（目瞪）＋嘴巴張開呆住（口呆）＝「目瞪口呆」。" },
  { emoji: "🕳️⬇️🐸", ansText: "井底之蛙", explain: "青蛙（蛙）待在深井洞口（井底）往上看一小片天空＝「井底之蛙」。" },
  { emoji: "❌👂👋🔔", ansText: "掩耳盜鈴", explain: "雙手摀住耳朵（掩耳）去偷鈴鐺（盜鈴）還以為沒人聽見＝「掩耳盜鈴」。" },
  { emoji: "🚶‍♂️🐎👀🌸", ansText: "走馬看花", explain: "走過去（走）＋馬（馬）＋眼睛看（看）＋花朵（花）＝「走馬看花」。" },
  { emoji: "1️⃣🪨2️⃣🐦", ansText: "一石二鳥", explain: "數字 1 顆石頭（一石）同時打中 2 隻小鳥（二鳥）＝「一石二鳥」。" },
  { emoji: "🔥⬆️➕🛢️", ansText: "火上加油", explain: "熊熊烈火（火上）再加上一桶油（加油）＝「火上加油」。" },
  { emoji: "❄️🀄️🎁🔥", ansText: "雪中送炭", explain: "下大雪的寒冬裡（雪中）雙手送上溫暖的木炭火（送炭）＝「雪中送炭」。" },
  { emoji: "3️⃣❤️2️⃣💡", ansText: "三心二意", explain: "數字 3 顆愛心（三心）＋數字 2 個念頭點子（二意）＝「三心二意」。" },
  { emoji: "7️⃣⬆️8️⃣⬇️", ansText: "七上八下", explain: "數字 7 往上（七上）＋數字 8 往下（八下），形容心情忐忑不安＝「七上八下」。" },
  { emoji: "👐🦶😱❓", ansText: "手足無措", explain: "雙手（手）與雙腳（足）同時慌張不知該怎麼辦（無措）＝「手足無措」。" },
  { emoji: "💧⬇️🪨🕳️", ansText: "水滴石穿", explain: "水滴（水滴）長期滴落把堅硬石頭滴出洞（石穿）＝「水滴石穿」。" }, 
  { emoji: "🐎🏁🏆🎉", ansText: "馬到成功", explain: "駿馬一抵達（馬到）就立刻贏得勝利獎盃（成功）＝「馬到成功」。" },
  { emoji: "🧑‍🦯✋🐘", ansText: "盲人摸象", explain: "閉眼看不見的人（盲人）伸手摸大象（摸象）＝「盲人摸象」。" },
  { emoji: "✋🆙👑🔮", ansText: "掌上明珠", explain: "是指捧在手心裡的珍貴珍珠，現在多用來比喻「父母極為疼愛的女兒」或「非常珍視的寶貝」。" },
  { emoji: "🌊⬇️🪨📤", ansText: "水落石出", explain: "海水退去下降（水落）後底下的石頭就露出來（石出）＝「水落石出」。" },
  { emoji: "🧍🪵⏳🐇", ansText: "守株待兔", explain: "守在樹樁旁等待（守株），希望兔子再次撞上來（待兔）＝「守株待兔」，比喻不主動努力，只想等待運氣。" },
  { emoji: "🦊🎭🐯👑", ansText: "狐假虎威", explain: "狐狸借用老虎的威風嚇唬其他動物＝「狐假虎威」，比喻倚仗別人的勢力欺負人。" },
  { emoji: "🐮🎹🎵", ansText: "對牛彈琴", explain: "對著牛彈奏樂曲，牛聽不懂音樂＝「對牛彈琴」，比喻對不懂道理的人講道理。" },
  { emoji: "🐑💨🔨🚧", ansText: "亡羊補牢", explain: "羊跑丟了（亡羊）才趕快修補羊圈（補牢）＝「亡羊補牢」，表示出問題後及時補救還不算晚。" },
  { emoji: "🔪🚣⚽️🗡️", ansText: "刻舟求劍", explain: "有人在船上掉了劍，卻只在船邊刻記號，船移動後才下水找劍＝「刻舟求劍」，比喻不懂得隨情況改變方法。" },
  { emoji: "🥛🏹🐍😨", ansText: "杯弓蛇影", explain: "把杯中弓的倒影誤認成蛇，自己嚇自己＝「杯弓蛇影」，形容疑神疑鬼、因錯誤猜想而害怕。" },
  { emoji: "🖌️🐉👁️✨", ansText: "畫龍點睛", explain: "畫好龍後再點上眼睛，整幅畫立刻活靈活現＝「畫龍點睛」，比喻在重要地方加上一筆，讓內容更精彩。" },
  { emoji: "🐔💨🐕🏃", ansText: "雞飛狗跳", explain: "雞飛起來、狗也跳來跳去，場面亂成一團＝「雞飛狗跳」，形容非常混亂。" },
  { emoji: "👄✅❤️❌", ansText: "口是心非", explain: "嘴巴說的（口）和心裡真正想的（心）不一樣＝「口是心非」。" },
  { emoji: "🐺🍖🐯🍗", ansText: "狼吞虎嚥", explain: "像狼和老虎一樣快速、大口吃東西＝「狼吞虎嚥」，形容吃得又急又快。" },
  { emoji: "🌬️🎁☀️🏞️", ansText: "風和日麗", explain: "微風吹拂、陽光明亮，花草也很舒服＝「風和日麗」，形容天氣晴朗溫暖。" },
  { emoji: "🚗💦🐎🐲", ansText: "車水馬龍", explain: "指車子像流水、馬匹像游龍般往來不絕，用來形容繁華熱鬧、人潮與車潮絡繹不絕的景象。" },
  { emoji: "1️⃣🙋2️⃣🎁", ansText: "一舉兩得", explain: "做一件事（舉）同時得到兩個好處（兩得）＝「一舉兩得」。" },
  { emoji: "✋🤐🔒🍾", ansText: "守口如瓶", explain: "把嘴巴像瓶口一樣牢牢封住，不把秘密說出去＝「守口如瓶」，形容保守秘密。" },
  { emoji: "🐔🐕😵‍💫🏠", ansText: "雞犬不寧", explain: "雞和狗都被吵得不得安寧＝「雞犬不寧」，形容受到騷擾，十分不安靜。" }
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
  playFlip();

  const item = getDevilBlankList()[dbIndex];
  const chars = Array.from(item.ansText);
  const slotsEl = document.getElementById("db-slots");
  chars.forEach((ch, i) => {
    if (dbMode === "homophone" || !dbRevealed.has(i)) {
      const slot = slotsEl?.children[i];
      if (slot) {
        slot.textContent = ch;
        slot.classList.remove("revealed-hint");
        slot.classList.add("revealed-answer");
      }
    }
  });

  document.getElementById("db-hint-btn").disabled = true;
  document.getElementById("db-reveal-btn").disabled = true;

  const resLine = document.getElementById("db-result-line");
  resLine.textContent = `✨ 標準答案：${item.ansText}`;
  resLine.style.color = "#4ade80";

  const noteBox = document.getElementById("db-note-box");
  if (dbMode === "idiom") {
    noteBox.innerHTML = item.explain;
  } else {
    const tipHtml = item.tip ? `<div class="teacher-tip">💡 ${item.tip}</div>` : "";
    noteBox.innerHTML = `<strong>${item.breakdown}</strong>：${item.design}${tipHtml}`;
  }

  openAnswerModal({ icon: "😈", title: `標準答案：${item.ansText}`, isCorrect: true,
    explanation: noteBox.textContent,
    nextLabel: dbIndex === getDevilBlankList().length - 1 ? "完成本關 🏆" : "下一題 ➔",
    onNext: nextDevilBlankQuestion });
}

function nextDevilBlankQuestion() {
  if (!dbLocked) return;
  const list = getDevilBlankList();
  dbIndex++;
  if (dbIndex < list.length) {
    renderDevilBlankQuestion();
  } else {
    const title = dbMode === "idiom" ? "🀄 成語大挑戰破關！" : "🎭 詞諧音大挑戰破關！";
    showResultModal(title, `你已完成全部 ${list.length} 題手寫挑戰！`, {
      context: dbMode === "idiom" ? "devil-s1" : "devil-s3",
      showReplay: false,
      showNextRound: false
    });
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

function initDevilStage4() {
  d4Index = 0;
  showScreen("screen-devil-stage4");
  renderDevilStage4Question();
}

function renderDevilStage4Question() {
  d4Locked = false;
  const item = devilTriviaQuiz[d4Index];
  document.getElementById("d4-progress").textContent = `😈 冷知識終極大挑戰・第 ${d4Index + 1} / ${devilTriviaQuiz.length} 題`;
  document.getElementById("d4-question").textContent = item.q;
  document.getElementById("d4-hint1-text").textContent = item.hint1;

  document.getElementById("d4-hint2-box")?.classList.add("hidden");
  document.getElementById("d4-hint2-text").textContent = item.hint2;

  const hint2Btn = document.getElementById("d4-hint2-btn");
  hint2Btn.disabled = false;
  hint2Btn.textContent = "💡 顯示提示 2";

  document.getElementById("d4-reveal-btn").disabled = false;
  document.getElementById("d4-feedback")?.classList.add("hidden");
}

function revealDevilStage4Hint2() {
  if (d4Locked) return;
  playClick();
  document.getElementById("d4-hint2-box")?.classList.remove("hidden");
  const hint2Btn = document.getElementById("d4-hint2-btn");
  hint2Btn.disabled = true;
  hint2Btn.textContent = "✅ 已顯示提示 2";
}

function revealDevilStage4Answer() {
  if (d4Locked) return;
  d4Locked = true;
  playFlip();
  const item = devilTriviaQuiz[d4Index];
  const resLine = document.getElementById("d4-result-line");
  resLine.textContent = `✨ 標準答案：${item.ansText}`;
  resLine.style.color = "#4ade80";

  document.getElementById("d4-principle-text").textContent = item.note;
  document.getElementById("d4-hint2-btn").disabled = true;
  document.getElementById("d4-reveal-btn").disabled = true;
  openAnswerModal({ icon: "😈", title: `標準答案：${item.ansText}`, isCorrect: true,
    explanation: item.note,
    nextLabel: d4Index === devilTriviaQuiz.length - 1 ? "完成本關 🏆" : "下一題 ➔",
    onNext: nextDevilStage4Question });
}

function nextDevilStage4Question() {
  if (!d4Locked) return;
  d4Index++;
  if (d4Index < devilTriviaQuiz.length) {
    renderDevilStage4Question();
  } else {
    showResultModal(
      "⚡ 冷知識終極大挑戰破關！",
      `你已完成全部 ${devilTriviaQuiz.length} 題國小進階版冷知識！`,
      { context: "devil-s4", showReplay: false, showNextRound: false }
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
  } else {
    const nextScores = new Array(selectedCount).fill(0);
    for (let i = 0; i < Math.min(teamScores.length, selectedCount); i++) {
      nextScores[i] = teamScores[i] || 0;
    }
    teamCount = selectedCount;
    teamScores = nextScores;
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
