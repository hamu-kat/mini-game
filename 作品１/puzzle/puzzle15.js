// puzzle15.js
(() => {
    const N = 4;
    const SIZE = N * N;
  
    const boardEl = document.getElementById("board");
    const movesEl = document.getElementById("moves");
    const timeEl  = document.getElementById("time");
    const toastEl = document.getElementById("toast");
  
    const btnNew = document.getElementById("newGame");
    const btnReset = document.getElementById("reset");
    const btnPeek = document.getElementById("solvePeek");
    const btnSoft = document.getElementById("shuffleSoft");
    const numSwitch = document.getElementById("numSwitch");
  
    const modal = document.getElementById("modal");
    const winText = document.getElementById("winText");
    const closeModal = document.getElementById("closeModal");
    const playAgain = document.getElementById("playAgain");
  
    const solved = Array.from({length: SIZE}, (_, i) => (i === SIZE - 1 ? 0 : i + 1));
  
    let state = solved.slice();
    let startState = solved.slice();
    let blankIndex = SIZE - 1;
  
    let tiles = new Map();
    let tileSide = 0;
    let gap = 0;
  
    let moves = 0;
    let running = false;
    let startTs = 0;
    let raf = 0;
  
    let showNumbers = true;
  
    function setToast(msg, kind = "") {
      toastEl.textContent = msg || "";
      toastEl.className = "toast" + (kind ? " " + kind : "");
    }
  
    function pad2(n){ return String(n).padStart(2,"0"); }
    function formatTime(ms){
      const s = Math.floor(ms / 1000);
      const mm = Math.floor(s / 60);
      const ss = s % 60;
      return pad2(mm) + ":" + pad2(ss);
    }
  
    function startTimer(){
      if (running) return;
      running = true;
      startTs = performance.now();
      const tick = () => {
        timeEl.textContent = formatTime(performance.now() - startTs);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
  
    function stopTimer(){
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }
  
    function resetStats(){
      moves = 0;
      movesEl.textContent = "0";
      timeEl.textContent = "00:00";
      stopTimer();
    }
  
    function indexToRC(idx){
      return { r: Math.floor(idx / N), c: idx % N };
    }
  
    function computeLayout(){
      const rect = boardEl.getBoundingClientRect();
      const styles = getComputedStyle(document.documentElement);
      gap = parseFloat(styles.getPropertyValue("--gap")) || 10;
  
      const usable = Math.min(rect.width, rect.height);
      tileSide = Math.floor((usable - gap * (N - 1)) / N);
  
      const boardSize = tileSide * N + gap * (N - 1);
      boardEl.style.width = boardSize + "px";
      boardEl.style.height = boardSize + "px";
    }
  
    function makeTile(n){
      const el = document.createElement("button");
      el.className = "tile";
      el.type = "button";
      el.setAttribute("aria-label", "タイル " + n);
      el.textContent = String(n);
  
      const sub = document.createElement("div");
      sub.className = "sub";
      sub.textContent = (n < 10 ? "0" : "") + n;
      el.appendChild(sub);
  
      el.addEventListener("click", () => moveIfAdjacent(n));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          moveIfAdjacent(n);
        }
      });
  
      boardEl.appendChild(el);
      tiles.set(n, el);
    }
  
    function ensureTiles(){
      for (let n = 1; n <= SIZE - 1; n++){
        if (!tiles.has(n)) makeTile(n);
      }
    }
  
    function updateTileVisibility(){
      for (let n = 1; n <= SIZE - 1; n++){
        const el = tiles.get(n);
        if (!el) continue;
        el.classList.toggle("hideNumber", !showNumbers);
      }
    }
  
    function render(){
      computeLayout();
      ensureTiles();
      updateTileVisibility();
  
      for (let idx = 0; idx < SIZE; idx++){
        const n = state[idx];
        if (n === 0) continue;
  
        const el = tiles.get(n);
        const { r, c } = indexToRC(idx);
        const x = c * (tileSide + gap);
        const y = r * (tileSide + gap);
  
        el.style.width = tileSide + "px";
        el.style.height = tileSide + "px";
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    }
  
    function shuffleArray(arr){
      for (let i = arr.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }
  
    function countInversions(arr){
      let inv = 0;
      for (let i = 0; i < arr.length; i++){
        if (arr[i] === 0) continue;
        for (let j = i + 1; j < arr.length; j++){
          if (arr[j] === 0) continue;
          if (arr[i] > arr[j]) inv++;
        }
      }
      return inv;
    }
  
    function isSolvable(arr){
      const inv = countInversions(arr);
      const blank = arr.indexOf(0);
      const rowFromTop = Math.floor(blank / N);
      const rowFromBottom = N - rowFromTop;
  
      if (N % 2 === 0){
        const blankEvenFromBottom = (rowFromBottom % 2 === 0);
        const invOdd = (inv % 2 === 1);
        return blankEvenFromBottom ? invOdd : !invOdd;
      }
      return inv % 2 === 0;
    }
  
    function isSolved(arr){
      for (let i = 0; i < SIZE; i++){
        if (arr[i] !== solved[i]) return false;
      }
      return true;
    }
  
    function neighborsOfBlank(){
      const { r, c } = indexToRC(blankIndex);
      const neigh = [];
      if (r > 0) neigh.push(blankIndex - N);
      if (r < N - 1) neigh.push(blankIndex + N);
      if (c > 0) neigh.push(blankIndex - 1);
      if (c < N - 1) neigh.push(blankIndex + 1);
      return neigh;
    }
  
    function moveIfAdjacent(tileNumber){
      const idx = state.indexOf(tileNumber);
      if (idx < 0) return;
  
      const adj = neighborsOfBlank();
      if (!adj.includes(idx)){
        setToast("そのタイルは今動かせないよ", "bad");
        return;
      }
  
      if (!running) startTimer();
  
      state[blankIndex] = tileNumber;
      state[idx] = 0;
      blankIndex = idx;
  
      moves++;
      movesEl.textContent = String(moves);
  
      setToast("", "");
      render();
      checkWin();
    }
  
    function moveByDirection(key){
      const { r, c } = indexToRC(blankIndex);
      let from = -1;
  
      if (key === "ArrowUp" && r < N - 1) from = blankIndex + N;
      if (key === "ArrowDown" && r > 0) from = blankIndex - N;
      if (key === "ArrowLeft" && c < N - 1) from = blankIndex + 1;
      if (key === "ArrowRight" && c > 0) from = blankIndex - 1;
  
      if (from !== -1){
        const n = state[from];
        if (n !== 0) moveIfAdjacent(n);
      }
    }
  
    function checkWin(){
      if (!isSolved(state)) return;
  
      stopTimer();
      const t = timeEl.textContent;
  
      setToast("完成！", "good");
      winText.textContent = `手数 ${moves}、タイム ${t}。`;
      openModal(true);
    }
  
    function openModal(on){
      modal.dataset.open = on ? "true" : "false";
      modal.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) playAgain.focus();
    }
  
    function focusBestTile(){
      const neigh = neighborsOfBlank();
      if (neigh.length === 0) return;
      const n = state[neigh[0]];
      const el = tiles.get(n);
      if (el) el.focus({ preventScroll: true });
    }
  
    function newPuzzle(){
      resetStats();
      setToast("", "");
  
      const arr = solved.slice();
      let tries = 0;
  
      do{
        shuffleArray(arr);
        tries++;
        if (tries > 2000) break;
      } while (!isSolvable(arr) || isSolved(arr));
  
      state = arr.slice();
      startState = arr.slice();
      blankIndex = state.indexOf(0);
  
      render();
      focusBestTile();
    }
  
    function resetPuzzle(){
      resetStats();
      setToast("開始時の配置に戻したよ", "");
      state = startState.slice();
      blankIndex = state.indexOf(0);
      render();
      focusBestTile();
    }
  
    function peekSolved(){
      const backup = state.slice();
      const backupBlank = blankIndex;
  
      state = solved.slice();
      blankIndex = SIZE - 1;
      render();
      setToast("完成図だよ。戻すね", "");
  
      setTimeout(() => {
        state = backup;
        blankIndex = backupBlank;
        render();
        setToast("", "");
      }, 650);
    }
  
    function softShuffle(steps = 24){
      setToast("軽く混ぜたよ", "");
      for (let i = 0; i < steps; i++){
        const neigh = neighborsOfBlank();
        const pick = neigh[Math.floor(Math.random() * neigh.length)];
        const n = state[pick];
        state[blankIndex] = n;
        state[pick] = 0;
        blankIndex = pick;
      }
      render();
    }
  
    function toggleNumbers(){
      showNumbers = !showNumbers;
      numSwitch.dataset.on = showNumbers ? "true" : "false";
      numSwitch.setAttribute("aria-checked", showNumbers ? "true" : "false");
      updateTileVisibility();
    }
  
    btnNew.addEventListener("click", newPuzzle);
    btnReset.addEventListener("click", resetPuzzle);
    btnPeek.addEventListener("click", peekSolved);
    btnSoft.addEventListener("click", () => softShuffle(30));
  
    numSwitch.addEventListener("click", toggleNumbers);
    numSwitch.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleNumbers();
      }
    });
  
    window.addEventListener("keydown", (e) => {
      if (modal.dataset.open === "true") return;
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){
        e.preventDefault();
        moveByDirection(e.key);
      }
    }, { passive:false });
  
    window.addEventListener("resize", render);
  
    document.getElementById("closeModal").addEventListener("click", () => openModal(false));
    playAgain.addEventListener("click", () => { openModal(false); newPuzzle(); });
    modal.addEventListener("click", (e) => { if (e.target === modal) openModal(false); });
  
    newPuzzle();
  })();