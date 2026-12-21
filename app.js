(() => {
  const STORAGE_KEYS = {
    tasks: "focus-studio-tasks-v1",
    pomodoros: "focus-studio-pomodoros-v1",
    activeTaskId: "focus-studio-active-task-v1",
    xp: "focus-studio-xp-v1",
    theme: "focus-studio-color-scheme",
  };

  const DEFAULT_XP = 50;

  const RANKS = [
    { minXp: 0, title: "🐢 拖延症患者" },
    { minXp: 100, title: "☕ 咖啡因戰士" },
    { minXp: 250, title: "🧙‍♂️ 熬夜魔術師" },
    { minXp: 450, title: "🏆 期末倖存者" },
  ];

  const DEFAULT_TASKS = [
    { id: "task-1", title: "通識期末專題發表 & Demo", tag: "通識", status: "doing", rewarded: false },
    { id: "task-2", title: "整理期末考重點筆記 (Ch.5 - Ch.9)", tag: "期考", status: "todo", rewarded: false },
    { id: "task-3", title: "修改簡報並匯出 PDF 繳交", tag: "報告", status: "todo", rewarded: false },
    { id: "task-4", title: "確認 GitHub Pages 公開網址可開啟", tag: "部署", status: "done", rewarded: true },
  ];

  // ---------- Safe Storage Helper ----------
  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota / privacy mode failures
    }
  }

  // ---------- Theme Toggle (follows system unless explicitly overridden) ----------
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const darkMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function getRenderedTheme() {
    const content = colorSchemeMeta.content;
    if (content === "light" || content === "dark") return content;
    return darkMediaQuery.matches ? "dark" : "light";
  }

  function applyThemeFromStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      colorSchemeMeta.content = saved ?? "light dark";
    } catch {
      colorSchemeMeta.content = "light dark";
    }
  }

  themeToggleBtn.addEventListener("click", () => {
    const target = getRenderedTheme() === "dark" ? "light" : "dark";
    const systemTheme = darkMediaQuery.matches ? "dark" : "light";
    try {
      if (target === systemTheme) {
        localStorage.removeItem(STORAGE_KEYS.theme);
        colorSchemeMeta.content = "light dark";
      } else {
        localStorage.setItem(STORAGE_KEYS.theme, target);
        colorSchemeMeta.content = target;
      }
    } catch {
      colorSchemeMeta.content = target;
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEYS.theme) {
      applyThemeFromStorage();
    }
  });

  // ---------- Focus XP, Rank Evolution & Confetti Fireworks ----------
  const rankBadgeEl = document.getElementById("rank-badge");
  const rankNextHintEl = document.getElementById("rank-next-hint");
  const xpValueEl = document.getElementById("xp-value");
  const xpNextEl = document.getElementById("xp-next");
  const xpProgressEl = document.getElementById("xp-progress");
  const rankFeedbackEl = document.getElementById("rank-feedback");
  const celebrateTestBtn = document.getElementById("celebrate-test-btn");
  const confettiCanvas = document.getElementById("confetti-canvas");
  const confettiCtx = confettiCanvas.getContext("2d");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let focusXp = readStorage(STORAGE_KEYS.xp, DEFAULT_XP);
  if (typeof focusXp !== "number" || Number.isNaN(focusXp)) {
    focusXp = DEFAULT_XP;
  }

  let confettiParticles = [];
  let confettiRafId = null;

  function getRankInfo(xp) {
    let currentIdx = 0;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) currentIdx = i;
    }
    const current = RANKS[currentIdx];
    const next = RANKS[currentIdx + 1] ?? null;
    return { current, next, currentIdx };
  }

  function renderXpHud(message = null, isLevelUp = false) {
    const { current, next } = getRankInfo(focusXp);
    rankBadgeEl.textContent = current.title;
    xpValueEl.textContent = String(focusXp);

    if (next) {
      const span = next.minXp - current.minXp;
      const gained = focusXp - current.minXp;
      xpNextEl.textContent = String(next.minXp);
      xpProgressEl.max = span;
      xpProgressEl.value = gained;
      rankNextHintEl.textContent = `距離「${next.title}」還差 ${next.minXp - focusXp} XP`;
    } else {
      const maxMin = current.minXp;
      xpNextEl.textContent = String(maxMin);
      xpProgressEl.max = maxMin;
      xpProgressEl.value = maxMin;
      rankNextHintEl.textContent = "已達成最高稱號！期末戰神就是你";
    }

    rankBadgeEl.classList.remove("is-level-up");
    if (isLevelUp) {
      void rankBadgeEl.offsetWidth;
      rankBadgeEl.classList.add("is-level-up");
    }

    if (message) {
      rankFeedbackEl.textContent = message;
      rankFeedbackEl.classList.add("is-celebrating");
    } else {
      rankFeedbackEl.textContent = "完成任務或番茄鐘即可累積能量，解鎖稱號並觸發煙火慶祝！";
      rankFeedbackEl.classList.remove("is-celebrating");
    }
  }

  function resizeConfettiCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = Math.floor(window.innerWidth * dpr);
    confettiCanvas.height = Math.floor(window.innerHeight * dpr);
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function launchConfettiFireworks(boost = false) {
    if (reducedMotionQuery.matches) return;

    resizeConfettiCanvas();
    const colors = ["#d94e34", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#8b5cf6"];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const origins = boost
      ? [
          { x: w * 0.22, y: h * 0.62, count: 48 },
          { x: w * 0.5, y: h * 0.48, count: 72 },
          { x: w * 0.78, y: h * 0.62, count: 48 },
        ]
      : [
          { x: w * 0.3, y: h * 0.58, count: 42 },
          { x: w * 0.7, y: h * 0.58, count: 42 },
        ];

    origins.forEach((origin) => {
      for (let i = 0; i < origin.count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
        const speed = 6 + Math.random() * 10;
        confettiParticles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          size: 5 + Math.random() * 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.28,
          alpha: 1,
          shape: Math.random() > 0.35 ? "rect" : "circle",
        });
      }
    });

    if (!confettiRafId) {
      confettiRafId = requestAnimationFrame(stepConfetti);
    }
  }

  function stepConfetti() {
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    confettiParticles = confettiParticles.filter((p) => {
      p.vy += 0.26;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vr;
      if (p.y > window.innerHeight * 0.78) {
        p.alpha -= 0.03;
      }
      if (p.alpha <= 0 || p.y > window.innerHeight + 30) {
        return false;
      }

      confettiCtx.save();
      confettiCtx.globalAlpha = Math.max(0, p.alpha);
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rotation);
      confettiCtx.fillStyle = p.color;
      if (p.shape === "rect") {
        confettiCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else {
        confettiCtx.beginPath();
        confettiCtx.arc(0, 0, p.size * 0.4, 0, Math.PI * 2);
        confettiCtx.fill();
      }
      confettiCtx.restore();
      return true;
    });

    if (confettiParticles.length > 0) {
      confettiRafId = requestAnimationFrame(stepConfetti);
    } else {
      confettiRafId = null;
      confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  window.addEventListener("resize", () => {
    if (confettiParticles.length > 0) resizeConfettiCanvas();
  });

  function awardFocusXp(amount, reasonText) {
    const beforeRank = getRankInfo(focusXp).currentIdx;
    focusXp += amount;
    writeStorage(STORAGE_KEYS.xp, focusXp);
    const afterInfo = getRankInfo(focusXp);
    const rankedUp = afterInfo.currentIdx > beforeRank;

    const msg = rankedUp
      ? `🎉 稱號進化為「${afterInfo.current.title}」！(${reasonText} +${amount} XP)`
      : `✨ ${reasonText} +${amount} XP！繼續保持節奏！`;

    renderXpHud(msg, rankedUp);
    launchConfettiFireworks(rankedUp);
    return rankedUp;
  }

  renderXpHud();

  // ---------- Pomodoro Timer ----------
  const ringProgress = document.getElementById("ring-progress");
  const ringWrap = document.querySelector(".timer-ring-wrap");
  const timerDisplay = document.getElementById("timer-display");
  const statusBadge = document.getElementById("timer-status-badge");
  const startPauseBtn = document.getElementById("start-pause-btn");
  const resetTimerBtn = document.getElementById("reset-timer-btn");
  const timerToast = document.getElementById("timer-toast");
  const pomodoroCountEl = document.getElementById("pomodoro-count");
  const modeButtons = document.querySelectorAll(".mode-btn");

  const RING_RADIUS = 96;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  ringProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;

  let currentMode = "focus";
  let totalSeconds = 1500;
  let remainingSeconds = 1500;
  let timerInterval = null;
  let completedPomodoros = readStorage(STORAGE_KEYS.pomodoros, 0);
  pomodoroCountEl.textContent = String(completedPomodoros);

  function formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function renderTimer() {
    timerDisplay.textContent = formatTime(remainingSeconds);
    const progressRatio = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
    const offset = RING_CIRCUMFERENCE * (1 - progressRatio);
    ringProgress.style.strokeDashoffset = `${offset}`;
    document.title = timerInterval
      ? `[${formatTime(remainingSeconds)}] 期末救星 Focus Studio`
      : "期末救星 Focus Studio｜大學生專注工作站";
  }

  function stopTimerInterval() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function setStatus(state, text) {
    statusBadge.classList.remove("is-running", "is-done");
    if (state === "running") statusBadge.classList.add("is-running");
    if (state === "done") statusBadge.classList.add("is-done");
    statusBadge.textContent = text;
  }

  function selectMode(btn) {
    stopTimerInterval();
    ringWrap.classList.remove("is-finished");
    timerToast.hidden = true;
    currentMode = btn.dataset.mode;
    totalSeconds = Number(btn.dataset.seconds);
    remainingSeconds = totalSeconds;

    modeButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });

    startPauseBtn.textContent = "▶ 開始專注";
    setStatus("idle", currentMode === "demo" ? "Demo 模式就緒" : "準備就緒");
    renderTimer();
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => selectMode(btn));
  });

  function finishTimer() {
    stopTimerInterval();
    remainingSeconds = 0;
    renderTimer();
    ringWrap.classList.add("is-finished");
    timerToast.hidden = false;
    startPauseBtn.textContent = "▶ 再來一次";
    setStatus("done", "專注完成！");

    let rankedUp = false;
    if (currentMode === "focus" || currentMode === "demo") {
      completedPomodoros += 1;
      pomodoroCountEl.textContent = String(completedPomodoros);
      writeStorage(STORAGE_KEYS.pomodoros, completedPomodoros);
      rankedUp = awardFocusXp(50, "完成專注時段");
    } else {
      launchConfettiFireworks(false);
    }

    playCompletionChime(rankedUp);
  }

  startPauseBtn.addEventListener("click", () => {
    ensureAudioContext();
    if (timerInterval) {
      stopTimerInterval();
      startPauseBtn.textContent = "▶ 繼續專注";
      setStatus("idle", "已暫停");
      renderTimer();
      return;
    }

    if (remainingSeconds <= 0) {
      remainingSeconds = totalSeconds;
      ringWrap.classList.remove("is-finished");
      timerToast.hidden = true;
    }

    startPauseBtn.textContent = "⏸ 暫停";
    setStatus("running", currentMode === "demo" ? "Demo 倒數中" : "專注進行中");
    timerInterval = setInterval(() => {
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        finishTimer();
      } else {
        renderTimer();
      }
    }, 1000);
    renderTimer();
  });

  resetTimerBtn.addEventListener("click", () => {
    stopTimerInterval();
    remainingSeconds = totalSeconds;
    ringWrap.classList.remove("is-finished");
    timerToast.hidden = true;
    startPauseBtn.textContent = "▶ 開始專注";
    setStatus("idle", "已重置");
    renderTimer();
  });

  renderTimer();

  // ---------- Web Audio API Ambient Noise Synthesizer ----------
  let audioCtx = null;
  let masterGain = null;
  let activeSourceNode = null;
  let activeSoundType = null;

  const soundButtons = document.querySelectorAll(".sound-btn");
  const volumeSlider = document.getElementById("volume-slider");
  const volumeValue = document.getElementById("volume-value");
  const soundStopBtn = document.getElementById("sound-stop-btn");
  const testChimeBtn = document.getElementById("test-chime-btn");

  function ensureAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = (Number(volumeSlider.value) / 100) * 0.45;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function buildNoiseBuffer(type) {
    const durationSec = 4;
    const sampleRate = audioCtx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === "rain") {
      // Filtered white noise with subtle droplet bursts
      for (let i = 0; i < length; i++) {
        let sample = (Math.random() * 2 - 1) * 0.45;
        if (Math.random() < 0.0018) {
          sample += (Math.random() * 2 - 1) * 0.8;
        }
        data[i] = sample;
      }
    } else if (type === "cafe") {
      // Pink noise (Paul Kellet's refined method)
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    } else {
      // Warm brown noise for late-night studying
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.6;
      }
    }
    return buffer;
  }

  function stopAmbientSound() {
    if (activeSourceNode) {
      try {
        activeSourceNode.stop();
        activeSourceNode.disconnect();
      } catch {
        // Already stopped
      }
      activeSourceNode = null;
    }
    activeSoundType = null;
    soundButtons.forEach((b) => b.setAttribute("aria-pressed", "false"));
    soundStopBtn.disabled = true;
  }

  function startAmbientSound(type) {
    ensureAudioContext();
    if (activeSoundType === type) {
      stopAmbientSound();
      return;
    }
    stopAmbientSound();

    const source = audioCtx.createBufferSource();
    source.buffer = buildNoiseBuffer(type);
    source.loop = true;

    const filter = audioCtx.createBiquadFilter();
    if (type === "rain") {
      filter.type = "bandpass";
      filter.frequency.value = 1400;
      filter.Q.value = 0.6;
    } else if (type === "cafe") {
      filter.type = "lowpass";
      filter.frequency.value = 1100;
    } else {
      filter.type = "lowpass";
      filter.frequency.value = 420;
    }

    source.connect(filter);
    filter.connect(masterGain);
    source.start();

    activeSourceNode = source;
    activeSoundType = type;
    soundButtons.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.sound === type));
    });
    soundStopBtn.disabled = false;
  }

  function playCompletionChime(isRankUp = false) {
    ensureAudioContext();
    const notes = isRankUp
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98] // Extra triumphant rank-up arpeggio
      : [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    const now = audioCtx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      osc.type = isRankUp && idx >= 4 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);

      noteGain.gain.setValueAtTime(0.001, now + idx * 0.12);
      noteGain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.12 + 0.03);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.55);

      osc.connect(noteGain);
      noteGain.connect(audioCtx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.58);
    });
  }

  celebrateTestBtn.addEventListener("click", () => {
    launchConfettiFireworks(true);
    playCompletionChime(true);
    renderXpHud("🎉 煙火測試啟動！把任務移至「已完成」或完成番茄鐘都會自動慶祝！", true);
  });

  soundButtons.forEach((btn) => {
    btn.addEventListener("click", () => startAmbientSound(btn.dataset.sound));
  });

  volumeSlider.addEventListener("input", () => {
    volumeValue.textContent = `${volumeSlider.value}%`;
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime((Number(volumeSlider.value) / 100) * 0.45, audioCtx.currentTime, 0.04);
    }
  });

  soundStopBtn.addEventListener("click", stopAmbientSound);
  testChimeBtn.addEventListener("click", () => playCompletionChime(false));

  // ---------- Kanban Task Board ----------
  const addTaskForm = document.getElementById("add-task-form");
  const newTaskInput = document.getElementById("new-task-input");
  const newTaskTag = document.getElementById("new-task-tag");
  const resetDemoBtn = document.getElementById("reset-demo-btn");
  const activeTaskLabel = document.getElementById("active-task-label");

  const columns = ["todo", "doing", "done"];
  const listEls = {
    todo: document.getElementById("list-todo"),
    doing: document.getElementById("list-doing"),
    done: document.getElementById("list-done"),
  };
  const countEls = {
    todo: document.getElementById("count-todo"),
    doing: document.getElementById("count-doing"),
    done: document.getElementById("count-done"),
  };

  let tasks = readStorage(STORAGE_KEYS.tasks, null);
  if (!Array.isArray(tasks) || tasks.length === 0) {
    tasks = structuredClone(DEFAULT_TASKS);
    writeStorage(STORAGE_KEYS.tasks, tasks);
  }
  let activeTaskId = readStorage(STORAGE_KEYS.activeTaskId, tasks[0]?.id ?? null);
  let draggedTaskId = null;

  function saveTasks() {
    writeStorage(STORAGE_KEYS.tasks, tasks);
    writeStorage(STORAGE_KEYS.activeTaskId, activeTaskId);
  }

  function updateActiveTaskLabel() {
    const found = tasks.find((t) => t.id === activeTaskId) || tasks.find((t) => t.status === "doing") || tasks[0];
    if (found) {
      activeTaskId = found.id;
      activeTaskLabel.textContent = `目前專注：${found.title}`;
    } else {
      activeTaskLabel.textContent = "目前專注：自由專注時間";
    }
  }

  function moveTask(taskId, targetStatus) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || !columns.includes(targetStatus)) return;
    const previousStatus = task.status;
    task.status = targetStatus;

    if (targetStatus === "done" && previousStatus !== "done" && !task.rewarded) {
      task.rewarded = true;
      const rankedUp = awardFocusXp(50, `完成「${task.title}」`);
      playCompletionChime(rankedUp);
    }

    saveTasks();
    renderBoard();
  }

  function deleteTask(taskId) {
    tasks = tasks.filter((t) => t.id !== taskId);
    if (activeTaskId === taskId) {
      activeTaskId = tasks[0]?.id ?? null;
    }
    saveTasks();
    renderBoard();
  }

  function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = "task-card";
    if (task.id === activeTaskId) li.classList.add("is-focused");
    li.draggable = true;
    li.dataset.id = task.id;

    li.addEventListener("dragstart", (e) => {
      draggedTaskId = task.id;
      li.classList.add("is-dragging");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", task.id);
    });

    li.addEventListener("dragend", () => {
      draggedTaskId = null;
      li.classList.remove("is-dragging");
      document.querySelectorAll(".kanban-col").forEach((col) => col.classList.remove("is-drag-over"));
    });

    const topRow = document.createElement("div");
    topRow.className = "task-top";

    const tagSpan = document.createElement("span");
    tagSpan.className = "task-tag";
    tagSpan.textContent = task.tag;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-btn";
    delBtn.textContent = "✕";
    delBtn.title = "刪除任務";
    delBtn.setAttribute("aria-label", `刪除任務 ${task.title}`);
    delBtn.addEventListener("click", () => deleteTask(task.id));

    topRow.append(tagSpan, delBtn);

    const titleEl = document.createElement("p");
    titleEl.className = "task-title";
    titleEl.textContent = task.title;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const focusBtn = document.createElement("button");
    focusBtn.type = "button";
    focusBtn.className = "icon-btn focus-pick";
    if (task.id === activeTaskId) focusBtn.classList.add("is-picked");
    focusBtn.textContent = task.id === activeTaskId ? "🎯 專注中" : "設為專注";
    focusBtn.addEventListener("click", () => {
      activeTaskId = task.id;
      saveTasks();
      renderBoard();
    });

    const moveGroup = document.createElement("div");
    moveGroup.className = "task-move-group";
    const colIndex = columns.indexOf(task.status);

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "icon-btn";
    prevBtn.textContent = "←";
    prevBtn.title = "移至上一欄";
    prevBtn.disabled = colIndex <= 0;
    prevBtn.addEventListener("click", () => moveTask(task.id, columns[colIndex - 1]));

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "icon-btn";
    nextBtn.textContent = "→";
    nextBtn.title = "移至下一欄";
    nextBtn.disabled = colIndex >= columns.length - 1;
    nextBtn.addEventListener("click", () => moveTask(task.id, columns[colIndex + 1]));

    moveGroup.append(prevBtn, nextBtn);
    actions.append(focusBtn, moveGroup);
    li.append(topRow, titleEl, actions);

    return li;
  }

  function renderBoard() {
    updateActiveTaskLabel();
    columns.forEach((status) => {
      const list = listEls[status];
      list.innerHTML = "";
      const items = tasks.filter((t) => t.status === status);
      countEls[status].textContent = String(items.length);

      if (items.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-hint";
        empty.textContent = "拖曳任務卡片到這裡";
        list.appendChild(empty);
      } else {
        items.forEach((task) => list.appendChild(createTaskElement(task)));
      }
    });
  }

  document.querySelectorAll(".kanban-col").forEach((colEl) => {
    const targetStatus = colEl.dataset.status;

    colEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      colEl.classList.add("is-drag-over");
    });

    colEl.addEventListener("dragleave", (e) => {
      if (!colEl.contains(e.relatedTarget)) {
        colEl.classList.remove("is-drag-over");
      }
    });

    colEl.addEventListener("drop", (e) => {
      e.preventDefault();
      colEl.classList.remove("is-drag-over");
      const taskId = draggedTaskId || e.dataTransfer.getData("text/plain");
      if (taskId) {
        moveTask(taskId, targetStatus);
      }
    });
  });

  addTaskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = newTaskInput.value.trim();
    if (!title) return;
    const newTask = {
      id: `task-${Date.now()}`,
      title,
      tag: newTaskTag.value,
      status: "todo",
      rewarded: false,
    };
    tasks.unshift(newTask);
    newTaskInput.value = "";
    saveTasks();
    renderBoard();
  });

  resetDemoBtn.addEventListener("click", () => {
    tasks = structuredClone(DEFAULT_TASKS);
    activeTaskId = tasks[0].id;
    completedPomodoros = 0;
    focusXp = DEFAULT_XP;
    pomodoroCountEl.textContent = "0";
    writeStorage(STORAGE_KEYS.pomodoros, 0);
    writeStorage(STORAGE_KEYS.xp, DEFAULT_XP);
    renderXpHud();
    saveTasks();
    renderBoard();
  });

  renderBoard();
})();
