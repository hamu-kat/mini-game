// /towerdefense/towerdefense.js
(() => {
  const canvas = document.getElementById("tdCanvas");
  const ctx = canvas.getContext("2d");

  const moneyEl = document.getElementById("tdMoney");
  const livesEl = document.getElementById("tdLives");
  const waveEl = document.getElementById("tdWave");
  const statusEl = document.getElementById("tdStatus");
  const toastEl = document.getElementById("tdToast");

  const towerGridEl = document.getElementById("tdTowerGrid");
  const btnModeBuild = document.getElementById("tdModeBuild");
  const btnModeSelect = document.getElementById("tdModeSelect");
  const btnSpeed = document.getElementById("tdSpeed");

  const inspectHintEl = document.getElementById("tdInspectHint");
  const selNameEl = document.getElementById("tdSelName");
  const selLvEl = document.getElementById("tdSelLv");
  const selRangeEl = document.getElementById("tdSelRange");
  const selDpsEl = document.getElementById("tdSelDps");
  const selTagsEl = document.getElementById("tdSelTags");
  const btnUpgrade = document.getElementById("tdUpgrade");
  const btnSell = document.getElementById("tdSell");
  const btnDeselect = document.getElementById("tdDeselect");
  const upgradeInfoEl = document.getElementById("tdUpgradeInfo");

  const btnStart = document.getElementById("tdStart");
  const btnAuto = document.getElementById("tdAuto");
  const btnPause = document.getElementById("tdPause");
  const btnNew = document.getElementById("tdNew");

  const GRID_W = 12;
  const GRID_H = 18;
  const CELL = 40;

  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  function fitCanvas() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width * DPR);
    const h = Math.round(rect.height * DPR);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(canvas.width / (GRID_W * CELL), canvas.height / (GRID_H * CELL));
  }

  const COLORS = {
    grid: "rgba(255,255,255,.08)",
    pathFill: "rgba(255, 210, 90, .22)",
    pathEdge: "rgba(255, 210, 90, .35)",
    text: "rgba(255,255,255,.90)",
    bad: "rgba(255, 91, 91, .90)",
    good: "rgba(125, 255, 178, .90)",
  };

  const TOWERS = {
    gun: {
      name: "ガン",
      icon: "🔫",
      cost: 35,
      tags: ["速射", "対地/対空"],
      base: { range: 3.2, rate: 0.18, dmg: 9, proj: 12.0, pierce: 0, slow: 0, splash: 0, chain: 0, vsAir: true },
      scale: { range: 0.06, rate: -0.03, dmg: 0.18 },
      color: "rgba(140, 200, 255, .95)",
    },
    sniper: {
      name: "スナイパー",
      icon: "🎯",
      cost: 60,
      tags: ["長射程", "高火力"],
      base: { range: 5.2, rate: 0.85, dmg: 52, proj: 16.0, pierce: 0, slow: 0, splash: 0, chain: 0, vsAir: true },
      scale: { range: 0.10, rate: -0.04, dmg: 0.22 },
      color: "rgba(170, 160, 255, .95)",
    },
    slow: {
      name: "スロー",
      icon: "🧊",
      cost: 48,
      tags: ["減速", "制御"],
      base: { range: 3.3, rate: 0.55, dmg: 7, proj: 10.5, pierce: 0, slow: 0.45, splash: 0, chain: 0, vsAir: false },
      scale: { range: 0.07, rate: -0.03, dmg: 0.12 },
      color: "rgba(140, 255, 245, .95)",
    },
    splash: {
      name: "スプラッシュ",
      icon: "💥",
      cost: 72,
      tags: ["範囲", "群れ向き"],
      base: { range: 3.4, rate: 0.75, dmg: 22, proj: 10.0, pierce: 0, slow: 0, splash: 1.25, chain: 0, vsAir: false },
      scale: { range: 0.06, rate: -0.03, dmg: 0.16 },
      color: "rgba(255, 170, 80, .95)",
    },
    tesla: {
      name: "テスラ",
      icon: "⚡",
      cost: 120,
      tags: ["連鎖", "瞬間"],
      base: { range: 3.4, rate: 1.15, dmg: 18, proj: 999, pierce: 0, slow: 0, splash: 0, chain: 2, vsAir: true },
      scale: { range: 0.07, rate: -0.03, dmg: 0.12 },
      color: "rgba(255, 205, 120, .95)",
    },
  };

  const ENEMIES = {
    runner: { name: "ランナー", hp: 42, speed: 84, armor: 0, reward: 6, size: 11, air: false, color: "rgba(255,160,160,.92)" },
    brute:  { name: "ブルート",  hp: 130, speed: 54, armor: 2, reward: 10, size: 13, air: false, color: "rgba(255,190,150,.92)" },
    armor:  { name: "アーマー",  hp: 90, speed: 62, armor: 5, reward: 9, size: 12, air: false, color: "rgba(220,220,220,.92)" },
    swarm:  { name: "スウォーム", hp: 26, speed: 76, armor: 0, reward: 4, size: 10, air: false, color: "rgba(255,140,190,.92)" },
    drone:  { name: "ドローン",  hp: 55, speed: 78, armor: 1, reward: 8, size: 11, air: true,  color: "rgba(160,220,255,.92)" },

    shield:   { name: "シールド",   hp: 70,  speed: 64,  armor: 1, reward: 10, size: 12, air: false, color: "rgba(170,220,255,.92)", shield: 65, chainResist: 0.35 },
    splitter: { name: "スプリッター", hp: 64, speed: 72,  armor: 0, reward: 8,  size: 12, air: false, color: "rgba(255,170,230,.92)", splitTo: "swarm", splitCount: 3 },
    haste:    { name: "ハスター",   hp: 46, speed: 102, armor: 0, reward: 8,  size: 11, air: false, color: "rgba(255,235,150,.92)", slowResist: 0.75 },
    fort:     { name: "フォート",   hp: 150, speed: 52,  armor: 9, reward: 14, size: 14, air: false, color: "rgba(200,200,210,.92)", splashResist: 0.35 },
    regen:    { name: "リジェン",   hp: 95, speed: 66,  armor: 2, reward: 11, size: 12, air: false, color: "rgba(150,255,190,.90)", regen: 6 },

    boss:   { name: "ボス",      hp: 520, speed: 46, armor: 6, reward: 55, size: 18, air: false, color: "rgba(255,120,120,.95)" },
  };

  // 入口(左) -> 曲がる -> 出口(右)
  const pathPoints = [
    [6, 0],
    [6, 4],
    [2, 4],
    [2, 9],
    [9, 9],
    [9, 14],
    [6, 14],
    [6, 17],
  ];

  function toPxCenter(gx, gy) { return [(gx + 0.5) * CELL, (gy + 0.5) * CELL]; }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function rand() { return Math.random(); }

  function setToast(msg, kind = "") {
    if (!toastEl) return;
    toastEl.textContent = msg || "";
    toastEl.className = "toast" + (kind ? " " + kind : "");
  }
  function setStatus(msg) { if (statusEl) statusEl.textContent = msg; }
  function moneyFmt(n) { return String(Math.floor(n)); }

  // パス判定用タイル
  const pathSet = new Set();
  function buildPathTiles() {
    pathSet.clear();
    for (let i = 0; i < pathPoints.length - 1; i++) {
      const [x0, y0] = pathPoints[i];
      const [x1, y1] = pathPoints[i + 1];
      const dx = Math.sign(x1 - x0);
      const dy = Math.sign(y1 - y0);

      let x = x0, y = y0;
      pathSet.add(`${x},${y}`);
      while (x !== x1 || y !== y1) {
        if (x !== x1) x += dx;
        else y += dy;
        pathSet.add(`${x},${y}`);
      }
    }
  }
  buildPathTiles();
  function isPathCell(gx, gy) { return pathSet.has(`${gx},${gy}`); }

  // パスをpxポリラインに
  const pathPx = pathPoints.map(([gx, gy]) => toPxCenter(gx, gy));
  const startPx = pathPx[0];
  const goalPx = pathPx[pathPx.length - 1];

  // ===== 状態 =====
  let towers = [];       // {gx,gy,type,level,cooldown,buffKind,buff}
  let enemies = [];      // {type,x,y,seg,segT,speed,hp,maxHp,armor,slowT,air,aliveId,shieldHp,resists,regen,split}
  let projectiles = [];  // {kind,x,y,vx,vy,ttl,damage,slow,splash,chain,color}
  let particles = [];    // {x,y,vx,vy,ttl,r,alpha,color}

  let money = 140;
  let lives = 20;
  let wave = 0;
  let paused = false;
  let speedMul = 1;

  let waveActive = false;
  let spawnPlan = []; // [{type,count,interval}]
  let spawnI = 0;
  let spawnLeft = 0;
  let spawnTimer = 0;

  let autoNext = false;

  let lastTs = 0;
  let hoverCell = null;

  let mode = "build"; // build | select
  let activeBuildType = "gun";
  let selectedTower = null; // reference

  let aliveIdSeq = 1;

  // Build map: 0=blocked, 1=normal, 2=dmg buff, 3=range buff, 4=speed buff
  let buildMap = [];

  function make2D(w, h, fill = 1) {
    const a = new Array(h);
    for (let y = 0; y < h; y++) {
      a[y] = new Array(w);
      for (let x = 0; x < w; x++) a[y][x] = fill;
    }
    return a;
  }

  function genBuildMap() {
    buildMap = make2D(GRID_W, GRID_H, 1);

    const cells = [];
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (isPathCell(x, y)) continue;
        cells.push([x, y]);
      }
    }

    for (let i = cells.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = cells[i];
      cells[i] = cells[j];
      cells[j] = tmp;
    }

    const open = cells.length;
    const blockedCount = Math.ceil(open * 0.18);
    const buffCount = Math.ceil(open * 0.08);

    for (let i = 0; i < blockedCount && i < cells.length; i++) {
      const [x, y] = cells[i];
      buildMap[y][x] = 0;
    }

    let placed = 0;
    for (let i = blockedCount; i < cells.length && placed < buffCount; i++) {
      const [x, y] = cells[i];
      if (buildMap[y][x] !== 1) continue;
      const r = Math.random();
      buildMap[y][x] = r < 0.34 ? 2 : r < 0.67 ? 3 : 4;
      placed++;
    }
  }

  function cellBuildType(gx, gy) {
    if (!buildMap.length) return 1;
    return buildMap[gy]?.[gx] ?? 1;
  }

  function isBuildBlocked(gx, gy) {
    return cellBuildType(gx, gy) === 0;
  }

  function buffForCell(gx, gy) {
    const t = cellBuildType(gx, gy);
    if (t === 2) return { kind: "DMG", dmgMul: 1.18, rangeMul: 1.0, rateMul: 1.0 };
    if (t === 3) return { kind: "RANGE", dmgMul: 1.0, rangeMul: 1.14, rateMul: 1.0 };
    if (t === 4) return { kind: "HASTE", dmgMul: 1.0, rangeMul: 1.0, rateMul: 0.88 };
    return { kind: "", dmgMul: 1.0, rangeMul: 1.0, rateMul: 1.0 };
  }

  function towerBuffLabel(tower) {
    const k = tower?.buffKind || "";
    if (!k) return "";
    if (k === "DMG") return "(攻+)";
    if (k === "RANGE") return "(射+)";
    if (k === "HASTE") return "(速+)";
    return "";
  }

  function resetGame() {
    towers = [];
    enemies = [];
    projectiles = [];
    particles = [];
    genBuildMap();
    money = 140;
    lives = 20;
    wave = 0;
    paused = false;
    speedMul = 1;
    waveActive = false;
    spawnPlan = [];
    spawnI = 0;
    spawnLeft = 0;
    spawnTimer = 0;
    autoNext = false;
    mode = "build";
    activeBuildType = "gun";
    selectedTower = null;
    lastTs = 0;
    setStatus("準備");
    setToast("", "");
    syncUI();
    rebuildShop();
    updateInspector();
  }

  function calcTowerStats(typeKey, level, buff = null) {
    const t = TOWERS[typeKey];
    const L = Math.max(1, level);

    let range = t.base.range * (1 + t.scale.range * (L - 1));
    let rate = Math.max(0.09, t.base.rate * (1 + t.scale.rate * (L - 1)));
    let dmg = Math.floor(t.base.dmg * (1 + t.scale.dmg * (L - 1)));

    const slow = t.base.slow ? Math.min(0.78, t.base.slow + 0.05 * (L - 1)) : 0;
    const splash = t.base.splash ? t.base.splash + 0.10 * (L - 1) : 0;
    const chain = t.base.chain ? Math.min(6, t.base.chain + Math.floor((L - 1) / 2)) : 0;
    const proj = t.base.proj;
    const pierce = t.base.pierce ? t.base.pierce + Math.floor((L - 1) / 2) : 0;
    const vsAir = !!t.base.vsAir;

    if (buff) {
      range *= buff.rangeMul || 1.0;
      rate *= buff.rateMul || 1.0;
      dmg = Math.floor(dmg * (buff.dmgMul || 1.0));
    }

    const dps = Math.round((dmg / rate) * 10) / 10;
    return { range, rate, dmg, slow, splash, chain, proj, pierce, vsAir, dps };
  }

  function upgradeCost(t) {
    const base = TOWERS[t.type].cost;
    const L = t.level;
    const cost = Math.floor(base * (0.58 + (L - 1) * 0.22));
    return Math.max(12, cost);
  }

  function sellValue(t) {
    const base = TOWERS[t.type].cost;
    let spent = base;
    for (let lv = 1; lv < t.level; lv++) {
      spent += Math.floor(base * (0.58 + (lv - 1) * 0.22));
    }
    return Math.floor(spent * 0.7);
  }

  function syncUI() {
    if (moneyEl) moneyEl.textContent = moneyFmt(money);
    if (livesEl) livesEl.textContent = String(lives);
    if (waveEl) waveEl.textContent = String(wave);
    if (btnPause) btnPause.textContent = paused ? "再開" : "一時停止";
    if (btnSpeed) btnSpeed.textContent = `速度 x${speedMul}`;
    if (btnAuto) btnAuto.textContent = `自動開始 ${autoNext ? "ON" : "OFF"}`;
    if (btnStart) btnStart.disabled = paused || lives <= 0 || waveActive;
    if (btnUpgrade) btnUpgrade.disabled = !selectedTower || paused;
    if (btnSell) btnSell.disabled = !selectedTower || paused;
  }

  function rebuildShop() {
    if (!towerGridEl) return;
    towerGridEl.innerHTML = "";

    for (const key of Object.keys(TOWERS)) {
      const t = TOWERS[key];
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tdTowerCard";
      b.dataset.key = key;

      const s = calcTowerStats(key, 1);
      b.innerHTML = `
        <div class="tdTowerTop">
          <div class="tdTowerIcon">${t.icon}</div>
          <div class="tdTowerMeta">
            <div class="tdTowerName">${t.name}</div>
            <div class="tdTowerSub">cost ${t.cost} / range ${s.range.toFixed(1)}</div>
          </div>
        </div>
        <div class="tdTowerTags">${t.tags.map(x => `<span class="tag">${x}</span>`).join("")}</div>
      `;

      b.addEventListener("click", () => {
        activeBuildType = key;
        mode = "build";
        selectedTower = null;
        setToast(`${t.name} を選択`, "");
        updateInspector();
        highlightShop();
      });

      towerGridEl.appendChild(b);
    }

    highlightShop();
  }

  function highlightShop() {
    if (!towerGridEl) return;
    for (const el of towerGridEl.querySelectorAll(".tdTowerCard")) {
      const k = el.dataset.key;
      el.classList.toggle("active", mode === "build" && k === activeBuildType);
    }
    if (btnModeBuild) btnModeBuild.classList.toggle("active", mode === "build");
    if (btnModeSelect) btnModeSelect.classList.toggle("active", mode === "select");
  }

  function updateInspector() {
    if (!selectedTower) {
      if (inspectHintEl) inspectHintEl.textContent = mode === "build" ? "設置モード" : "選択モード";
      if (selNameEl) selNameEl.textContent = "-";
      if (selLvEl) selLvEl.textContent = "-";
      if (selRangeEl) selRangeEl.textContent = "-";
      if (selDpsEl) selDpsEl.textContent = "-";
      if (selTagsEl) selTagsEl.textContent = "-";
      if (upgradeInfoEl) upgradeInfoEl.textContent = "クリックでタワーを選ぶと詳細が出る";
      syncUI();
      return;
    }

    const t = selectedTower;
    const def = TOWERS[t.type];
    const st = calcTowerStats(t.type, t.level, t.buff);
    if (inspectHintEl) inspectHintEl.textContent = `(${t.gx},${t.gy})`;
    if (selNameEl) selNameEl.textContent = def.name;
    if (selLvEl) selLvEl.textContent = String(t.level);
    if (selRangeEl) selRangeEl.textContent = st.range.toFixed(2);
    if (selDpsEl) selDpsEl.textContent = String(st.dps);
    if (selTagsEl) selTagsEl.textContent = def.tags.join(" / ") + (t.buffKind ? ` / タイル${towerBuffLabel(t)}` : "");
    const cost = upgradeCost(t);
    const sell = sellValue(t);
    if (upgradeInfoEl) upgradeInfoEl.textContent = `強化: ${cost} / 売却: +${sell}`;
    syncUI();
  }

  // ===== 敵生成 =====
  function wavePlanFor(n) {
    const plan = [];
    const add = (type, count, interval) => plan.push({ type, count, interval });

    const baseCount = 10 + n * 2;
    const fast = Math.floor(baseCount * 0.45);
    const swarm = Math.floor(baseCount * 0.30);
    const brute = Math.max(0, Math.floor((n - 2) * 0.22 * baseCount / 10));
    const armor = Math.max(0, Math.floor((n - 3) * 0.18 * baseCount / 10));
    const drone = Math.max(0, Math.floor((n - 4) * 0.20 * baseCount / 10));

    add("runner", fast, Math.max(0.18, 0.50 - n * 0.02));
    if (n >= 2) add("swarm", swarm, Math.max(0.14, 0.38 - n * 0.015));
    if (n >= 3) add("brute", brute + Math.floor(n / 2), Math.max(0.35, 0.70 - n * 0.01));
    if (n >= 4) add("armor", armor + Math.floor(n / 3), Math.max(0.40, 0.78 - n * 0.01));
    if (n >= 5) add("drone", drone + Math.floor(n / 4), Math.max(0.30, 0.62 - n * 0.01));

    if (n >= 3) add("shield",   Math.max(1, Math.floor(baseCount * 0.12)), Math.max(0.28, 0.62 - n * 0.01));
    if (n >= 4) add("haste",    Math.max(1, Math.floor(baseCount * 0.12)), Math.max(0.16, 0.45 - n * 0.01));
    if (n >= 5) add("splitter", Math.max(1, Math.floor(baseCount * 0.14)), Math.max(0.22, 0.56 - n * 0.01));
    if (n >= 6) add("regen",    Math.max(1, Math.floor(baseCount * 0.10)), Math.max(0.34, 0.72 - n * 0.01));
    if (n >= 7) add("fort",     Math.max(1, Math.floor(baseCount * 0.08)), Math.max(0.40, 0.80 - n * 0.01));

    if (n % 5 === 0) add("boss", 1, 0.0);

    return plan.filter(p => p.count > 0);
  }

  function spawnEnemy(typeKey) {
    const base = ENEMIES[typeKey];

    const slowResist = base.slowResist || 0;
    const splashResist = base.splashResist || 0;
    const chainResist = base.chainResist || 0;
    const regen = base.regen || 0;
    const shield = base.shield || 0;
    const splitTo = base.splitTo || "";
    const splitCount = base.splitCount || 0;

    const hpMul = 1 + wave * 0.12;
    const spMul = 1 + Math.min(0.35, wave * 0.02);
    const armorAdd = Math.floor(wave / 4);

    let x, y, seg, segT;
    if (base.air) {
      x = startPx[0];
      y = startPx[1];
      seg = -1;
      segT = 0;
    } else {
      x = startPx[0];
      y = startPx[1];
      seg = 0;
      segT = 0;
    }

    const maxHp = Math.floor(base.hp * hpMul * (typeKey === "boss" ? 1.35 : 1));
    enemies.push({
      type: typeKey,
      x, y,
      seg, segT,
      speed: base.speed * spMul,
      hp: maxHp,
      maxHp,
      armor: base.armor + armorAdd + (typeKey === "boss" ? 2 : 0),
      slowT: 0,
      air: base.air,
      aliveId: aliveIdSeq++,

      shieldHp: shield,
      slowResist,
      splashResist,
      chainResist,
      regen,
      splitTo,
      splitCount,
    });
  }

  function advanceEnemy(e, dt) {
    const slowMul = e.slowT > 0 ? 0.58 : 1.0;
    if (e.slowT > 0) e.slowT -= dt;

    const sp = e.speed * slowMul;
    let remaining = sp * dt;

    if (e.air) {
      const dx = goalPx[0] - e.x;
      const dy = goalPx[1] - e.y;
      const len = Math.hypot(dx, dy) || 1;
      const step = Math.min(remaining, len);
      e.x += (dx / len) * step;
      e.y += (dy / len) * step;
      return dist(e.x, e.y, goalPx[0], goalPx[1]) < 6;
    }

    while (remaining > 0 && e.seg < pathPx.length - 1) {
      const ax = pathPx[e.seg][0], ay = pathPx[e.seg][1];
      const bx = pathPx[e.seg + 1][0], by = pathPx[e.seg + 1][1];
      const segLen = Math.hypot(bx - ax, by - ay) || 1;
      const segLeft = (1 - e.segT) * segLen;

      if (remaining >= segLeft) {
        e.x = bx; e.y = by;
        e.seg++;
        e.segT = 0;
        remaining -= segLeft;
      } else {
        e.segT += remaining / segLen;
        e.x = ax + (bx - ax) * e.segT;
        e.y = ay + (by - ay) * e.segT;
        remaining = 0;
      }
    }

    return e.seg >= pathPx.length - 1;
  }

  // ===== タワー =====
  function towerAt(gx, gy) {
    return towers.find(t => t.gx === gx && t.gy === gy) || null;
  }
  function canPlace(gx, gy) {
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return false;
    if (isPathCell(gx, gy)) return false;
    if (isBuildBlocked(gx, gy)) return false;
    if (towerAt(gx, gy)) return false;
    return true;
  }

  function placeTower(gx, gy, typeKey) {
    const def = TOWERS[typeKey];
    if (!def) return;

    if (!canPlace(gx, gy)) { setToast("そこは置けない", "bad"); return; }
    if (money < def.cost) { setToast("資金が足りない", "bad"); return; }

    const buff = buffForCell(gx, gy);
    money -= def.cost;
    const t = { gx, gy, type: typeKey, level: 1, cooldown: 0, buffKind: buff.kind, buff };
    towers.push(t);
    selectedTower = t;
    mode = "select";
    setToast(`${def.name} 設置`, "good");
    updateInspector();
    highlightShop();
    syncUI();
  }

  function sellTowerAt(gx, gy) {
    const t = towerAt(gx, gy);
    if (!t) return;
    const val = sellValue(t);
    towers = towers.filter(x => x !== t);
    money += val;
    if (selectedTower === t) selectedTower = null;
    setToast(`売却 +${val}`, "good");
    updateInspector();
    syncUI();
  }

  function upgradeTower(t) {
    if (!t) return;
    const cost = upgradeCost(t);
    if (money < cost) { setToast("資金が足りない", "bad"); return; }
    money -= cost;
    t.level++;
    setToast(`強化 Lv${t.level}`, "good");
    updateInspector();
    syncUI();
  }

  function pickTarget(towerX, towerY, rangePx, vsAir) {
    let best = null;
    let bestScore = -Infinity;
    for (const e of enemies) {
      if (e.air && !vsAir) continue;
      const d = dist(towerX, towerY, e.x, e.y);
      if (d > rangePx) continue;
      const progress = e.air ? (1 - dist(e.x, e.y, goalPx[0], goalPx[1]) / 900) : (e.seg * 10 + e.segT);
      const score = progress * 100 - d * 0.05 + (e.type === "boss" ? 40 : 0);
      if (score > bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  function addParticle(x, y, color, n = 6, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const sp = (40 + rand() * 120) * power;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        ttl: 0.35 + rand() * 0.25,
        r: 1.5 + rand() * 2.5,
        alpha: 0.9,
        color,
      });
    }
  }

  function dealDamage(e, rawDmg, kind = "bullet") {
    const chainResist = e.chainResist || 0;
    const splashResist = e.splashResist || 0;
    const resist = kind === "chain" ? chainResist : kind === "splash" ? splashResist : 0;

    let dmg = Math.max(1, Math.floor(rawDmg * (1 - resist)));

    if (e.shieldHp > 0) {
      const used = Math.min(e.shieldHp, dmg);
      e.shieldHp -= used;
      dmg -= used;
      if (dmg <= 0) return used;
    }

    const eff = Math.max(1, dmg - e.armor);
    e.hp -= eff;
    return eff;
  }

  function hitRadius(x, y, radPx, dmg, slow, kind = "bullet") {
    let hit = 0;
    for (const e of enemies) {
      const d = dist(x, y, e.x, e.y);
      if (d > radPx) continue;
      dealDamage(e, dmg, kind);

      if (slow) {
        const sr = e.slowResist || 0;
        const s = slow * (1 - sr);
        if (s > 0.02) e.slowT = Math.max(e.slowT, 0.55 + s * 0.55);
      }

      hit++;
    }
    return hit;
  }

  function chainLightning(fromX, fromY, first, chainCount, dmg, slow) {
    let cur = first;
    let lastX = fromX, lastY = fromY;
    const hitIds = new Set();

    for (let step = 0; step < chainCount; step++) {
      if (!cur) break;
      if (hitIds.has(cur.aliveId)) break;
      hitIds.add(cur.aliveId);

      const fall = Math.pow(0.85, step);
      dealDamage(cur, Math.floor(dmg * fall), "chain");

      if (slow) {
        const sr = cur.slowResist || 0;
        const s = slow * (1 - sr);
        if (s > 0.02) cur.slowT = Math.max(cur.slowT, 0.55 + s * 0.55);
      }

      addParticle(cur.x, cur.y, "rgba(255,205,120,.9)", 8, 1);

      // 稲妻線をパーティクル的に記録
      projectiles.push({
        kind: "zap",
        x: lastX, y: lastY,
        tx: cur.x, ty: cur.y,
        ttl: 0.08,
        color: "rgba(255,205,120,.9)",
      });

      lastX = cur.x; lastY = cur.y;

      // 次のターゲット
      let next = null;
      let nd = Infinity;
      for (const e of enemies) {
        if (hitIds.has(e.aliveId)) continue;
        const d = dist(cur.x, cur.y, e.x, e.y);
        if (d < 110 && d < nd) { nd = d; next = e; }
      }
      cur = next;
    }
  }

  function fireProjectile(fromX, fromY, toX, toY, typeKey, level, targetRef, buff) {
    const def = TOWERS[typeKey];
    const st = calcTowerStats(typeKey, level, buff);

    if (def.base.chain) {
      chainLightning(fromX, fromY, targetRef, st.chain, st.dmg, st.slow || 0);
      return;
    }

    const dx = toX - fromX, dy = toY - fromY;
    const len = Math.hypot(dx, dy) || 1;

    const speed = st.proj * 30; // px/s
    const vx = (dx / len) * speed;
    const vy = (dy / len) * speed;

    projectiles.push({
      kind: "bullet",
      x: fromX, y: fromY,
      vx, vy,
      ttl: 1.25,
      damage: st.dmg,
      slow: st.slow,
      splash: st.splash,
      pierce: st.pierce,
      color: def.color,
      vsAir: st.vsAir,
    });
  }

  // ===== WAVE =====
  function startWave() {
    if (paused || lives <= 0 || waveActive) return;
    wave++;
    waveActive = true;
    spawnPlan = wavePlanFor(wave);
    spawnI = 0;
    spawnLeft = spawnPlan[0] ? spawnPlan[0].count : 0;
    spawnTimer = 0;

    setStatus("進行中");
    setToast(`WAVE ${wave} 開始`, "");
    syncUI();
  }

  function endWaveIfNeeded() {
    if (!waveActive) return;
    if (spawnI >= spawnPlan.length && enemies.length === 0 && projectiles.filter(p => p.kind !== "zap").length === 0) {
      waveActive = false;
      const bonus = 20 + Math.floor(wave * 4.5);
      money += bonus;
      setStatus("準備");
      setToast(`WAVE ${wave} 完了 +${bonus}`, "good");
      syncUI();
      if (autoNext && lives > 0 && !paused) {
        setTimeout(() => {
          if (!waveActive && !paused && lives > 0) startWave();
        }, 350);
      }
    }
  }

  function stepSpawner(dt) {
    if (!waveActive) return;
    if (spawnI >= spawnPlan.length) return;

    const cur = spawnPlan[spawnI];
    if (!cur) return;

    spawnTimer -= dt;
    if (spawnLeft > 0 && spawnTimer <= 0) {
      spawnEnemy(cur.type);
      spawnLeft--;
      spawnTimer = cur.interval;

      if (spawnLeft <= 0) {
        spawnI++;
        const next = spawnPlan[spawnI];
        if (next) {
          spawnLeft = next.count;
          spawnTimer = 0.2;
        }
      }
    }
  }

  // ===== 入力 =====
  function canvasToCell(ev) {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * ((GRID_W * CELL) / rect.width);
    const y = (ev.clientY - rect.top) * ((GRID_H * CELL) / rect.height);
    const gx = Math.floor(x / CELL);
    const gy = Math.floor(y / CELL);
    return { gx, gy, x, y };
  }

  canvas.addEventListener("mousemove", (e) => {
    const { gx, gy } = canvasToCell(e);
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) hoverCell = null;
    else hoverCell = { gx, gy };
  });
  canvas.addEventListener("mouseleave", () => hoverCell = null);

  canvas.addEventListener("click", (e) => {
    if (paused) return;
    const { gx, gy } = canvasToCell(e);
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return;

    const t = towerAt(gx, gy);
    if (e.shiftKey) {
      if (t) upgradeTower(t);
      return;
    }

    if (t) {
      selectedTower = t;
      mode = "select";
      setToast("", "");
      updateInspector();
      highlightShop();
      return;
    }

    if (mode === "build") placeTower(gx, gy, activeBuildType);
    else {
      selectedTower = null;
      updateInspector();
    }
  });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (paused) return;
    const { gx, gy } = canvasToCell(e);
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return;
    sellTowerAt(gx, gy);
  });

  canvas.addEventListener("dblclick", (e) => {
    e.preventDefault();
    if (paused) return;
    const { gx, gy } = canvasToCell(e);
    const t = towerAt(gx, gy);
    if (t) upgradeTower(t);
  });

  // ===== UI =====
  btnModeBuild.addEventListener("click", () => {
    mode = "build";
    selectedTower = null;
    setToast("設置モード", "");
    updateInspector();
    highlightShop();
  });

  btnModeSelect.addEventListener("click", () => {
    mode = "select";
    setToast("選択モード", "");
    highlightShop();
    updateInspector();
  });

  btnSpeed.addEventListener("click", () => {
    speedMul = speedMul === 1 ? 2 : 1;
    syncUI();
  });

  btnUpgrade.addEventListener("click", () => {
    if (selectedTower) upgradeTower(selectedTower);
  });

  btnSell.addEventListener("click", () => {
    if (!selectedTower) return;
    sellTowerAt(selectedTower.gx, selectedTower.gy);
  });

  btnDeselect.addEventListener("click", () => {
    selectedTower = null;
    updateInspector();
  });

  btnStart.addEventListener("click", startWave);

  btnAuto.addEventListener("click", () => {
    autoNext = !autoNext;
    syncUI();
  });

  btnPause.addEventListener("click", () => {
    paused = !paused;
    setToast(paused ? "一時停止" : "", "");
    syncUI();
  });

  btnNew.addEventListener("click", () => resetGame());

  document.addEventListener("contextmenu", (e) => {
    if (e.target === canvas) e.preventDefault();
  });

  // ===== update =====
  function update(dtRaw) {
    if (paused) return;

    const dt = dtRaw * speedMul;

    stepSpawner(dt);

    // タワー射撃
    for (const t of towers) {
      const def = TOWERS[t.type];
      const st = calcTowerStats(t.type, t.level, t.buff);

      t.cooldown -= dt;
      if (t.cooldown > 0) continue;

      const [tx, ty] = toPxCenter(t.gx, t.gy);
      const rangePx = st.range * CELL;

      const target = pickTarget(tx, ty, rangePx, st.vsAir);
      if (!target) continue;

      fireProjectile(tx, ty, target.x, target.y, t.type, t.level, target, t.buff);

      // クールダウン
      t.cooldown = st.rate;

      // 発射演出
      addParticle(tx, ty, def.color, 4, 0.8);
    }

    // 弾
    const keptProj = [];
    for (const p of projectiles) {
      p.ttl -= dt;
      if (p.ttl <= 0) continue;

      if (p.kind === "zap") {
        keptProj.push(p);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // 画面外
      if (p.x < -30 || p.y < -30 || p.x > GRID_W * CELL + 30 || p.y > GRID_H * CELL + 30) continue;

      // 近い敵に当たったら爆ぜる
      let hitE = null;
      let nd = Infinity;
      for (const e of enemies) {
        if (e.air && !p.vsAir) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < nd) { nd = d; hitE = e; }
      }

      const hitRadiusPx = 10;
      if (hitE && nd <= hitRadiusPx) {
        const splashPx = p.splash ? p.splash * CELL : 14;
        const kind = p.splash ? "splash" : "bullet";
        const hits = hitRadius(p.x, p.y, splashPx, p.damage, p.slow, kind);
        addParticle(p.x, p.y, p.color, 10 + hits * 2, 1.1);
        continue;
      }

      keptProj.push(p);
    }
    projectiles = keptProj;

    // 敵移動 + 漏れ
    const keptEnemies = [];
    for (const e of enemies) {
      const leaked = advanceEnemy(e, dt);
      if (leaked) {
        lives -= 1;
        addParticle(e.x, e.y, "rgba(255,91,91,.9)", 14, 1.3);
        if (lives <= 0) {
          lives = 0;
          setStatus("敗北");
          setToast("ライフが尽きた", "bad");
          paused = true;
          syncUI();
          continue;
        }
        continue;
      }

      if (e.regen > 0) e.hp = Math.min(e.maxHp, e.hp + dt * e.regen);
      if (e.type === "boss") e.hp = Math.min(e.maxHp, e.hp + dt * 2.0);

      keptEnemies.push(e);
    }
    enemies = keptEnemies;

    // 撃破
    const alive = [];
    for (const e of enemies) {
      if (e.hp <= 0) {
        const base = ENEMIES[e.type];
        money += base.reward;
        addParticle(e.x, e.y, "rgba(125,255,178,.85)", 16, 1.2);

        if (e.splitTo && e.splitCount > 0) {
          for (let i = 0; i < e.splitCount; i++) {
            const childType = e.splitTo;
            const childBase = ENEMIES[childType];
            const jitter = (Math.random() - 0.5) * 10;
            enemies.push({
              type: childType,
              x: e.x + jitter,
              y: e.y + jitter,
              seg: e.seg,
              segT: e.segT,
              speed: childBase.speed * (1 + Math.min(0.35, wave * 0.02)),
              hp: childBase.hp,
              maxHp: childBase.hp,
              armor: childBase.armor,
              slowT: 0,
              air: childBase.air,
              aliveId: aliveIdSeq++,
              shieldHp: childBase.shield || 0,
              slowResist: childBase.slowResist || 0,
              splashResist: childBase.splashResist || 0,
              chainResist: childBase.chainResist || 0,
              regen: childBase.regen || 0,
              splitTo: "",
              splitCount: 0,
            });
          }
        }

      } else {
        alive.push(e);
      }
    }
    enemies = alive;

    // パーティクル
    const keptP = [];
    for (const p of particles) {
      p.ttl -= dt;
      if (p.ttl <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      p.alpha = Math.max(0, p.ttl / 0.6);
      keptP.push(p);
    }
    particles = keptP;

    endWaveIfNeeded();
    syncUI();
  }

  // ===== draw =====
  function drawBuildMap() {
    if (!buildMap.length) return;
    ctx.save();
    for (let gy = 0; gy < GRID_H; gy++) {
      for (let gx = 0; gx < GRID_W; gx++) {
        if (isPathCell(gx, gy)) continue;
        const t = cellBuildType(gx, gy);
        if (t === 1) continue;

        const x = gx * CELL;
        const y = gy * CELL;

        if (t === 0) {
          ctx.fillStyle = "rgba(255,255,255,.03)";
          ctx.fillRect(x, y, CELL, CELL);
          ctx.strokeStyle = "rgba(255,255,255,.06)";
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 6);
          ctx.lineTo(x + CELL - 6, y + CELL - 6);
          ctx.moveTo(x + CELL - 6, y + 6);
          ctx.lineTo(x + 6, y + CELL - 6);
          ctx.stroke();
        } else {
          const c = t === 2 ? "rgba(255,120,120,.10)" : t === 3 ? "rgba(170,160,255,.10)" : "rgba(140,255,245,.10)";
          const e = t === 2 ? "rgba(255,120,120,.22)" : t === 3 ? "rgba(170,160,255,.22)" : "rgba(140,255,245,.22)";
          ctx.fillStyle = c;
          ctx.fillRect(x, y, CELL, CELL);
          ctx.strokeStyle = e;
          ctx.strokeRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3);
        }
      }
    }
    ctx.restore();
  }

  function drawGrid() {
    ctx.save();
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= GRID_W; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL + 0.5, 0);
      ctx.lineTo(x * CELL + 0.5, GRID_H * CELL);
      ctx.stroke();
    }
    for (let y = 0; y <= GRID_H; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL + 0.5);
      ctx.lineTo(GRID_W * CELL, y * CELL + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPath() {
    // タイル
    ctx.save();
    for (let gy = 0; gy < GRID_H; gy++) {
      for (let gx = 0; gx < GRID_W; gx++) {
        if (!isPathCell(gx, gy)) continue;
        ctx.fillStyle = COLORS.pathFill;
        ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
      }
    }
    ctx.restore();

    // 線
    ctx.save();
    ctx.beginPath();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 18;
    ctx.strokeStyle = "rgba(255, 210, 90, .18)";
    ctx.moveTo(pathPx[0][0], pathPx[0][1]);
    for (let i = 1; i < pathPx.length; i++) ctx.lineTo(pathPx[i][0], pathPx[i][1]);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.pathEdge;
    ctx.stroke();
    ctx.restore();

    // 入口/出口
    ctx.save();
    ctx.fillStyle = "rgba(125,255,178,.25)";
    ctx.beginPath();
    ctx.arc(startPx[0], startPx[1], 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,91,91,.22)";
    ctx.beginPath();
    ctx.arc(goalPx[0], goalPx[1], 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHover() {
    if (!hoverCell) return;
    const { gx, gy } = hoverCell;

    const x = gx * CELL, y = gy * CELL;
    const t = towerAt(gx, gy);
    const ok = !t && canPlace(gx, gy);

    ctx.save();
    ctx.strokeStyle = ok ? "rgba(125,255,178,.35)" : "rgba(255,91,91,.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);

    // 射程プレビュー
    const preview = t || (mode === "build" ? { gx, gy, type: activeBuildType, level: 1, buff: buffForCell(gx, gy) } : null);
    if (preview) {
      const st = calcTowerStats(preview.type, preview.level, preview.buff);
      const [cx, cy] = toPxCenter(preview.gx, preview.gy);
      ctx.beginPath();
      ctx.arc(cx, cy, st.range * CELL, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,.10)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTowers() {
    for (const t of towers) {
      const def = TOWERS[t.type];
      const [tx, ty] = toPxCenter(t.gx, t.gy);

      ctx.save();

      // ベース
      ctx.fillStyle = "rgba(255,255,255,.04)";
      ctx.beginPath();
      ctx.arc(tx, ty, CELL * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, CELL * 0.34, 0, Math.PI * 2);
      ctx.stroke();

      // コア
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(tx, ty, CELL * 0.18, 0, Math.PI * 2);
      ctx.fill();

      // 選択枠
      if (selectedTower === t) {
        ctx.beginPath();
        ctx.arc(tx, ty, CELL * 0.42, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,.20)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Lv
      ctx.fillStyle = "rgba(255,255,255,.88)";
      ctx.font = "12px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(t.level), tx, ty + CELL * 0.32);

      // アイコン(雰囲気)
      ctx.font = "16px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(def.icon, tx, ty - CELL * 0.28);

      ctx.restore();
    }
  }

  function drawEnemies() {
    for (const e of enemies) {
      const base = ENEMIES[e.type];
      const r = base.size;

      ctx.save();

      // 本体
      ctx.fillStyle = base.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();

      // シールドリング
      if (e.shieldHp > 0) {
        const sr = r + 4;
        const ratioS = clamp(e.shieldHp / 65, 0, 1);
        ctx.strokeStyle = `rgba(170,220,255,${0.15 + ratioS * 0.25})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, sr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 装甲リング
      if (e.armor > 0) {
        ctx.strokeStyle = "rgba(255,255,255,.18)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // スロー表示
      if (e.slowT > 0) {
        ctx.strokeStyle = "rgba(140,255,245,.28)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // HPバー
      const w = 34, h = 6;
      const x = e.x - w / 2, y = e.y - r - 14;
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.fillRect(x, y, w, h);

      const ratio = clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = "rgba(125,255,178,.82)";
      ctx.fillRect(x, y, w * ratio, h);

      // 名前(ボスだけ)
      if (e.type === "boss") {
        ctx.fillStyle = "rgba(255,255,255,.85)";
        ctx.font = "12px system-ui, -apple-system, Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText("BOSS", e.x, y - 2);
      }

      ctx.restore();
    }
  }

  function drawProjectiles() {
    for (const p of projectiles) {
      if (p.kind === "zap") {
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.tx, p.ty);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      ctx.save();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawOverlay() {
    if (lives > 0) return;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.42)";
    ctx.fillRect(0, 0, GRID_W * CELL, GRID_H * CELL);
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.font = "28px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GAME OVER", (GRID_W * CELL) / 2, (GRID_H * CELL) / 2 - 10);
    ctx.font = "14px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText("新規でやり直し", (GRID_W * CELL) / 2, (GRID_H * CELL) / 2 + 20);
    ctx.restore();
  }

  function draw() {
    // 透明キャンバスをやめて、毎フレーム必ず背景を塗る
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, 0, GRID_H * CELL);
    g.addColorStop(0, "rgb(10,12,20)");
    g.addColorStop(1, "rgb(6,8,14)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GRID_W * CELL, GRID_H * CELL);
    ctx.restore();

    drawBuildMap();
    drawPath();
    drawGrid();
    drawHover();
    drawTowers();
    drawProjectiles();
    drawEnemies();
    drawParticles();
    drawOverlay();
  }

  function loop(ts) {
    fitCanvas();

    const t = ts / 1000;
    const dt = lastTs ? Math.min(0.05, t - lastTs) : 0;
    lastTs = t;

    if (dt > 0) update(dt);
    draw();

    requestAnimationFrame(loop);
  }

  function init() {
    rebuildShop();
    genBuildMap();
    updateInspector();
    syncUI();
    requestAnimationFrame(loop);
    window.addEventListener("resize", fitCanvas);
    fitCanvas();
  }

  init();
})();