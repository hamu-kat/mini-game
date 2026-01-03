// whack.js
(() => {
    const whGrid = document.getElementById("whGrid");
    const whScoreEl = document.getElementById("whScore");
    const whTimeEl = document.getElementById("whTime");
    const whToast = document.getElementById("whToast");
  
    const whStart = document.getElementById("whStart");
    const whStop = document.getElementById("whStop");
    const whSlow = document.getElementById("whSlow");
    const whFast = document.getElementById("whFast");
  
    let whScore = 0;
    let whLeft = 20;
    let whSpeed = 650;
    let whTimer = 0;
    let whSpawn = 0;
    let whUp = -1;
  
    function setToast(msg, kind=""){
      whToast.textContent = msg || "";
      whToast.className = "toast" + (kind ? " " + kind : "");
    }
  
    function build(){
      whGrid.innerHTML = "";
      for (let i = 0; i < 9; i++){
        const hole = document.createElement("button");
        hole.type = "button";
        hole.className = "hole";
        hole.dataset.idx = String(i);
  
        const mole = document.createElement("div");
        mole.className = "mole";
        mole.textContent = "🐹";
        hole.appendChild(mole);
  
        hole.addEventListener("click", () => hit(i, hole));
        whGrid.appendChild(hole);
      }
    }
  
    function reset(){
      whScore = 0;
      whLeft = 20;
      whUp = -1;
      whScoreEl.textContent = "0";
      whTimeEl.textContent = String(whLeft);
      setToast("", "");
      Array.from(whGrid.children).forEach(h => h.classList.remove("isUp","isHit"));
    }
  
    function clearAll(){
      clearInterval(whTimer);
      clearInterval(whSpawn);
      whTimer = 0;
      whSpawn = 0;
    }
  
    function pop(){
      const holes = Array.from(whGrid.children);
      holes.forEach(h => h.classList.remove("isUp","isHit"));
  
      let next = Math.floor(Math.random() * holes.length);
      if (next === whUp) next = (next + 1) % holes.length;
  
      whUp = next;
      holes[next].classList.add("isUp");
    }
  
    function hit(i, holeEl){
      if (whTimer === 0) return;
      if (i !== whUp) return;
  
      whScore++;
      whScoreEl.textContent = String(whScore);
  
      holeEl.classList.add("isHit");
      holeEl.classList.remove("isUp");
      whUp = -1;
      setToast("+1", "good");
    }
  
    function startGame(){
      clearAll();
      reset();
  
      setToast("いくよ", "");
      whTimer = setInterval(() => {
        whLeft--;
        whTimeEl.textContent = String(whLeft);
        if (whLeft <= 0) endGame();
      }, 1000);
  
      whSpawn = setInterval(pop, whSpeed);
      pop();
    }
  
    function endGame(){
      clearAll();
      Array.from(whGrid.children).forEach(h => h.classList.remove("isUp"));
      whUp = -1;
      setToast(`終了。スコア ${whScore}`, "good");
    }
  
    function stopGame(){
      clearAll();
      Array.from(whGrid.children).forEach(h => h.classList.remove("isUp","isHit"));
      whUp = -1;
      setToast("止めたよ", "");
    }
  
    whStart.addEventListener("click", startGame);
    whStop.addEventListener("click", stopGame);
  
    whSlow.addEventListener("click", () => { whSpeed = 820; setToast("ゆっくりにした", ""); if (whTimer) startGame(); });
    whFast.addEventListener("click", () => { whSpeed = 460; setToast("はやくした", ""); if (whTimer) startGame(); });
  
    build();
    reset();
  })();