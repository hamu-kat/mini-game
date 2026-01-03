// memory.js
(() => {
    const memGrid = document.getElementById("memGrid");
    const memTriesEl = document.getElementById("memTries");
    const memPairsEl = document.getElementById("memPairs");
    const memTotalEl = document.getElementById("memTotal");
    const memToast = document.getElementById("memToast");
  
    const memNew = document.getElementById("memNew");
    const memEasy = document.getElementById("memEasy");
    const memHard = document.getElementById("memHard");
    const memPeek = document.getElementById("memPeek");
  
    const ICONS = ["🍎","🍋","🍇","🍓","🍑","🍒","🥝","🍉","🍍","🥥","🍪","🍩","🍰","🧁","🍫","🍿"];
  
    let memSize = 4;
    let memDeck = [];
    let memOpen = [];
    let memLocked = false;
    let memTries = 0;
    let memPairs = 0;
  
    function setToast(msg, kind=""){
      memToast.textContent = msg || "";
      memToast.className = "toast" + (kind ? " " + kind : "");
    }
  
    function shuffle(a){
      for (let i = a.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
    }
  
    function build(size){
      memSize = size;
      const total = memSize * memSize;
      const pairs = total / 2;
  
      const pick = ICONS.slice(0, pairs);
      memDeck = pick.concat(pick);
      shuffle(memDeck);
  
      memGrid.style.gridTemplateColumns = `repeat(${memSize}, 1fr)`;
      memGrid.innerHTML = "";
  
      memOpen = [];
      memLocked = false;
      memTries = 0;
      memPairs = 0;
  
      memTriesEl.textContent = "0";
      memPairsEl.textContent = "0";
      memTotalEl.textContent = String(pairs);
      setToast("", "");
  
      for (let i = 0; i < total; i++){
        const card = document.createElement("button");
        card.type = "button";
        card.className = "memCard";
        card.dataset.idx = String(i);
  
        const back = document.createElement("div");
        back.className = "back";
        back.textContent = "？";
  
        const face = document.createElement("div");
        face.className = "face";
        face.textContent = memDeck[i];
  
        card.appendChild(back);
        card.appendChild(face);
  
        card.addEventListener("click", () => flip(card));
        memGrid.appendChild(card);
      }
    }
  
    function flip(card){
      if (memLocked) return;
      if (card.classList.contains("isMatched")) return;
      if (card.classList.contains("isOpen")) return;
  
      card.classList.add("isOpen");
      memOpen.push(card);
  
      if (memOpen.length < 2) return;
  
      memLocked = true;
      memTries++;
      memTriesEl.textContent = String(memTries);
  
      const a = memOpen[0];
      const b = memOpen[1];
      const ia = Number(a.dataset.idx);
      const ib = Number(b.dataset.idx);
  
      const same = memDeck[ia] === memDeck[ib];
  
      setTimeout(() => {
        if (same){
          a.classList.add("isMatched");
          b.classList.add("isMatched");
          memPairs++;
          memPairsEl.textContent = String(memPairs);
          setToast("ナイス。揃った", "good");
        } else {
          a.classList.remove("isOpen");
          b.classList.remove("isOpen");
          setToast("ちがった。記憶、ほどけた", "bad");
        }
  
        memOpen = [];
        memLocked = false;
  
        const totalPairs = (memSize * memSize) / 2;
        if (memPairs === totalPairs){
          setToast(`完成！ 試行 ${memTries} 回`, "good");
        }
      }, 520);
    }
  
    function peekAll(){
      const cards = Array.from(memGrid.querySelectorAll(".memCard"));
      cards.forEach(c => c.classList.add("isOpen"));
      setToast("一瞬だけね", "");
      setTimeout(() => {
        cards.forEach(c => {
          if (!c.classList.contains("isMatched")) c.classList.remove("isOpen");
        });
        setToast("", "");
      }, 700);
    }
  
    memNew.addEventListener("click", () => build(memSize));
    memEasy.addEventListener("click", () => build(4));
    memHard.addEventListener("click", () => build(6));
    memPeek.addEventListener("click", peekAll);
  
    build(4);
  })();