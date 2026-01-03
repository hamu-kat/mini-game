// /minesweeper/minesweeper.js
(() => {
    const gridEl = document.getElementById("msGrid");
    const minesLeftEl = document.getElementById("msMinesLeft");
    const timeEl = document.getElementById("msTime");
    const statusEl = document.getElementById("msStatus");
    const toastEl = document.getElementById("msToast");
  
    const wEl = document.getElementById("msW");
    const hEl = document.getElementById("msH");
  
    const presetEl = document.getElementById("msPreset");
    const presetHintEl = document.getElementById("msPresetHint");
  
    const widthRange = document.getElementById("msWidth");
    const heightRange = document.getElementById("msHeight");
    const widthVal = document.getElementById("msWidthVal");
    const heightVal = document.getElementById("msHeightVal");
  
    const minesInput = document.getElementById("msMines");
    const minesMaxEl = document.getElementById("msMinesMax");
  
    const btnNew = document.getElementById("msNew");
    const btnRestart = document.getElementById("msRestart");
    const btnHint = document.getElementById("msHint");
    const hintBox = document.getElementById("msHintBox");
  
    const MAX = 18;
  
    const PRESETS = {
      beginner: { w: 9,  h: 9,  m: 10, label: "初級" },
      intermediate: { w: 16, h: 16, m: 40, label: "中級" },
      expert: { w: 18, h: 18, m: 75, label: "上級" },
    };
  
    let W = 16, H = 16, M = 40;
  
    let mines = [];
    let adj = [];
    let revealed = [];
    let flagged = [];
  
    let started = false;
    let ended = false;
    let startTime = 0;
    let timerId = null;
  
    function setToast(msg, kind = "") {
      if (!toastEl) return;
      toastEl.textContent = msg || "";
      toastEl.className = "toast" + (kind ? " " + kind : "");
    }
  
    function setStatus(msg) {
      if (statusEl) statusEl.textContent = msg;
    }
  
    function idx(r, c) { return r * W + c; }
    function rc(i) { return [Math.floor(i / W), i % W]; }
    function inb(r, c) { return r >= 0 && r < H && c >= 0 && c < W; }
  
    const DIR8 = [
      [-1,0],[1,0],[0,-1],[0,1],
      [-1,-1],[-1,1],[1,-1],[1,1],
    ];
  
    function shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
  
    function maxMines() {
      return Math.max(1, W * H - 1);
    }
  
    function syncUI() {
      if (widthVal) widthVal.textContent = String(W);
      if (heightVal) heightVal.textContent = String(H);
      if (wEl) wEl.textContent = String(W);
      if (hEl) hEl.textContent = String(H);
  
      const mm = maxMines();
      if (minesMaxEl) minesMaxEl.textContent = String(mm);
      minesInput.max = String(mm);
      minesInput.value = String(M);
  
      updateMinesLeft();
    }
  
    function stopTimer() {
      if (timerId) clearInterval(timerId);
      timerId = null;
    }
  
    function startTimer() {
      stopTimer();
      startTime = Date.now();
      timerId = setInterval(() => {
        const t = Math.floor((Date.now() - startTime) / 1000);
        if (timeEl) timeEl.textContent = String(t);
      }, 250);
    }
  
    function resetState() {
      mines = Array(W * H).fill(false);
      adj = Array(W * H).fill(0);
      revealed = Array(W * H).fill(false);
      flagged = Array(W * H).fill(false);
  
      started = false;
      ended = false;
      stopTimer();
      if (timeEl) timeEl.textContent = "0";
      setStatus("準備");
      setToast("", "");
    }
  
    function neighborsOf(i) {
      const [r, c] = rc(i);
      const out = [];
      for (const [dr, dc] of DIR8) {
        const nr = r + dr, nc = c + dc;
        if (!inb(nr, nc)) continue;
        out.push(idx(nr, nc));
      }
      return out;
    }
  
    function placeMines(firstIdx) {
      const forbidden = new Set();
      forbidden.add(firstIdx);
  
      // 最初のクリック周辺(3×3)もなるべく安全に
      for (const n of neighborsOf(firstIdx)) forbidden.add(n);
  
      const candidates = [];
      for (let i = 0; i < W * H; i++) {
        if (!forbidden.has(i)) candidates.push(i);
      }
  
      // 盤面が小さすぎる時は「最初だけ」安全にする
      if (candidates.length < M) {
        forbidden.clear();
        forbidden.add(firstIdx);
        candidates.length = 0;
        for (let i = 0; i < W * H; i++) {
          if (!forbidden.has(i)) candidates.push(i);
        }
      }
  
      shuffle(candidates);
      for (let k = 0; k < M; k++) mines[candidates[k]] = true;
  
      for (let i = 0; i < W * H; i++) {
        if (mines[i]) { adj[i] = -1; continue; }
        let count = 0;
        for (const n of neighborsOf(i)) if (mines[n]) count++;
        adj[i] = count;
      }
    }
  
    function buildGrid() {
      if (!gridEl) return;
      gridEl.innerHTML = "";
      gridEl.style.gridTemplateColumns = `repeat(${W}, var(--msCell, 28px))`;
  
      for (let i = 0; i < W * H; i++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "msCell";
        b.dataset.i = String(i);
        b.setAttribute("aria-label", "cell");
        b.addEventListener("click", (e) => {
          e.preventDefault();
          onOpen(i);
        });
        b.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          onFlag(i);
        });
        b.addEventListener("dblclick", (e) => {
          e.preventDefault();
          onChord(i);
        });
        gridEl.appendChild(b);
      }
  
      paintAll();
    }
  
    function cellEl(i) {
      return gridEl.children[i];
    }
  
    function updateMinesLeft() {
      const flags = flagged.reduce((a, v) => a + (v ? 1 : 0), 0);
      const left = Math.max(0, M - flags);
      if (minesLeftEl) minesLeftEl.textContent = String(left);
    }
  
    function paintCell(i) {
      const el = cellEl(i);
      if (!el) return;
  
      el.classList.remove("revealed", "flagged", "mine", "boom", "num");
      el.textContent = "";
      el.removeAttribute("data-num");
  
      if (revealed[i]) {
        el.classList.add("revealed");
        if (mines[i]) {
          el.classList.add("mine");
          el.textContent = "✹";
        } else {
          const n = adj[i];
          if (n > 0) {
            el.classList.add("num");
            el.setAttribute("data-num", String(n));
            el.textContent = String(n);
          } else {
            el.textContent = "";
          }
        }
        return;
      }
  
      if (flagged[i]) {
        el.classList.add("flagged");
        el.textContent = "⚑";
      }
    }
  
    function paintAll() {
      for (let i = 0; i < W * H; i++) paintCell(i);
      updateMinesLeft();
    }
  
    function endGame(win) {
      ended = true;
      stopTimer();
      setStatus(win ? "クリア" : "爆発");
      setToast(win ? "全部見つけた" : "地雷だった", win ? "good" : "bad");
  
      // 全公開
      for (let i = 0; i < W * H; i++) {
        if (mines[i]) revealed[i] = true;
      }
      paintAll();
    }
  
    function countRevealedSafe() {
      let n = 0;
      for (let i = 0; i < W * H; i++) {
        if (!mines[i] && revealed[i]) n++;
      }
      return n;
    }
  
    function checkWin() {
      const safeTotal = W * H - M;
      return countRevealedSafe() >= safeTotal;
    }
  
    function floodOpen(startIdx) {
      const q = [startIdx];
      const seen = new Set([startIdx]);
  
      while (q.length) {
        const cur = q.shift();
        if (revealed[cur]) continue;
        revealed[cur] = true;
  
        if (adj[cur] !== 0) continue;
  
        for (const n of neighborsOf(cur)) {
          if (seen.has(n)) continue;
          if (flagged[n]) continue;
          if (revealed[n]) continue;
          if (mines[n]) continue;
          seen.add(n);
          q.push(n);
        }
      }
    }
  
    function onOpen(i) {
      if (ended) return;
      if (flagged[i]) return;
  
      if (!started) {
        started = true;
        placeMines(i);
        startTimer();
        setStatus("進行中");
        setToast("", "");
      }
  
      if (revealed[i]) return;
  
      if (mines[i]) {
        revealed[i] = true;
        const el = cellEl(i);
        if (el) el.classList.add("boom");
        endGame(false);
        return;
      }
  
      floodOpen(i);
      paintAll();
  
      if (checkWin()) endGame(true);
    }
  
    function onFlag(i) {
      if (ended) return;
      if (revealed[i]) return;
  
      flagged[i] = !flagged[i];
      paintCell(i);
      updateMinesLeft();
    }
  
    function onChord(i) {
      if (ended) return;
      if (!revealed[i]) return;
      if (adj[i] <= 0) return;
  
      const ns = neighborsOf(i);
      let flags = 0;
      for (const n of ns) if (flagged[n]) flags++;
  
      if (flags !== adj[i]) return;
  
      // 旗が一致したら周囲を開く
      for (const n of ns) {
        if (flagged[n]) continue;
        if (revealed[n]) continue;
        onOpen(n);
        if (ended) return;
      }
    }
  
    function applyPreset(key) {
      const p = PRESETS[key];
      if (!p) return;
  
      W = Math.min(MAX, p.w);
      H = Math.min(MAX, p.h);
      M = Math.min(maxMines(), p.m);
  
      widthRange.value = String(W);
      heightRange.value = String(H);
      minesInput.value = String(M);
  
      presetHintEl.textContent = p.label;
    }
  
    function applyCustomFromInputs() {
      W = Math.min(MAX, Number(widthRange.value));
      H = Math.min(MAX, Number(heightRange.value));
      M = clampInt(Number(minesInput.value), 1, maxMines());
      minesInput.value = String(M);
      presetHintEl.textContent = "カスタム";
    }
  
    function clampInt(n, a, b) {
      n = Math.floor(Number.isFinite(n) ? n : a);
      return Math.max(a, Math.min(b, n));
    }
  
    function newGame(fromPreset = true) {
      if (fromPreset && presetEl.value !== "custom") {
        applyPreset(presetEl.value);
      } else {
        applyCustomFromInputs();
      }
  
      syncUI();
      resetState();
      buildGrid();
    }
  
    presetEl.addEventListener("change", () => {
      if (presetEl.value === "custom") {
        presetHintEl.textContent = "カスタム";
        return;
      }
      newGame(true);
    });
  
    widthRange.addEventListener("input", () => {
      if (presetEl.value !== "custom") presetEl.value = "custom";
      applyCustomFromInputs();
      syncUI();
    });
  
    heightRange.addEventListener("input", () => {
      if (presetEl.value !== "custom") presetEl.value = "custom";
      applyCustomFromInputs();
      syncUI();
    });
  
    minesInput.addEventListener("change", () => {
      if (presetEl.value !== "custom") presetEl.value = "custom";
      applyCustomFromInputs();
      syncUI();
    });
  
    btnNew.addEventListener("click", () => newGame(presetEl.value !== "custom"));
    btnRestart.addEventListener("click", () => newGame(false));
  
    btnHint.addEventListener("click", () => {
      const on = hintBox.style.display !== "none";
      hintBox.style.display = on ? "none" : "block";
    });
  
    // 初期化
    applyPreset("intermediate");
    syncUI();
    resetState();
    buildGrid();
  })();