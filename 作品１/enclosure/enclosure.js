(() => {
  const gridEl = document.getElementById("enGrid");

  const scoreEl = document.getElementById("enScore");
  const bestEl = document.getElementById("enBest");
  const remainEl = document.getElementById("enRemain");
  const wEl = document.getElementById("enW");
  const hEl = document.getElementById("enH");
  const toastEl = document.getElementById("enToast");

  const widthRange = document.getElementById("enWidth");
  const heightRange = document.getElementById("enHeight");
  const densityRange = document.getElementById("enDensity");
  const stockRange = document.getElementById("enStock");

  const widthVal = document.getElementById("enWidthVal");
  const heightVal = document.getElementById("enHeightVal");
  const densityVal = document.getElementById("enDensityVal");
  const stockVal = document.getElementById("enStockVal");

  const btnNew = document.getElementById("enNew");
  const btnReset = document.getElementById("enReset");
  const btnClear = document.getElementById("enClear");
  const btnUndo = document.getElementById("enUndo");
  const btnHint = document.getElementById("enHint");
  const hintBox = document.getElementById("enHintBox");

  const CELL_EMPTY = 0;
  const CELL_BASE  = 1;
  const CELL_PLAYER= 2;

  const MAX_SIZE = 18;

  let W = 16;
  let H = 16;
  let density = 0.25;
  let stockMax = 10;

  let board = [];
  let baseSnapshot = [];
  let remaining = 10;

  // 1手 = { r, c, beforeCell, afterCell, beforeRemain, afterRemain }
  let history = [];

  function setToast(msg, kind=""){
    if (!toastEl) return;
    toastEl.textContent = msg || "";
    toastEl.className = "toast" + (kind ? " " + kind : "");
  }

  function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }

  function syncUI(){
    if (widthVal) widthVal.textContent = String(W);
    if (heightVal) heightVal.textContent = String(H);
    if (densityVal) densityVal.textContent = String(Math.round(density * 100));
    if (stockVal) stockVal.textContent = String(stockMax);

    if (wEl) wEl.textContent = String(W);
    if (hEl) hEl.textContent = String(H);
    if (remainEl) remainEl.textContent = String(remaining);

    if (btnUndo) btnUndo.disabled = history.length === 0;
  }

  function make2D(h, w, fill=0){
    return Array.from({length:h}, () => Array.from({length:w}, () => fill));
  }

  function clone2D(a){
    return a.map(row => row.slice());
  }

  function inb(r,c){
    return r >= 0 && r < H && c >= 0 && c < W;
  }

  function isObs(r,c){
    const v = board[r][c];
    return v === CELL_BASE || v === CELL_PLAYER;
  }

  function isEmpty(r,c){
    return board[r][c] === CELL_EMPTY;
  }

  function randInt(n){ return Math.floor(Math.random() * n); }

  function clearHistory(){
    history = [];
  }

  function pushHistory(move){
    history.push(move);
    if (history.length > 5000) history.shift();
  }

  function generate(){
    // ランダム障害物は 縦N×横Y×0.25 個（小数点以下切り上げ）
    const want = Math.ceil(W * H * 0.25);
    const total = W * H;

    // 「塊」制限: ランダム生成の障害物が、全体の1/3以上の巨大な塊にならないようにする
    // 塊 = 上下左右で連結している障害物(CELL_BASE)の連結成分
    const CLUMP_LIMIT = Math.max(2, Math.ceil(want / 3));
    const ORTHO_DIRS = [
      [-1,0],[1,0],[0,-1],[0,1],
    ];

    function obstacleComponentSize(sr, sc){
      const q = [[sr, sc]];
      const seen = new Set();
      seen.add(sr * W + sc);
      let count = 0;

      while (q.length){
        const [r, c] = q.shift();
        count++;
        for (const [dr, dc] of ORTHO_DIRS){
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= H || nc < 0 || nc >= W) continue;
          if (board[nr][nc] !== CELL_BASE) continue;
          const key = nr * W + nc;
          if (seen.has(key)) continue;
          seen.add(key);
          q.push([nr, nc]);
        }
      }

      return count;
    }

    function maxObstacleClumpSize(){
      const used = make2D(H, W, false);
      let best = 0;

      for (let r = 0; r < H; r++){
        for (let c = 0; c < W; c++){
          if (board[r][c] !== CELL_BASE) continue;
          if (used[r][c]) continue;

          const q = [[r,c]];
          used[r][c] = true;
          let cnt = 0;

          while (q.length){
            const [rr, cc] = q.shift();
            cnt++;
            for (const [dr, dc] of ORTHO_DIRS){
              const nr = rr + dr;
              const nc = cc + dc;
              if (nr < 0 || nr >= H || nc < 0 || nc >= W) continue;
              if (used[nr][nc]) continue;
              if (board[nr][nc] !== CELL_BASE) continue;
              used[nr][nc] = true;
              q.push([nr,nc]);
            }
          }

          if (cnt > best) best = cnt;
          if (best >= CLUMP_LIMIT) return best;
        }
      }

      return best;
    }

    // クラスタリング用の定数
    const CLUSTER_BIAS = 0.72;
    const NEIGHBOR_DIRS = [
      [-1,0],[1,0],[0,-1],[0,1],
      [-1,-1],[-1,1],[1,-1],[1,1],
    ];

    const PATTERN_BIAS = 0.38;
    const PATTERN_STEP = 2;

    function neighborEmpties(placedCells){
      const set = new Set();
      for (const [r,c] of placedCells){
        for (const [dr,dc] of NEIGHBOR_DIRS){
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= H || nc < 0 || nc >= W) continue;
          if (board[nr][nc] !== CELL_EMPTY) continue;
          set.add(nr * W + nc);
        }
      }
      const arr = [];
      for (const key of set){
        const r = Math.floor(key / W);
        const c = key % W;
        arr.push([r,c]);
      }
      return arr;
    }

    function patternEmpties(placedCells){
      const set = new Set();
      for (const [r,c] of placedCells){
        const cand = [
          [r - PATTERN_STEP, c],
          [r + PATTERN_STEP, c],
          [r, c - PATTERN_STEP],
          [r, c + PATTERN_STEP],
        ];
        for (const [nr,nc] of cand){
          if (nr < 0 || nr >= H || nc < 0 || nc >= W) continue;
          if (board[nr][nc] !== CELL_EMPTY) continue;
          if (((nr + nc) & 1) === 1) continue;
          set.add(nr * W + nc);
        }
      }
      const arr = [];
      for (const key of set){
        const r = Math.floor(key / W);
        const c = key % W;
        arr.push([r,c]);
      }
      return arr;
    }

    const MAX_RETRY = 30;
    let finalWarning = false;

    for (let attempt = 0; attempt < MAX_RETRY; attempt++){
      board = make2D(H, W, CELL_EMPTY);
      const placedCells = [];

      let placed = 0;
      let tries = 0;

      while (placed < want && tries < total * 18){
        tries++;
        let r, c;

        if (placed === 0){
          r = randInt(H);
          c = randInt(W);
        } else {
          const useCluster = Math.random() < CLUSTER_BIAS;
          let pick = null;

          if (useCluster){
            const usePattern = Math.random() < PATTERN_BIAS;
            const cand = usePattern ? patternEmpties(placedCells) : neighborEmpties(placedCells);
            if (cand.length) pick = cand[randInt(cand.length)];
          }

          if (!pick){
            r = randInt(H);
            c = randInt(W);
          } else {
            [r, c] = pick;
          }
        }

        if (board[r][c] !== CELL_EMPTY) continue;

        board[r][c] = CELL_BASE;
        const clumpSize = obstacleComponentSize(r, c);
        if (clumpSize >= CLUMP_LIMIT){
          board[r][c] = CELL_EMPTY;
          continue;
        }

        placedCells.push([r,c]);
        placed++;
      }


      // ランダム障害物(CELL_BASE)だけでできた「囲い」(外周から到達できない空白)は
      // 空白ではなく障害物として埋める
      const reachable = floodFromBoundary();
      for (let r = 0; r < H; r++){
        for (let c = 0; c < W; c++){
          if (board[r][c] === CELL_EMPTY && !reachable[r][c]){
            board[r][c] = CELL_BASE;
          }
        }
      }

      const maxClump = maxObstacleClumpSize();
      if (maxClump < CLUMP_LIMIT){
        finalWarning = false;
        break;
      }

      finalWarning = true;
    }

    baseSnapshot = clone2D(board);
    remaining = stockMax;
    clearHistory();

    buildDOM();
    recomputeScore();
    syncUI();
    setToast(finalWarning ? "塊制限が厳しくて妥協したかも" : "", "");
  }

  function resetToSnapshot(){
    board = clone2D(baseSnapshot);
    remaining = stockMax;
    clearHistory();

    buildDOM();
    recomputeScore();
    syncUI();
    setToast("配置を戻した", "");
  }

  function clearAll(){
    board = make2D(H, W, CELL_EMPTY);
    baseSnapshot = clone2D(board);
    remaining = stockMax;
    clearHistory();

    buildDOM();
    recomputeScore();
    syncUI();
    setToast("全部片付けた", "");
  }

  function buildDOM(){
    if (!gridEl) return;
    gridEl.innerHTML = "";
    gridEl.style.gridTemplateColumns = `repeat(${W}, 24px)`;

    for (let r = 0; r < H; r++){
      for (let c = 0; c < W; c++){
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);

        cell.addEventListener("click", (e) => {
          const rr = Number(cell.dataset.r);
          const cc = Number(cell.dataset.c);
          if (e.shiftKey) tryPickup(rr, cc);
          else tryPlace(rr, cc);
        });

        cell.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          const rr = Number(cell.dataset.r);
          const cc = Number(cell.dataset.c);
          tryPickup(rr, cc);
        });

        cell.addEventListener("dblclick", (e) => {
          e.preventDefault();
          const rr = Number(cell.dataset.r);
          const cc = Number(cell.dataset.c);
          // ダブルクリックは「自分が置いた障害物」だけ消す（空マス等では何もしない）
          if (board[rr][cc] === CELL_PLAYER) tryPickup(rr, cc);
        });

        gridEl.appendChild(cell);
      }
    }

    paint();
  }

  function paint(scoredMask=null){
    if (!gridEl) return;
    const nodes = gridEl.children;
    let i = 0;
    for (let r = 0; r < H; r++){
      for (let c = 0; c < W; c++){
        const el = nodes[i++];
        if (!el) continue;
        el.classList.remove("baseObs","playerObs","scored");

        const v = board[r][c];
        if (v === CELL_BASE) el.classList.add("baseObs");
        if (v === CELL_PLAYER) el.classList.add("playerObs");
        if (scoredMask && scoredMask[r][c]) el.classList.add("scored");
      }
    }
  }

  function applyMove(r, c, toCell, toRemain, record=true){
    const beforeCell = board[r][c];
    const beforeRemain = remaining;

    board[r][c] = toCell;
    remaining = toRemain;

    if (record){
      pushHistory({
        r, c,
        beforeCell, afterCell: toCell,
        beforeRemain, afterRemain: toRemain
      });
    }

    syncUI();
    recomputeScore();
  }

  function tryPlace(r,c){
    if (!inb(r,c)) return;
    if (!isEmpty(r,c)) { setToast("そこは空いてない", "bad"); return; }
    if (remaining <= 0) { setToast("持ち障害物がない", "bad"); return; }

    applyMove(r, c, CELL_PLAYER, remaining - 1, true);
    setToast("", "");
  }

  function tryPickup(r,c){
    if (!inb(r,c)) return;
    if (board[r][c] !== CELL_PLAYER) { setToast("回収できるのは自分のだけ", "bad"); return; }

    applyMove(r, c, CELL_EMPTY, clamp(remaining + 1, 0, stockMax), true);
    setToast("", "");
  }

  function undo(){
    if (history.length === 0){
      setToast("取り消せる手がない", "bad");
      syncUI();
      return;
    }
    const m = history.pop();
    board[m.r][m.c] = m.beforeCell;
    remaining = m.beforeRemain;

    syncUI();
    recomputeScore();
    setToast("1手戻した", "");
  }

  function canDiagMove(r, c, nr, nc){
    const dr = nr - r;
    const dc = nc - c;
    if (Math.abs(dr) !== 1 || Math.abs(dc) !== 1) return true;

    const aR = r + dr;
    const aC = c;
    const bR = r;
    const bC = c + dc;

    if (!inb(aR, aC) || !inb(bR, bC)) return true;
    if (isObs(aR, aC) && isObs(bR, bC)) return false;
    return true;
  }

  function floodFromBoundary(){
    const vis = make2D(H, W, false);
    const q = [];

    function push(r,c){
      vis[r][c] = true;
      q.push([r,c]);
    }

    for (let c = 0; c < W; c++){
      if (isEmpty(0, c) && !vis[0][c]) push(0, c);
      if (isEmpty(H-1, c) && !vis[H-1][c]) push(H-1, c);
    }
    for (let r = 0; r < H; r++){
      if (isEmpty(r, 0) && !vis[r][0]) push(r, 0);
      if (isEmpty(r, W-1) && !vis[r][W-1]) push(r, W-1);
    }

    const dirs = [
      [-1,0],[1,0],[0,-1],[0,1],
      [-1,-1],[-1,1],[1,-1],[1,1],
    ];

    while (q.length){
      const [r,c] = q.shift();
      for (const [dr,dc] of dirs){
        const nr = r + dr;
        const nc = c + dc;
        if (!inb(nr,nc)) continue;
        if (vis[nr][nc]) continue;
        if (!isEmpty(nr,nc)) continue;
        if (!canDiagMove(r,c,nr,nc)) continue;
        push(nr,nc);
      }
    }

    return vis;
  }

  function componentSize(startR, startC, inMask, used){
    const q = [[startR, startC]];
    used[startR][startC] = true;
    let count = 0;

    const dirs = [
      [-1,0],[1,0],[0,-1],[0,1],
      [-1,-1],[-1,1],[1,-1],[1,1],
    ];

    while (q.length){
      const [r,c] = q.shift();
      count++;

      for (const [dr,dc] of dirs){
        const nr = r + dr;
        const nc = c + dc;
        if (!inb(nr,nc)) continue;
        if (used[nr][nc]) continue;
        if (!inMask[nr][nc]) continue;
        if (!canDiagMove(r,c,nr,nc)) continue;
        used[nr][nc] = true;
        q.push([nr,nc]);
      }
    }
    return count;
  }

  function recomputeScore(){
    const reachable = floodFromBoundary();
    const scoredMask = make2D(H, W, false);

    let score = 0;
    for (let r = 0; r < H; r++){
      for (let c = 0; c < W; c++){
        if (isEmpty(r,c) && !reachable[r][c]){
          scoredMask[r][c] = true;
          score++;
        }
      }
    }

    let best = 0;
    const used = make2D(H, W, false);
    for (let r = 0; r < H; r++){
      for (let c = 0; c < W; c++){
        if (scoredMask[r][c] && !used[r][c]){
          const sz = componentSize(r, c, scoredMask, used);
          if (sz > best) best = sz;
        }
      }
    }

    if (scoreEl) scoreEl.textContent = String(score);
    if (bestEl) bestEl.textContent = String(best);
    paint(scoredMask);
  }

  function bindRanges(){
    if (widthRange){
      widthRange.addEventListener("input", () => {
        W = Math.min(MAX_SIZE, Number(widthRange.value));
        syncUI();
      });
    }
    if (heightRange){
      heightRange.addEventListener("input", () => {
        H = Math.min(MAX_SIZE, Number(heightRange.value));
        syncUI();
      });
    }
    if (densityRange){
      densityRange.addEventListener("input", () => {
        density = Number(densityRange.value) / 100;
        syncUI();
      });
    }
    if (stockRange){
      stockRange.addEventListener("input", () => {
        stockMax = Number(stockRange.value);
        remaining = clamp(remaining, 0, stockMax);
        syncUI();
      });
    }
  }

  if (btnNew){
    btnNew.addEventListener("click", () => {
      if (widthRange) W = Math.min(MAX_SIZE, Number(widthRange.value));
      if (heightRange) H = Math.min(MAX_SIZE, Number(heightRange.value));
      if (densityRange) density = Number(densityRange.value) / 100;
      if (stockRange) stockMax = Number(stockRange.value);
      remaining = stockMax;
      syncUI();
      generate();
    });
  }

  if (btnUndo) btnUndo.addEventListener("click", undo);
  if (btnReset) btnReset.addEventListener("click", resetToSnapshot);
  if (btnClear) btnClear.addEventListener("click", clearAll);

  if (btnHint && hintBox){
    btnHint.addEventListener("click", () => {
      const on = hintBox.style.display !== "none";
      hintBox.style.display = on ? "none" : "block";
    });
  }

  window.addEventListener("keydown", (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod) return;
    if (e.shiftKey) return;
    if (e.key === "z" || e.key === "Z"){
      e.preventDefault();
      undo();
    }
  }, { capture: true });

  bindRanges();
  syncUI();
  generate();
})();