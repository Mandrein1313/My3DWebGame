(() => {
  const container = document.getElementById("game-container");
  const hpVal = document.getElementById("hp-val");
  const hpBarFill = document.getElementById("hp-bar-fill");
  const scoreVal = document.getElementById("score-val");
  const waveVal = document.getElementById("wave-val");
  const ammoVal = document.getElementById("ammo-val");
  const maxAmmoVal = document.getElementById("max-ammo-val");
  const vehicleVal = document.getElementById("vehicle-val");
  const vehicleBtn = document.getElementById("vehicle-btn");
  const vehiclePrompt = document.getElementById("vehicle-prompt");
  const vehiclePromptText = document.getElementById("vehicle-prompt-text");
  const encounterBanner = document.getElementById("encounter-banner");
  const woodVal = document.getElementById("wood-val");
  const stoneVal = document.getElementById("stone-val");
  const fishVal = document.getElementById("fish-val");
  const essenceVal = document.getElementById("essence-val");
  const cWood = document.getElementById("c-wood");
  const cStone = document.getElementById("c-stone");
  const cFish = document.getElementById("c-fish");
  const cEssence = document.getElementById("c-essence");
  const craftOverlay = document.getElementById("craft-overlay");
  const craftToggleBtn = document.getElementById("craft-toggle-btn");
  const craftCloseBtn = document.getElementById("craft-close-btn");
  const craftMsg = document.getElementById("craft-msg");
  const gatherHint = document.getElementById("gather-hint");
  const gatherBtn = document.getElementById("gather-btn");
  const soundToggleBtn = document.getElementById("sound-toggle-btn");
  const startOverlay = document.getElementById("start-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const finalScore = document.getElementById("final-score");
  const finalWave = document.getElementById("final-wave");
  const startBtn = document.getElementById("start-btn");
  const restartBtn = document.getElementById("restart-btn");
  const lockLandscapeBtn = document.getElementById("lock-landscape-btn");
  const joyZone = document.getElementById("joystick-zone");
  const joyKnob = document.getElementById("joystick-knob");
  const fireLeftBtn = document.getElementById("fire-left-btn");
  const fireRightBtn = document.getElementById("fire-right-btn");
  const reloadBtn = document.getElementById("reload-btn");
  const weaponBtn = document.getElementById("weapon-btn");
  const weaponVal = document.getElementById("weapon-val");

  if (typeof THREE === "undefined") {
    alert("ไม่สามารถโหลด Three.js ได้ กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่อีกครั้ง");
    return;
  }

  // ===== ระบบเสียง MP3 + fallback สังเคราะห์ =====
  let audioCtx = null;
  let soundEnabled = true;
  const sfxCache = {};
  const SFX = {
    gun: "sfx/gun.mp3",
    gun1: "sfx/gun1.mp3",
    gun2: "sfx/gun2.mp3",
    ghost: "sfx/ghost.mp3",
    krasue: "sfx/krasue.mp3",
    boss: "sfx/boss.mp3",
    craft: "sfx/craft.mp3",
    hit: "sfx/hit.mp3",
    bark: "sfx/bark.mp3",
    bark2: "sfx/bark2.mp3",
    wolf: "sfx/wolf.mp3",
    wolf2: "sfx/wolf2.mp3",
    dog_spotted: "sfx/dog_spotted.mp3",
    werewolf: "sfx/werewolf.mp3",
    krahang: "sfx/krahang.mp3",
    tractor: "sfx/tractor.mp3",
    gather: "sfx/gather.mp3",
    wave: "sfx/wave.mp3"
  };

  // เสียงรถไถแบบ loop ตอนขับ
  let tractorAudio = null;
  function startTractorEngine() {
    if (!soundEnabled) return;
    try {
      if (!tractorAudio) {
        tractorAudio = new Audio(SFX.tractor);
        tractorAudio.loop = true;
        tractorAudio.volume = 0.45;
      }
      tractorAudio.currentTime = 0;
      const p = tractorAudio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }
  function stopTractorEngine() {
    try {
      if (tractorAudio) {
        tractorAudio.pause();
        tractorAudio.currentTime = 0;
      }
    } catch (_) {}
  }


  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  }

  function playMp3(name, volume = 0.55) {
    if (!soundEnabled) return false;
    try {
      const src = SFX[name];
      if (!src) return false;
      // โคลนเล่นซ้อนได้
      const a = new Audio(src);
      a.volume = Math.min(1, volume);
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  function playTone(freqStart, freqEnd, dur, type = "triangle", vol = 0.14) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  const gunPool = { gun1: [], gun2: [], gun: [] };
  let gunPoolIdx = 0;
  function playGunshot() {
    if (!soundEnabled) return;
    const key = currentWeapon === "shotgun" ? "gun2" : "gun1";
    const src = SFX[key] || SFX.gun;
    if (!src) return;
    try {
      const pool = gunPool[key] || gunPool.gun;
      let a = pool[gunPoolIdx % 4];
      if (!a) {
        a = new Audio(src);
        a.preload = "auto";
        pool[gunPoolIdx % 4] = a;
      }
      gunPoolIdx++;
      if (!a.paused && a.currentTime > 0.04) {
        const clone = a.cloneNode(true);
        clone.volume = currentWeapon === "shotgun" ? 0.72 : 0.62;
        clone.play().catch(() => {});
      } else {
        a.currentTime = 0;
        a.volume = currentWeapon === "shotgun" ? 0.72 : 0.62;
        a.play().catch(() => {});
      }
    } catch (_) {}
  }

  function playReloadSound() { playTone(420, 620, 0.12, "square", 0.07); }
  function playHitSound() { if (playMp3("hit", 0.5)) return; playTone(280, 90, 0.12, "sawtooth", 0.14); }
  function playGatherSound() { if (playMp3("gather", 0.45)) return; playTone(300, 520, 0.12, "triangle", 0.14); }
  function playCraftSound() { if (playMp3("craft", 0.5)) return; playTone(440, 880, 0.18, "triangle", 0.16); }
  function playEngineSound() {
    // ใช้ตอนขับรถไถ (pulse) — เสียงหลักเป็น loop แล้ว
    if (playMp3("tractor", 0.25)) return;
    playTone(72, 58, 0.12, "sawtooth", 0.05);
  }
  function playDogBark() {
    // ใช้เสียงหมาจากไฟล์ที่ตัดนอยส์แล้ว (สุ่ม 2 คลิป)
    const which = Math.random() < 0.55 ? "wolf" : "wolf2";
    if (playMp3(which, 0.72)) return;
    if (playMp3("bark", 0.72)) return;
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    [0, 0.16, 0.34].forEach((delay, i) => {
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      osc.type = "square";
      const f0 = 320 + i * 40;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.12);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11 - i * 0.02, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.15);
    });
  }

  function playGhostHowl() {
    // เสียงกระสือจากไฟล์ผู้ใช้
    if (playMp3("krasue", 0.6)) return;
    if (playMp3("ghost", 0.55)) return;
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.8);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.9);
  }

  function playBossSound() {
    if (playMp3("boss", 0.7)) return;
    playGhostHowl();
    playTone(90, 40, 0.5, "sawtooth", 0.2);
  }

  function playSpottedDogBark() {
    if (playMp3("dog_spotted", 0.8)) return;
    playDogBark();
  }

  function playWerewolfRoar() {
    if (playMp3("werewolf", 0.85)) return;
    if (playMp3("boss", 0.7)) return;
    playGhostHowl();
    playTone(70, 35, 0.6, "sawtooth", 0.22);
  }

  function playKrahangSound() {
    if (playMp3("krahang", 0.65)) return;
    playGhostHowl();
  }

  function playWaveSound() {
    if (playMp3("wave", 0.55)) return;
    playTone(300, 600, 0.25, "square", 0.12);
  }

  function playKrasueLaugh(intensity = 1) {
    if (playMp3("krasue", Math.min(0.85, 0.4 + intensity * 0.35))) return;
    if (playMp3("ghost", Math.min(0.7, 0.35 + intensity * 0.3))) return;
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const baseVol = Math.min(0.22, 0.08 + intensity * 0.12);
    [680, 610, 560, 490].forEach((f, idx) => {
      const start = now + idx * 0.15;
      const osc = audioCtx.createOscillator();
      osc.type = "sawtooth"; osc.frequency.setValueAtTime(f, start); osc.frequency.exponentialRampToValueAtTime(f * 0.78, start + 0.12);
      const lfo = audioCtx.createOscillator(); const lfoGain = audioCtx.createGain();
      lfo.frequency.setValueAtTime(14, start); lfoGain.gain.setValueAtTime(24, start);
      lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
      const filter = audioCtx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.setValueAtTime(1250, start); filter.Q.setValueAtTime(2.6, start);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.001, start); gain.gain.linearRampToValueAtTime(baseVol, start + 0.025); gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
      osc.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
      osc.start(start); lfo.start(start); osc.stop(start + 0.14); lfo.stop(start + 0.14);
    });
  }

  function playKrasueScream(volume = 0.24) {
    if (playMp3("krasue", Math.min(0.9, volume + 0.35))) return;
    if (playMp3("ghost", Math.min(0.8, volume + 0.3))) return;
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc1 = audioCtx.createOscillator(); const osc2 = audioCtx.createOscillator();
    osc1.type = "sawtooth"; osc1.frequency.setValueAtTime(980, now); osc1.frequency.exponentialRampToValueAtTime(340, now + 0.55);
    osc2.type = "triangle"; osc2.frequency.setValueAtTime(1480, now); osc2.frequency.exponentialRampToValueAtTime(420, now + 0.5);
    const filter = audioCtx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.setValueAtTime(1100, now); filter.Q.setValueAtTime(1.8, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now); gain.gain.linearRampToValueAtTime(volume, now + 0.04); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc1.connect(filter); osc2.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    osc1.start(now); osc2.start(now); osc1.stop(now + 0.6); osc2.stop(now + 0.6);
  }

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.textContent = soundEnabled ? "เสียง: เปิด" : "เสียง: ปิด";
    if (!soundEnabled) stopTractorEngine();
    else if (riding === "tractor") startTractorEngine();
  });

  async function requestLandscapeFullscreen() {
    try {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen && !document.fullscreenElement) await docEl.requestFullscreen();
      else if (docEl.webkitRequestFullscreen && !document.webkitFullscreenElement) await docEl.webkitRequestFullscreen();
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape");
    } catch (_) {}
  }
  lockLandscapeBtn.addEventListener("click", requestLandscapeFullscreen);

  // ===== ฉากท้องฟ้ากลางคืน + ทุ่งหญ้า + ทางดิน =====
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x162535, 0.009);
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 320);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 4; skyCanvas.height = 256;
  const sctx = skyCanvas.getContext("2d");
  const grad = sctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#050b16"); grad.addColorStop(0.35, "#0d1b2d");
  grad.addColorStop(0.62, "#24384c"); grad.addColorStop(0.85, "#3a5064"); grad.addColorStop(1.0, "#0e1f1c");
  sctx.fillStyle = grad; sctx.fillRect(0, 0, 4, 256);
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(120, 24, 16),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyCanvas), side: THREE.BackSide, fog: false })
  ));

  const starCount = 1100, starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() < 0.45 ? (Math.random() - 0.5) * 0.9 : (Math.random() - 0.5) * Math.PI * 2;
    const phi = 0.08 + Math.pow(Math.random(), 0.7) * 1.15;
    starPos[i * 3] = Math.sin(theta) * Math.cos(phi) * 95;
    starPos[i * 3 + 1] = Math.sin(phi) * 95;
    starPos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * 95;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xe6f2ff, size: 0.75, transparent: true, opacity: 0.9, fog: false });
  scene.add(new THREE.Points(starGeo, starMat));

  scene.add(new THREE.HemisphereLight(0x88b4d8, 0x0e2a1e, 0.82));
  const moonLight = new THREE.DirectionalLight(0xbbe1ff, 0.65);
  moonLight.position.set(14, 24, 16);
  scene.add(moonLight);

  const ARENA_HALF = 95;
  const groundCanvas = document.createElement("canvas");
  groundCanvas.width = 512; groundCanvas.height = 512;
  const gctx = groundCanvas.getContext("2d");
  const gGrad = gctx.createRadialGradient(256, 256, 18, 256, 256, 280);
  gGrad.addColorStop(0, "#236240"); gGrad.addColorStop(0.55, "#113826"); gGrad.addColorStop(1, "#071711");
  gctx.fillStyle = gGrad; gctx.fillRect(0, 0, 512, 512);
  // ถนนดินตัดผ่านทุ่ง
  gctx.fillStyle = "rgba(92, 68, 45, 0.55)";
  gctx.fillRect(228, 0, 56, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, h = 4 + Math.random() * 8;
    gctx.strokeStyle = Math.random() > 0.45 ? "rgba(56, 152, 98, 0.3)" : "rgba(10, 32, 20, 0.42)";
    gctx.beginPath(); gctx.moveTo(x, y); gctx.lineTo(x + (Math.random() - 0.5) * 4, y - h); gctx.stroke();
  }
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF * 2.5, ARENA_HALF * 2.5),
    new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(groundCanvas) })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // กอหญ้าพริ้วลม
  const bladeCanvas = document.createElement("canvas");
  bladeCanvas.width = 64; bladeCanvas.height = 64;
  const bctx = bladeCanvas.getContext("2d");
  for (let i = 0; i < 9; i++) {
    const bx = 6 + i * 6 + (Math.random() - 0.5) * 3, tipX = bx + (Math.random() - 0.5) * 14, tipY = 6 + Math.random() * 20;
    const bg = bctx.createLinearGradient(0, 64, 0, tipY);
    bg.addColorStop(0, "#0b2b1d"); bg.addColorStop(0.55, "#1f6b47"); bg.addColorStop(1, "#44a871");
    bctx.strokeStyle = bg; bctx.lineWidth = 3;
    bctx.beginPath(); bctx.moveTo(bx, 64); bctx.quadraticCurveTo(bx + (tipX - bx) * 0.4, 38, tipX, tipY); bctx.stroke();
  }
  const grassMat = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(bladeCanvas), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
  const grassGeo = new THREE.PlaneGeometry(1.7, 1.05);
  const grassTufts = [];
  for (let i = 0; i < 200; i++) {
    const tuft = new THREE.Mesh(grassGeo, grassMat);
    tuft.position.set((Math.random() - 0.5) * ARENA_HALF * 1.9, 0.46, (Math.random() - 0.5) * ARENA_HALF * 1.9);
    tuft.rotation.y = Math.random() * Math.PI;
    const s = 0.75 + Math.random() * 0.75;
    tuft.scale.set(s, s, s);
    tuft.userData.phase = Math.random() * Math.PI * 2;
    scene.add(tuft); grassTufts.push(tuft);
  }

  // ต้นไม้เงาดำขอบสนาม
  function createSilhouetteTree(scale = 1) {
    const tree = new THREE.Group();
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x050a0e });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 3.2, 7), darkMat);
    trunk.position.y = 1.6; tree.add(trunk);
    [[0, 3.6, 0, 1.9], [-1.3, 3.1, 0.3, 1.4], [1.25, 3.2, -0.2, 1.45], [0.3, 4.7, 0.2, 1.55], [0, 5.4, 0, 1.1]].forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), darkMat);
      puff.position.set(px, py, pz); puff.scale.set(1.1, 0.85, 1.0); tree.add(puff);
    });
    tree.scale.setScalar(scale); return tree;
  }
  for (let i = 0; i < 56; i++) {
    const angle = (i / 56) * Math.PI * 2, dist = 70 + (i % 5) * 6.5;
    const tree = createSilhouetteTree(0.95 + (i % 3) * 0.45);
    tree.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    tree.rotation.y = Math.random() * Math.PI * 2;
    scene.add(tree);
  }
  // ต้นไม้เงาเพิ่มกลางทุ่งรอบนอก
  for (let i = 0; i < 24; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 35 + Math.random() * 40;
    const tree = createSilhouetteTree(0.7 + Math.random() * 0.6);
    tree.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    tree.rotation.y = Math.random() * Math.PI * 2;
    scene.add(tree);
  }

  // ต้นตาล (ต้นปาล์ม/ตาลสูงในทุ่ง)
  function createPalmTree(scale = 1) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 6.2, 8), trunkMat);
    trunk.position.y = 3.1;
    g.add(trunk);
    // รอยปล้องลำต้น
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.28 + i * 0.01, 0.04, 6, 10),
        new THREE.MeshLambertMaterial({ color: 0x4a2f18 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.2 + i * 0.85;
      g.add(ring);
    }
    const frondMat = new THREE.MeshLambertMaterial({ color: 0x166534, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.2), frondMat);
      frond.position.set(Math.cos(ang) * 0.35, 6.0, Math.sin(ang) * 0.35);
      frond.rotation.order = "YXZ";
      frond.rotation.y = ang;
      frond.rotation.x = -0.85 + (i % 2) * 0.15;
      g.add(frond);
    }
    // ผลตาล
    const fruitMat = new THREE.MeshLambertMaterial({ color: 0x854d0e });
    for (let i = 0; i < 3; i++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), fruitMat);
      const a = (i / 3) * Math.PI * 2;
      fruit.position.set(Math.cos(a) * 0.4, 5.5, Math.sin(a) * 0.4);
      g.add(fruit);
    }
    g.scale.setScalar(scale);
    return g;
  }
  for (let i = 0; i < 55; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 10 + Math.random() * (ARENA_HALF - 14);
    const palm = createPalmTree(0.85 + Math.random() * 0.65);
    palm.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    palm.rotation.y = Math.random() * Math.PI * 2;
    scene.add(palm);
  }

  // ===== น้ำขอบแมพ + หนองน้ำ + เถียงนา =====
  const waterMat = new THREE.MeshLambertMaterial({
    color: 0x1d4f6e, transparent: true, opacity: 0.82
  });
  const waterDeepMat = new THREE.MeshLambertMaterial({
    color: 0x0c2a3d, transparent: true, opacity: 0.9
  });

  // น้ำล้อมรอบขอบแมพ (วงแหวนนอกสนาม)
  const rimInner = ARENA_HALF - 2;
  const rimOuter = ARENA_HALF + 28;
  const waterRing = new THREE.Mesh(
    new THREE.RingGeometry(rimInner, rimOuter, 64),
    waterDeepMat
  );
  waterRing.rotation.x = -Math.PI / 2;
  waterRing.position.y = -0.08;
  scene.add(waterRing);
  // แผ่นน้ำใหญ่ด้านล่างกันเห็นรู
  const waterBed = new THREE.Mesh(
    new THREE.PlaneGeometry(rimOuter * 2.2, rimOuter * 2.2),
    waterDeepMat
  );
  waterBed.rotation.x = -Math.PI / 2;
  waterBed.position.y = -0.15;
  scene.add(waterBed);

  // หนองน้ำในทุ่ง (จุดจับปลา)
  const ponds = [];
  function createPond(x, z, radius = 6) {
    const g = new THREE.Group();
    const water = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.04;
    // ตลิ่งรอบหนอง
    const bank = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.92, radius * 1.18, 24),
      new THREE.MeshLambertMaterial({ color: 0x3f2a14 })
    );
    bank.rotation.x = -Math.PI / 2;
    bank.position.y = 0.05;
    // กกอ้อริมน้ำ
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.2;
      const reed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.06, 1.4 + Math.random() * 0.8, 5),
        new THREE.MeshLambertMaterial({ color: 0x4d7c0f })
      );
      reed.position.set(Math.cos(ang) * (radius * 0.95), 0.7, Math.sin(ang) * (radius * 0.95));
      g.add(reed);
    }
    g.add(water, bank);
    g.position.set(x, 0, z);
    scene.add(g);
    ponds.push({ mesh: g, x, z, radius: radius * 0.95 });
  }
  createPond(32, -28, 7.5);
  createPond(-38, 22, 6.5);
  createPond(18, 40, 5.5);
  createPond(-25, -42, 8);
  createPond(50, 10, 6);

  // เถียงนาใหญ่ (เข้าไปนั่ง/นอน ก่อไฟได้)
  function createFieldHut(scale = 1) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const thatchMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x854d0e });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x92400e, transparent: true, opacity: 0.92 });
    // เสา 6 ต้น โครงใหญ่
    [[-2.2, -1.8], [2.2, -1.8], [-2.2, 1.8], [2.2, 1.8], [0, -1.8], [0, 1.8]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 6), postMat);
      post.position.set(px, 1.6, pz);
      g.add(post);
    });
    // พื้นยกกว้าง
    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.14, 4.2), floorMat);
    floor.position.y = 1.55;
    g.add(floor);
    // ผนังด้านข้าง (เปิดด้านหน้า)
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 4.0), wallMat);
    wallL.position.set(-2.35, 2.35, 0);
    const wallR = wallL.clone(); wallR.position.x = 2.35;
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.6, 0.12), wallMat);
    wallB.position.set(0, 2.35, -2.0);
    g.add(wallL, wallR, wallB);
    // หลังคามุงจากใหญ่
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.8, 4), thatchMat);
    roof.position.y = 4.0;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
    // บันได
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.55), floorMat);
      step.position.set(0, 0.45 + s * 0.4, 2.4 - s * 0.35);
      g.add(step);
    }
    // เสื่อ / ที่นอน
    const matMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
    const mat1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 2.0), matMat);
    mat1.position.set(-1.2, 1.65, -0.3);
    const mat2 = mat1.clone(); mat2.position.x = 1.2;
    g.add(mat1, mat2);
    // จุดกองไฟกลางเถียง
    const firePit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.5, 0.2, 8),
      new THREE.MeshLambertMaterial({ color: 0x44403c })
    );
    firePit.position.set(0, 1.65, 0.6);
    g.add(firePit);
    g.scale.setScalar(scale);
    return g;
  }
  const hutSpots = [
    [18, 22], [-22, 24]
  ];
  const fieldHuts = [];
  hutSpots.forEach(([hx, hz], i) => {
    const hut = createFieldHut(1.15 + (i % 3) * 0.08);
    hut.position.set(hx, 0, hz);
    hut.rotation.y = (i % 4) * (Math.PI / 2) * 0.15;
    scene.add(hut);
    fieldHuts.push({ mesh: hut, x: hx, z: hz, hasFire: false, fireMesh: null });

    // นาข้าวรอบเถียงนา
    const paddyMat = new THREE.MeshLambertMaterial({ color: 0x3f7a28 });
    const paddy = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), paddyMat);
    paddy.rotation.x = -Math.PI / 2;
    paddy.position.set(hx, 0.03, hz);
    scene.add(paddy);
    const ridgeMat = new THREE.MeshLambertMaterial({ color: 0x2a5218 });
    for (let r = -5; r <= 5; r++) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(15, 0.08, 0.22), ridgeMat);
      ridge.position.set(hx, 0.07, hz + r * 1.05);
      scene.add(ridge);
    }
    const riceMat = new THREE.MeshLambertMaterial({ color: 0x65a30d });
    for (let n = 0; n < 36; n++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55 + Math.random() * 0.35, 4), riceMat);
      stalk.position.set(hx + (Math.random() - 0.5) * 14, 0.35, hz + (Math.random() - 0.5) * 10);
      scene.add(stalk);
    }
  });

  // ===== สวนยางพารา =====
  function createRubberTree(scale = 1) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4030 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 5.5, 8), trunkMat);
    trunk.position.y = 2.75;
    g.add(trunk);
    // เรือนยอดแคบแบบยาง
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x2f6b2f });
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.85 - i * 0.08, 8, 8), leafMat);
      puff.position.set((Math.random() - 0.5) * 0.6, 5.2 + i * 0.35, (Math.random() - 0.5) * 0.6);
      g.add(puff);
    }
    // รอยกรีดยาง + ถ้วยรองน้ำยาง
    const scar = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.55, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x1c1917 })
    );
    scar.position.set(0.22, 1.6, 0);
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.1, 0.18, 8),
      new THREE.MeshLambertMaterial({ color: 0xd6d3d1 })
    );
    cup.position.set(0.32, 1.25, 0);
    const latex = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xf5f5f4 })
    );
    latex.position.set(0.32, 1.32, 0);
    g.add(scar, cup, latex);
    g.scale.setScalar(scale);
    return g;
  }
  // ปลูกเป็นแถวๆ โซนตะวันตกของแมพ
  const rubberNodes = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 8; col++) {
      const rx = -62 + col * 4.2 + (row % 2) * 1.2;
      const rz = -18 + row * 5.5;
      const tree = createRubberTree(0.9 + Math.random() * 0.25);
      tree.position.set(rx, 0, rz);
      tree.rotation.y = Math.random() * 0.4;
      scene.add(tree);
      rubberNodes.push({ mesh: tree, x: rx, z: rz, active: true, respawn: 0 });
    }
  }

  // ===== พาหนะ 1: รถไถเดินตามพร้อมพ่วงไม้ =====
  function createTractorMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.6), new THREE.MeshLambertMaterial({ color: 0x2563eb }));
    body.position.set(0, 0.85, -0.8);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.75), new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
    engine.position.set(0, 1.05, -1.75);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const wheels = [];
    [[-0.78, 0.55, -1.1], [0.78, 0.55, -1.1]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), wheelMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, wy, wz);
      g.add(w); wheels.push(w);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 1.9), new THREE.MeshLambertMaterial({ color: 0x475569 }));
    beam.position.set(0, 0.52, 0.35);
    const trailerBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.22, 2.4), new THREE.MeshLambertMaterial({ color: 0x92400e }));
    trailerBase.position.set(0, 0.62, 2.05);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 2.4), new THREE.MeshLambertMaterial({ color: 0xb45309 }));
    sideL.position.set(-0.78, 1.0, 2.05);
    const sideR = sideL.clone(); sideR.position.x = 0.78;
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.65, 0.14), new THREE.MeshLambertMaterial({ color: 0xb45309 }));
    backBoard.position.set(0, 1.0, 3.2);
    const headlight = new THREE.PointLight(0xfef08a, 2.4, 18);
    headlight.position.set(0, 1.2, -2.4);
    g.add(body, engine, beam, trailerBase, sideL, sideR, backBoard, headlight);
    g.userData = { wheels };
    return g;
  }

  // ===== พาหนะ 2: ควาย (ขี่ได้/ขับได้) =====
  function createBuffaloMesh() {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x3f3f46 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 2.15), mat);
    body.position.set(0, 1.05, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.9), mat);
    head.position.set(0, 1.28, -1.35);
    const hornMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const hornL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.72, 6), hornMat);
    hornL.rotation.z = 1.15; hornL.position.set(-0.55, 1.72, -1.25);
    const hornR = hornL.clone(); hornR.rotation.z = -1.15; hornR.position.x = 0.55;
    const legs = [];
    [[-0.42, 0.45, -0.75], [0.42, 0.45, -0.75], [-0.42, 0.45, 0.75], [0.42, 0.45, 0.75]].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.9, 0.26), mat);
      leg.position.set(lx, ly, lz); g.add(leg); legs.push(leg);
    });
    g.add(body, head, hornL, hornR);
    g.userData = { legs };
    return g;
  }

  // ===== สัตว์ประกอบฉาก: หมาใน =====
  function createJackalMesh(coatColor = 0xb47b44) {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: coatColor });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.95), mat);
    body.position.y = 0.52;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.42), mat);
    head.position.set(0, 0.68, -0.58);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.55), mat);
    tail.position.set(0, 0.6, 0.68);
    const legs = [];
    [[-0.16, 0.22, -0.32], [0.16, 0.22, -0.32], [-0.16, 0.22, 0.32], [0.16, 0.22, 0.32]].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.45, 0.11), mat);
      leg.position.set(lx, ly, lz); g.add(leg); legs.push(leg);
    });
    g.add(body, head, tail);
    g.userData = { legs };
    return g;
  }

  // ===== หมาด่างธรรมดา (ศัตรู) =====
  function createSpottedDogMesh() {
    const g = new THREE.Group();
    const base = new THREE.MeshLambertMaterial({ color: 0xf5f0e6 });
    const spot = new THREE.MeshLambertMaterial({ color: 0x3f3f46 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.9), base);
    body.position.y = 0.5;
    // ด่าง
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.28), spot);
    s1.position.set(-0.12, 0.55, -0.1);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.22), spot);
    s2.position.set(0.14, 0.52, 0.2);
    const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), spot);
    s3.position.set(0.05, 0.62, -0.35);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.38), base);
    head.position.set(0, 0.68, -0.55);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.08), spot);
    earL.position.set(-0.12, 0.86, -0.5);
    const earR = earL.clone(); earR.position.x = 0.12;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.18), new THREE.MeshLambertMaterial({ color: 0xe7e5e4 }));
    snout.position.set(0, 0.62, -0.78);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.45), base);
    tail.position.set(0, 0.58, 0.62);
    const legs = [];
    [[-0.16, 0.2, -0.28], [0.16, 0.2, -0.28], [-0.16, 0.2, 0.28], [0.16, 0.2, 0.28]].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), spot);
      leg.position.set(lx, ly, lz); g.add(leg); legs.push(leg);
    });
    g.add(body, s1, s2, s3, head, earL, earR, snout, tail);
    g.userData = { legs };
    return g;
  }

  // ===== บอสมนุษย์หมาป่า =====
  function createWerewolfBossMesh() {
    const g = new THREE.Group();
    const fur = new THREE.MeshLambertMaterial({ color: 0x57534e });
    const dark = new THREE.MeshLambertMaterial({ color: 0x292524 });
    const skin = new THREE.MeshLambertMaterial({ color: 0xa8a29e });
    // ขา
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.95, 0.4), fur);
    legL.position.set(-0.28, 0.48, 0);
    const legR = legL.clone(); legR.position.x = 0.28;
    // ลำตัว
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 0.65), fur);
    torso.position.y = 1.35;
    // ไหล่ใหญ่
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 0.7), dark);
    shoulder.position.y = 1.85;
    // แขน
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.32), fur);
    armL.position.set(-0.78, 1.25, 0.1);
    const armR = armL.clone(); armR.position.x = 0.78;
    // กรงเล็บ
    const clawL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.45), dark);
    clawL.position.set(-0.78, 0.72, 0.28);
    const clawR = clawL.clone(); clawR.position.x = 0.78;
    // หัวหมาป่า
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.75), fur);
    head.position.set(0, 2.35, 0.1);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 0.55), skin);
    snout.position.set(0, 2.2, -0.45);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.35, 0.12), dark);
    earL.position.set(-0.28, 2.7, 0.05);
    const earR = earL.clone(); earR.position.x = 0.28;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    eyeL.position.set(-0.18, 2.42, -0.32);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.18;
    // หาง
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.9), dark);
    tail.position.set(0, 1.2, 0.75);
    tail.rotation.x = 0.4;
    const glow = new THREE.PointLight(0xf59e0b, 2.2, 16);
    glow.position.set(0, 2.2, 0);
    g.add(legL, legR, torso, shoulder, armL, armR, clawL, clawR, head, snout, earL, earR, eyeL, eyeR, tail, glow);
    g.userData = { eyeL, eyeR, glow, phase: Math.random() * Math.PI * 2 };
    g.scale.setScalar(1.35);
    return g;
  }

  const tractor = createTractorMesh();
  tractor.position.set(4.5, 0, 2.5);
  scene.add(tractor);

  const buffalo = createBuffaloMesh();
  buffalo.position.set(-7.5, 0, -4.5);
  scene.add(buffalo);

  const jackals = [];
  for (let i = 0; i < 5; i++) {
    const coatColors = [0xb47b44, 0x8c5a2b, 0xf8fafc, 0x57534e, 0xc28e5c];
    const jMesh = createJackalMesh(coatColors[i % coatColors.length]);
    const ang = (i / 5) * Math.PI * 2;
    jMesh.position.set(Math.cos(ang) * 14, 0, Math.sin(ang) * 14);
    scene.add(jMesh);
    jackals.push({
      mesh: jMesh,
      vx: (Math.random() - 0.5) * 4,
      vz: (Math.random() - 0.5) * 4,
      phase: Math.random() * Math.PI * 2,
      barkCooldown: 4 + Math.random() * 6
    });
  }

  // ===== ทรัพยากร & ของคราฟ =====
  const resourceNodes = [];
  function spawnResourceNodes() {
    resourceNodes.forEach(n => scene.remove(n.mesh));
    resourceNodes.length = 0;
    for (let i = 0; i < 36; i++) {
      const isWood = i % 2 === 0, g = new THREE.Group();
      if (isWood) {
        const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.2, 0.45), new THREE.MeshLambertMaterial({ color: 0x7c4a21 }));
        trunk.position.y = 0.6;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.1), new THREE.MeshLambertMaterial({ color: 0x22c55e }));
        crown.position.y = 1.45;
        g.add(trunk, crown);
      } else {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
        rock.position.y = 0.55; g.add(rock);
      }
      const angle = (i / 36) * Math.PI * 2 + Math.random() * 0.3, dist = 8 + Math.random() * 45;
      g.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
      scene.add(g);
      resourceNodes.push({ type: isWood ? "wood" : "stone", mesh: g, active: true, respawn: 0 });
    }
  }

  const campfires = [], walls = [], houses = [], workbenches = [];

  function placeInFront(dist = 2.6) {
    return {
      x: player.position.x - Math.sin(yaw) * dist,
      z: player.position.z - Math.cos(yaw) * dist
    };
  }

  function placeCampfire() {
    const g = new THREE.Group();
    const log1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.2), new THREE.MeshLambertMaterial({ color: 0x6b3e1b }));
    log1.position.y = 0.1; log1.rotation.y = 0.5;
    const log2 = log1.clone(); log2.rotation.y = -0.5;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.y = 0.5;
    const light = new THREE.PointLight(0xff9b38, 2.5, 11); light.position.y = 0.9;
    g.add(log1, log2, flame, light);
    const p = placeInFront(2.2);
    g.position.set(p.x, 0, p.z);
    scene.add(g); campfires.push({ mesh: g, flame, life: 50 });
  }

  function placeWall() {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 0.45), new THREE.MeshLambertMaterial({ color: 0x92400e }));
    const p = placeInFront(2.6);
    wall.position.set(p.x, 0.68, p.z);
    wall.rotation.y = yaw; scene.add(wall); walls.push({ mesh: wall, hp: 120 });
  }

  function placeHouse() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 3.6), new THREE.MeshLambertMaterial({ color: 0xb45309 }));
    base.position.y = 1.1;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.4, 4), new THREE.MeshLambertMaterial({ color: 0x7c2d12 }));
    roof.position.y = 2.9; roof.rotation.y = Math.PI / 4;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.12), new THREE.MeshLambertMaterial({ color: 0x44403c }));
    door.position.set(0, 0.7, 1.82);
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.1), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    winL.position.set(-1.2, 1.35, 1.81);
    const winR = winL.clone(); winR.position.x = 1.2;
    const light = new THREE.PointLight(0xfde68a, 1.2, 10); light.position.set(0, 1.5, 0);
    g.add(base, roof, door, winL, winR, light);
    const p = placeInFront(5.5);
    g.position.set(p.x, 0, p.z);
    g.rotation.y = yaw;
    scene.add(g); houses.push({ mesh: g });
  }

  function placeWorkbench() {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.9), new THREE.MeshLambertMaterial({ color: 0xa16207 }));
    top.position.y = 0.95;
    const legMat = new THREE.MeshLambertMaterial({ color: 0x713f12 });
    [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), legMat);
      leg.position.set(x, 0.475, z); g.add(leg);
    });
    g.add(top);
    const p = placeInFront(2.4);
    g.position.set(p.x, 0, p.z);
    g.rotation.y = yaw;
    scene.add(g); workbenches.push({ mesh: g });
  }

  // ===== ผู้เล่น & กระสือ =====
  function createPlayerMesh() {
    const g = new THREE.Group();
    const legMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.3), legMat); leftLeg.position.set(-0.2, 0.32, 0);
    const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.2;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.9, 0.48), new THREE.MeshLambertMaterial({ color: 0x059669 })); torso.position.y = 1.05;
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d });
    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.65), skinMat); rightArm.position.set(0.5, 1.18, -0.25);
    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), skinMat); leftArm.position.set(-0.52, 1.05, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), skinMat); head.position.y = 1.8;
    // ใบหน้า (หันไปทาง -Z = ด้านหน้าตัวละคร)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), eyeWhite);
    eyeL.position.set(-0.11, 1.86, -0.28);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.11;
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), eyeMat);
    pupilL.position.set(-0.11, 1.86, -0.34);
    const pupilR = pupilL.clone(); pupilR.position.x = 0.11;
    const browMat = new THREE.MeshBasicMaterial({ color: 0x292524 });
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.04), browMat);
    browL.position.set(-0.11, 1.96, -0.3);
    const browR = browL.clone(); browR.position.x = 0.11;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.08), skinMat);
    nose.position.set(0, 1.78, -0.34);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.04), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
    mouth.position.set(0, 1.66, -0.32);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.2, 10), new THREE.MeshLambertMaterial({ color: 0x064e3b })); hat.position.y = 2.08;
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 1.15), new THREE.MeshLambertMaterial({ color: 0x334155 })); gun.position.set(0.5, 1.2, -0.78);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 })); muzzle.position.set(0.5, 1.2, -1.4); muzzle.visible = false;
    const lantern = new THREE.PointLight(0x88f5be, 1.8, 14); lantern.position.set(0, 1.8, -2.5);
    g.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, eyeL, eyeR, pupilL, pupilR, browL, browR, nose, mouth, hat, gun, muzzle, lantern);
    g.userData = { leftLeg, rightLeg, muzzle, gun, head };
    return g;
  }

  // ผีกะอ่าง (กระหัง) — ตัวบินมีปีกเหมือนกระด้ง
  function createKrahangMesh() {
    const g = new THREE.Group(), bobGroup = new THREE.Group();
    const skin = new THREE.MeshLambertMaterial({ color: 0xc4a484 });
    const dark = new THREE.MeshLambertMaterial({ color: 0x1c1917 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 1.1, 8), skin);
    body.position.y = 1.2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), skin);
    head.position.y = 1.95;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), dark);
    hair.position.y = 2.0;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    eyeL.position.set(-0.12, 2.0, 0.28);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.12;
    // ปีกกระด้งซ้าย-ขวา
    const wingMat = new THREE.MeshLambertMaterial({ color: 0x78716c, side: THREE.DoubleSide });
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.1), wingMat);
    wingL.position.set(-0.95, 1.45, 0); wingL.rotation.z = 0.35;
    const wingR = wingL.clone(); wingR.position.x = 0.95; wingR.rotation.z = -0.35;
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.22 })
    );
    glow.position.y = 1.4;
    const light = new THREE.PointLight(0xa78bfa, 1.4, 10); light.position.y = 1.5;
    bobGroup.add(body, head, hair, eyeL, eyeR, wingL, wingR, glow, light);
    g.add(bobGroup);
    g.userData = { bobGroup, wingL, wingR, glow, light, phase: Math.random() * Math.PI * 2, blinkSpeed: 1.4 + Math.random() };
    return g;
  }

  function createKrasueMesh(variant = "normal") {
    const g = new THREE.Group(), bobGroup = new THREE.Group();
    // วัสดุแยกชิ้น เพื่อสลับสีแดง/เขียวตอนกระพริบได้
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 1 });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35 });
    const strandMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.95 });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), new THREE.MeshLambertMaterial({ color: 0xe8d4c4 })); head.position.y = 1.65;
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.49, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat); hairTop.position.y = 1.68;
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 1.45, 8), hairMat); hairBack.position.set(0, 1.1, -0.25);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); eyeL.position.set(-0.16, 1.72, 0.41);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.16;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0x991b1b })); mouth.position.set(0, 1.48, 0.42);
    const organCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), glowMat); organCore.position.set(0, 1.0, 0);
    const strands = [];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.95, 6), strandMat.clone());
      strand.position.set(Math.cos(ang) * 0.14, 0.58, Math.sin(ang) * 0.14);
      strands.push(strand); bobGroup.add(strand);
    }
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 12), auraMat); aura.position.set(0, 0.95, 0);
    const ghostLight = new THREE.PointLight(0x22c55e, 2.4, 12); ghostLight.position.set(0, 1.1, 0);
    bobGroup.add(head, hairTop, hairBack, eyeL, eyeR, mouth, organCore, aura, ghostLight);
    g.add(bobGroup);
    g.userData = {
      bobGroup, strands, organCore, aura, ghostLight,
      phase: Math.random() * Math.PI * 2,
      blinkSpeed: 1.6 + Math.random() * 1.2
    };
    return g;
  }

  const player = createPlayerMesh();
  scene.add(player);

  // ===== ชาวบ้าน / ตัวคน NPC ใกล้เถียงนา =====
  function createVillagerMesh(shirtColor = 0x2563eb) {
    const g = new THREE.Group();
    const skin = new THREE.MeshLambertMaterial({ color: 0xe8b896 });
    const shirt = new THREE.MeshLambertMaterial({ color: shirtColor });
    const pants = new THREE.MeshLambertMaterial({ color: 0x1e3a5f });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.6, 0.26), pants); leftLeg.position.set(-0.16, 0.3, 0);
    const rightLeg = leftLeg.clone(); rightLeg.position.x = 0.16;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.75, 0.4), shirt); torso.position.y = 0.95;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), skin); armL.position.set(-0.46, 0.95, 0);
    const armR = armL.clone(); armR.position.x = 0.46;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), skin); head.position.y = 1.6;
    const eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeB = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), eyeW); eL.position.set(-0.09, 1.64, -0.24);
    const eR = eL.clone(); eR.position.x = 0.09;
    const pL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeB); pL.position.set(-0.09, 1.64, -0.29);
    const pR = pL.clone(); pR.position.x = 0.09;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.03), new THREE.MeshBasicMaterial({ color: 0x9f1239 }));
    mouth.position.set(0, 1.48, -0.26);
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.29, 10, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshLambertMaterial({ color: 0x1c1917 })
    );
    hair.position.y = 1.68;
    g.add(leftLeg, rightLeg, torso, armL, armR, head, eL, eR, pL, pR, mouth, hair);
    g.userData = { leftLeg, rightLeg, phase: Math.random() * Math.PI * 2 };
    return g;
  }
  const villagers = [];
  const villagerColors = [0x2563eb, 0xdc2626, 0xca8a04, 0x7c3aed, 0x059669, 0xea580c];
  fieldHuts.forEach((h, i) => {
    const v = createVillagerMesh(villagerColors[i % villagerColors.length]);
    const ang = Math.random() * Math.PI * 2;
    v.position.set(h.x + Math.cos(ang) * 3.5, 0, h.z + Math.sin(ang) * 3.5);
    v.rotation.y = Math.random() * Math.PI * 2;
    scene.add(v);
    villagers.push({
      mesh: v,
      homeX: h.x, homeZ: h.z,
      phase: Math.random() * Math.PI * 2,
      walkT: Math.random() * 10
    });
  });

  // ===== สถานะเกม (เน้นคราฟ) =====
  let running = false, hp = 100, score = 0;
  let maxAmmo = 15, ammo = 15, gunLevel = 1, bulletDamage = 22;
  let reloading = false, reloadTimer = 0, yaw = 0, lastShot = 0, muzzleTimer = 0, walkTime = 0;
  let lastLaughTime = 0, lastScreamTime = 0, lastEngineSound = 0;
  let wood = 8, stone = 6, fish = 0, essence = 1, hasLanternRegen = 0;
  let hasAxe = false, hasPickaxe = false, hasWorkbench = false, hasRod = false;
  let toolLabel = "มือเปล่า";
  // อาวุธ: "pistol" | "shotgun" | "axe"
  let currentWeapon = "pistol";
  const weaponNames = { pistol: "ปืนสั้น", shotgun: "ลูกซอง", axe: "ขวาน" };
  // มุมเงย/ก้มมองท้องฟ้า
  let pitch = 0;

  // พาหนะ: "none" | "tractor" | "buffalo"
  let riding = "none";
  let tractorYaw = 0, buffaloYaw = 0;
  // อยู่ในเถียงนา: null หรือ index ใน fieldHuts
  let inHutIdx = null;
  let restMode = "none"; // none | sit | sleep
  // กระสือ/กะอ่างโผล่เป็นครั้งคราว + บอสเวฟ
  let randomEncounterTimer = 40;
  let bannerTimeout = 0;
  let encounterWave = 1;
  let killsThisWave = 0;
  let killsNeeded = 4;
  let bossActive = false;
  let bosses = [];
  let spottedDogs = []; // หมาด่างธรรมดา (ศัตรู)

  const bossWaveVal = document.getElementById("boss-wave-val");

  const krasues = [], krahangs = [], bullets = [];
  let moveX = 0, moveY = 0, firingLeft = false, firingRight = false;
  const keys = {};

  function showEncounterBanner(text) {
    encounterBanner.textContent = text;
    encounterBanner.classList.remove("hidden");
    bannerTimeout = 3.2;
  }

  function updateHud() {
    hpVal.textContent = Math.max(0, Math.floor(hp));
    hpBarFill.style.width = `${Math.max(0, Math.min(100, hp))}%`;
    scoreVal.textContent = score;
    if (bossWaveVal) {
      bossWaveVal.textContent = bossActive ? encounterWave + " BOSS" : String(encounterWave);
    }
    if (hasAxe && hasPickaxe) toolLabel = "ขวาน+พลั่ว";
    else if (hasAxe) toolLabel = "ขวาน";
    else if (hasPickaxe) toolLabel = "พลั่ว";
    else toolLabel = "มือเปล่า";
    if (hasRod) toolLabel += " · เบ็ด";
    if (hasWorkbench) toolLabel += " · โต๊ะงาน";
    waveVal.textContent = toolLabel;
    ammoVal.textContent = reloading ? "..." : ammo; maxAmmoVal.textContent = maxAmmo;
    if (weaponVal) weaponVal.textContent = weaponNames[currentWeapon] || currentWeapon;
    woodVal.textContent = wood; stoneVal.textContent = stone; essenceVal.textContent = essence;
    if (fishVal) fishVal.textContent = fish;
    cWood.textContent = wood; cStone.textContent = stone; cEssence.textContent = essence;
    if (cFish) cFish.textContent = fish;
    if (inHutIdx !== null) {
      vehicleVal.textContent = restMode === "sleep" ? "นอนเถียงนา" : "นั่งเถียงนา";
      vehicleBtn.textContent = "ออกเถียง"; vehicleBtn.classList.add("riding");
    } else if (riding === "tractor") {
      vehicleVal.textContent = "รถไถเดินตาม";
      vehicleBtn.textContent = "ลงรถ"; vehicleBtn.classList.add("riding");
    } else if (riding === "buffalo") {
      vehicleVal.textContent = "ควาย";
      vehicleBtn.textContent = "ลงควาย"; vehicleBtn.classList.add("riding");
    } else {
      vehicleVal.textContent = "เดินเท้า";
      vehicleBtn.textContent = "ขึ้นรถ"; vehicleBtn.classList.remove("riding");
    }
  }

  function spawnKrasueAt(x, z, elite = false) {
    const mesh = createKrasueMesh(elite ? "elite" : "normal");
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    krasues.push({
      mesh,
      hp: elite ? 70 : 45,
      speed: elite ? 3.0 + Math.random() * 0.8 : 2.2 + Math.random() * 1.0,
      vx: (Math.random() - 0.5) * 3.0,
      vz: (Math.random() - 0.5) * 3.0
    });
  }

  function spawnKrahangAt(x, z) {
    const mesh = createKrahangMesh();
    mesh.position.set(x, 0.6, z);
    scene.add(mesh);
    krahangs.push({
      mesh,
      hp: 55,
      speed: 3.6 + Math.random() * 1.2,
      vx: (Math.random() - 0.5) * 4,
      vz: (Math.random() - 0.5) * 4
    });
  }

  function spawnBossAt(x, z) {
    // เวฟคู่ = บอสมนุษย์หมาป่า, เวฟคี่ = กระสือยักษ์
    const useWerewolf = (encounterWave % 2 === 0);
    if (useWerewolf) {
      spawnWerewolfBossAt(x, z);
      return;
    }
    const mesh = createKrasueMesh("elite");
    mesh.scale.setScalar(2.4);
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    const bossLight = new THREE.PointLight(0xff0033, 3.5, 22);
    bossLight.position.set(0, 2.5, 0);
    mesh.add(bossLight);
    bosses.push({
      mesh,
      hp: 180 + encounterWave * 40,
      maxHp: 180 + encounterWave * 40,
      speed: 2.4 + Math.min(1.5, encounterWave * 0.12),
      vx: (Math.random() - 0.5) * 2,
      vz: (Math.random() - 0.5) * 2,
      isBoss: true,
      kind: "krasue"
    });
    bossActive = true;
    showEncounterBanner("☠️ บอสเวฟ " + encounterWave + " — กระสือยักษ์โผล่!");
    playBossSound();
    playWaveSound();
    updateHud();
  }

  function spawnWerewolfBossAt(x, z) {
    const mesh = createWerewolfBossMesh();
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    bosses.push({
      mesh,
      hp: 220 + encounterWave * 55,
      maxHp: 220 + encounterWave * 55,
      speed: 2.8 + Math.min(1.8, encounterWave * 0.15),
      vx: (Math.random() - 0.5) * 2,
      vz: (Math.random() - 0.5) * 2,
      isBoss: true,
      kind: "werewolf",
      attackCd: 0
    });
    bossActive = true;
    showEncounterBanner("🐺 บอสมนุษย์หมาป่า — เวฟ " + encounterWave + "!");
    playWerewolfRoar();
    playWaveSound();
    updateHud();
  }

  function spawnSpottedDogAt(x, z) {
    const mesh = createSpottedDogMesh();
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    spottedDogs.push({
      mesh,
      hp: 28 + encounterWave * 3,
      speed: 4.2 + Math.random() * 1.2,
      vx: (Math.random() - 0.5) * 4,
      vz: (Math.random() - 0.5) * 4,
      barkCd: 1 + Math.random() * 2
    });
  }

  function triggerBossWave() {
    if (bossActive || bosses.length > 0) return;
    const ang = Math.random() * Math.PI * 2, dist = 18 + Math.random() * 8;
    const x = Math.max(-ARENA_HALF + 5, Math.min(ARENA_HALF - 5, player.position.x + Math.cos(ang) * dist));
    const z = Math.max(-ARENA_HALF + 5, Math.min(ARENA_HALF - 5, player.position.z + Math.sin(ang) * dist));
    // มินเนี่ยนประกอบ
    for (let i = 0; i < 2 + Math.min(3, Math.floor(encounterWave / 2)); i++) {
      const a2 = ang + (i - 1) * 0.5;
      spawnKrasueAt(
        Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, player.position.x + Math.cos(a2) * (dist + 4))),
        Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, player.position.z + Math.sin(a2) * (dist + 4))),
        true
      );
    }
    spawnBossAt(x, z);
  }

  function onEnemyKilled(isBossKill) {
    killsThisWave++;
    if (isBossKill) {
      bossActive = false;
      score += 5;
      essence += 5;
      wood += 3;
      stone += 2;
      showEncounterBanner("🏆 ปราบบอสเวฟ " + encounterWave + " สำเร็จ!");
      playWaveSound();
      encounterWave++;
      killsThisWave = 0;
      killsNeeded = 3 + encounterWave;
      randomEncounterTimer = 25;
      updateHud();
      return;
    }
    // ครบจำนวนฆ่า → เรียกบอส
    if (!bossActive && bosses.length === 0 && killsThisWave >= killsNeeded) {
      randomEncounterTimer = 8;
      showEncounterBanner("⚠️ เตรียมรับบอสเวฟ " + encounterWave + "...");
      playWaveSound();
      setTimeout(() => { if (running) triggerBossWave(); }, 2500);
    }
  }

  function triggerRandomEncounter() {
    if (bossActive || bosses.length > 0) return;
    if (krasues.length + krahangs.length >= 5) return;
    // ใกล้ครบโควต้าฆ่าแล้ว เร่งบอส
    if (killsThisWave >= killsNeeded) {
      triggerBossWave();
      return;
    }
    const roll = Math.random();
    const spawnDogs = roll < 0.32;
    const spawnKrahang = !spawnDogs && roll < 0.62;
    const count = 1 + (Math.random() < 0.4 ? 1 : 0) + (spawnDogs && Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2, dist = 16 + Math.random() * 12;
      const x = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, player.position.x + Math.cos(ang) * dist));
      const z = Math.max(-ARENA_HALF + 3, Math.min(ARENA_HALF - 3, player.position.z + Math.sin(ang) * dist));
      if (spawnDogs) spawnSpottedDogAt(x, z);
      else if (spawnKrahang && i === 0) spawnKrahangAt(x, z);
      else spawnKrasueAt(x, z, Math.random() < 0.25);
    }
    if (spawnDogs) {
      showEncounterBanner("🐶 หมาด่างฝูงหนึ่งวิ่งเข้ามา!");
      playSpottedDogBark();
      setTimeout(() => playSpottedDogBark(), 400 + Math.random() * 300);
    } else {
      showEncounterBanner(spawnKrahang ? "🦇 มีกะอ่างบินโผล่ไกลๆ..." : "👻 มีกระสือโผล่ไกลๆ...");
      playKrasueLaugh(0.7);
      playGhostHowl();
      if (spawnKrahang) playKrahangSound();
    }
    if (Math.random() < 0.4) {
      setTimeout(() => playDogBark(), 500 + Math.random() * 400);
    }
  }

  function findNearestHut() {
    let best = null, bestI = -1, bestD = 5.5;
    for (let i = 0; i < fieldHuts.length; i++) {
      const h = fieldHuts[i];
      const d = Math.hypot(player.position.x - h.x, player.position.z - h.z);
      if (d < bestD) { bestD = d; best = h; bestI = i; }
    }
    return best ? { hut: best, idx: bestI, dist: bestD } : null;
  }

  function enterOrExitHut() {
    if (!running || riding !== "none") return;
    if (inHutIdx !== null) {
      // ออกจากเถียง
      const h = fieldHuts[inHutIdx];
      player.position.set(h.x, 0, h.z + 3.2);
      inHutIdx = null;
      restMode = "none";
      showEncounterBanner("ออกจากเถียงนาแล้ว");
      updateHud();
      return;
    }
    const near = findNearestHut();
    if (!near) return;
    inHutIdx = near.idx;
    restMode = "sit";
    player.position.set(near.hut.x, 1.55, near.hut.z);
    showEncounterBanner("🏠 เข้าเถียงนา — นั่งพัก (กดอีกครั้งเพื่อออก / ก่อไฟได้)");
    updateHud();
  }

  function toggleRestInHut() {
    if (inHutIdx === null) return;
    if (restMode === "sit") {
      restMode = "sleep";
      showEncounterBanner("😴 นอนพักในเถียง — ฟื้น HP เร็วขึ้น");
    } else {
      restMode = "sit";
      showEncounterBanner("🪑 นั่งในเถียง");
    }
  }

  function lightHutFire() {
    if (inHutIdx === null) {
      showEncounterBanner("ต้องอยู่ในเถียงนาก่อนถึงจะก่อไฟได้");
      return false;
    }
    const h = fieldHuts[inHutIdx];
    if (h.hasFire) {
      showEncounterBanner("เถียงนี้มีไฟอยู่แล้ว");
      return true;
    }
    if (wood < 2 || stone < 1) {
      showEncounterBanner("ก่อไฟในเถียงใช้ 🪵2 + 🪨1");
      return false;
    }
    wood -= 2; stone -= 1;
    const g = new THREE.Group();
    const log1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 0.18), new THREE.MeshLambertMaterial({ color: 0x6b3e1b }));
    log1.position.y = 0.1; log1.rotation.y = 0.5;
    const log2 = log1.clone(); log2.rotation.y = -0.5;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.y = 0.45;
    const light = new THREE.PointLight(0xff9b38, 2.2, 12); light.position.y = 0.8;
    g.add(log1, log2, flame, light);
    g.position.set(h.x, 1.7, h.z + 0.6);
    scene.add(g);
    h.hasFire = true;
    h.fireMesh = g;
    campfires.push({ mesh: g, flame, life: 90, isHutFire: true });
    showEncounterBanner("🔥 ก่อไฟในเถียงแล้ว — อบอุ่น ไล่ผี");
    playCraftSound();
    updateHud();
    return true;
  }

  function getNearbyVehicle() {
    if (player.position.distanceTo(tractor.position) < 4.5) return "tractor";
    if (player.position.distanceTo(buffalo.position) < 4.2) return "buffalo";
    return null;
  }

  function toggleVehicle() {
    if (!running) return;
    // ใกล้เถียงนา → เข้า/ออกเถียงก่อน
    if (inHutIdx !== null || findNearestHut()) {
      enterOrExitHut();
      return;
    }
    if (riding !== "none") {
      if (riding === "tractor") stopTractorEngine();
      riding = "none";
      player.position.x += 2.2;
      player.position.y = 0;
      player.rotation.set(0, yaw, 0);
      updateHud();
      return;
    }
    const near = getNearbyVehicle();
    if (near) {
      riding = near;
      if (near === "tractor") startTractorEngine();
      else playEngineSound();
      updateHud();
    }
  }
  vehicleBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); toggleVehicle(); });

  function resetGame() {
    krasues.forEach(k => scene.remove(k.mesh)); krasues.length = 0;
    krahangs.forEach(k => scene.remove(k.mesh)); krahangs.length = 0;
    bosses.forEach(k => scene.remove(k.mesh)); bosses.length = 0;
    spottedDogs.forEach(k => scene.remove(k.mesh)); spottedDogs.length = 0;
    bullets.forEach(b => scene.remove(b.mesh)); bullets.length = 0;
    campfires.forEach(c => scene.remove(c.mesh)); campfires.length = 0;
    walls.forEach(w => scene.remove(w.mesh)); walls.length = 0;
    houses.forEach(h => scene.remove(h.mesh)); houses.length = 0;
    workbenches.forEach(w => scene.remove(w.mesh)); workbenches.length = 0;

    player.position.set(0, 0, 0); player.rotation.set(0, 0, 0);
    tractor.position.set(4.5, 0, 2.5); tractorYaw = 0; tractor.rotation.set(0, 0, 0);
    buffalo.position.set(-7.5, 0, -4.5); buffaloYaw = 0; buffalo.rotation.set(0, 0, 0);
    riding = "none"; yaw = 0; inHutIdx = null; restMode = "none";
    stopTractorEngine();
    hp = 100; score = 0; gunLevel = 1; bulletDamage = 22; maxAmmo = 15; ammo = 15;
    wood = 8; stone = 6; fish = 0; essence = 1; hasLanternRegen = 0; reloading = false; reloadTimer = 0;
    hasAxe = false; hasPickaxe = false; hasWorkbench = false; hasRod = false; toolLabel = "มือเปล่า";
    currentWeapon = "pistol"; pitch = 0;
    encounterWave = 1; killsThisWave = 0; killsNeeded = 4; bossActive = false;
    randomEncounterTimer = 35 + Math.random() * 15;
    fieldHuts.forEach(h => {
      h.hasFire = false;
      if (h.fireMesh) { scene.remove(h.fireMesh); h.fireMesh = null; }
    });
    spawnResourceNodes(); updateHud();
  }

  function findNearestResource() {
    let best = null, bestD = 3.5;
    for (const n of resourceNodes) {
      if (!n.active) continue;
      const d = player.position.distanceTo(n.mesh.position);
      if (d < bestD) { bestD = d; best = n; }
    }
    for (const n of rubberNodes) {
      if (!n.active) continue;
      const d = Math.hypot(player.position.x - n.x, player.position.z - n.z);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function findNearestPond() {
    let best = null, bestD = Infinity;
    for (const p of ponds) {
      const d = Math.hypot(player.position.x - p.x, player.position.z - p.z);
      if (d < p.radius + 1.5 && d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  let fishCooldown = 0;

  function gatherNearby() {
    if (!running) return;
    // จับปลาก่อน ถ้าอยู่ใกล้น้ำ — ต้องมีเบ็ด
    const pond = findNearestPond();
    if (pond) {
      if (!hasRod) {
        showEncounterBanner("🎣 ต้องคราฟเบ็ดตกปลาก่อน!");
        if (craftMsg) craftMsg.textContent = "คราฟเบ็ดตกปลาก่อน แล้วค่อยมาจับปลาที่หนองน้ำ";
        return;
      }
      if (fishCooldown > 0) {
        if (craftMsg) craftMsg.textContent = "รอสักครู่ก่อนตกปลาอีกครั้ง...";
        return;
      }
      fish += 1 + (Math.random() < 0.4 ? 1 : 0) + (Math.random() < 0.15 ? 1 : 0);
      fishCooldown = 1.8;
      playGatherSound();
      showEncounterBanner("🐟 ตกปลาได้!");
      updateHud();
      return;
    }
    const node = findNearestResource();
    if (!node) return;
    node.active = false;
    node.respawn = hasAxe || hasPickaxe ? 8 : 14;
    if (node.mesh) node.mesh.visible = false;
    if (node.type === "stone") {
      stone += hasPickaxe ? 4 : 2;
      showEncounterBanner("🪨 ได้หิน");
    } else if (rubberNodes.includes(node)) {
      // กรีดยาง / เก็บจากต้นยาง
      wood += hasAxe ? 3 : 1;
      if (Math.random() < 0.35) essence += 1;
      showEncounterBanner("🌳 กรีดยางได้ไม้" + (essence ? " + วิญญาณ!" : ""));
    } else {
      wood += hasAxe ? 4 : 2;
      showEncounterBanner("🪵 ได้ไม้");
    }
    playGatherSound(); updateHud();
  }
  gatherBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); gatherNearby(); });

  function doCraft(r) {
    if (!r) return;
    const disc = hasWorkbench ? 1 : 0;
    let ok = false;
    let msg = "วัตถุดิบไม่พอ หรือคราฟชิ้นนี้ไปแล้ว!";
    try {
      if (r === "axe") {
        if (hasAxe) msg = "มีขวานอยู่แล้ว";
        else if (wood < 3 || stone < 2) msg = "ขวานใช้ 🪵3 + 🪨2";
        else { wood -= 3; stone -= 2; hasAxe = true; score++; ok = true; msg = "คราฟขวานสำเร็จ!"; }
      } else if (r === "pickaxe") {
        if (hasPickaxe) msg = "มีพลั่วอยู่แล้ว";
        else if (wood < 2 || stone < 4) msg = "พลั่วใช้ 🪵2 + 🪨4";
        else { wood -= 2; stone -= 4; hasPickaxe = true; score++; ok = true; msg = "คราฟพลั่วสำเร็จ!"; }
      } else if (r === "rod") {
        if (hasRod) msg = "มีเบ็ดอยู่แล้ว";
        else if (wood < 3 || stone < 1) msg = "เบ็ดใช้ 🪵3 + 🪨1";
        else { wood -= 3; stone -= 1; hasRod = true; score++; ok = true; msg = "คราฟเบ็ดสำเร็จ! ไปตกปลาได้"; }
      } else if (r === "house") {
        const needS = Math.max(1, 4 - disc);
        if (wood < 8 || stone < needS) msg = `บ้านใช้ 🪵8 + 🪨${needS}`;
        else { wood -= 8; stone -= needS; placeHouse(); score += 3; ok = true; msg = "สร้างบ้านไม้สำเร็จ!"; }
      } else if (r === "workbench") {
        if (hasWorkbench) msg = "มีโต๊ะงานแล้ว";
        else if (wood < 5 || stone < 2) msg = "โต๊ะงานใช้ 🪵5 + 🪨2";
        else { wood -= 5; stone -= 2; hasWorkbench = true; placeWorkbench(); score += 2; ok = true; msg = "สร้างโต๊ะงานสำเร็จ!"; }
      } else if (r === "wall") {
        if (wood < 3) msg = "รั้วใช้ 🪵3";
        else { wood -= 3; placeWall(); score++; ok = true; msg = "สร้างรั้วไม้แล้ว!"; }
      } else if (r === "campfire") {
        if (inHutIdx !== null) {
          ok = lightHutFire();
          msg = ok ? "ก่อไฟในเถียงนาแล้ว!" : "ก่อไฟในเถียงใช้ 🪵2 + 🪨1";
          if (ok) score++;
        } else if (wood >= 3 && stone >= Math.max(1, 2 - disc)) {
          wood -= 3; stone -= Math.max(1, 2 - disc); placeCampfire(); score++; ok = true; msg = "วางกองไฟแล้ว!";
        } else msg = "กองไฟใช้ 🪵3 + 🪨2";
      } else if (r === "medkit") {
        if (wood < 2 || essence < 1) msg = "ยาใช้ 🪵2 + 🧪1";
        else { wood -= 2; essence -= 1; hp = Math.min(100, hp + 40); ok = true; msg = "คราฟยา +40 HP!"; }
      } else if (r === "grilledfish") {
        if (fish < 2 || wood < 1) msg = "ปลาปิ้งใช้ 🐟2 + 🪵1";
        else { fish -= 2; wood -= 1; hp = Math.min(100, hp + 25); ok = true; msg = "ปิ้งปลา +25 HP!"; }
      } else if (r === "torch") {
        if (wood < 1 || essence < 2) msg = "ตะเกียงใช้ 🪵1 + 🧪2";
        else { wood -= 1; essence -= 2; hasLanternRegen += 1; score++; ok = true; msg = "คราฟตะเกียงสำเร็จ!"; }
      } else if (r === "ammo") {
        if (stone < 1 || wood < 1) msg = "กระสุนใช้ 🪨1 + 🪵1";
        else { stone -= 1; wood -= 1; maxAmmo += 10; ammo = maxAmmo; ok = true; msg = "คราฟกระสุน +10!"; }
      } else if (r === "gun") {
        const needS = Math.max(1, 3 - disc);
        if (wood < 2 || stone < needS || essence < 1) msg = `อัปปืนใช้ 🪵2 + 🪨${needS} + 🧪1`;
        else {
          wood -= 2; stone -= needS; essence -= 1;
          gunLevel += 1; bulletDamage += 14;
          player.userData.gun.material.color.setHex(gunLevel >= 3 ? 0xf59e0b : 0x38bdf8);
          score++; ok = true; msg = `อัปเกรดปืน Lv.${gunLevel}!`;
        }
      }
    } catch (err) {
      msg = "คราฟผิดพลาด ลองใหม่";
      console.error(err);
    }
    if (craftMsg) craftMsg.textContent = msg;
    if (ok) {
      playCraftSound();
      showEncounterBanner("✅ " + msg);
    }
    updateHud();
  }

  // รองรับมือถือ: pointerup เป็นหลัก + กันกดซ้ำ
  let lastCraftAt = 0;
  function bindCraftButtons() {
    const grid = document.querySelector(".craft-grid") || craftOverlay;
    if (!grid) return;
    const handler = (e) => {
      const btn = e.target.closest ? e.target.closest(".craft-item") : null;
      if (!btn || !craftOverlay.contains(btn)) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      if (now - lastCraftAt < 350) return;
      lastCraftAt = now;
      btn.classList.add("pressed");
      setTimeout(() => btn.classList.remove("pressed"), 150);
      doCraft(btn.dataset.recipe);
    };
    grid.addEventListener("pointerup", handler);
  }
  bindCraftButtons();
  craftToggleBtn.addEventListener("pointerup", e => {
    e.preventDefault(); e.stopPropagation();
    craftOverlay.classList.toggle("hidden"); updateHud();
  });
  craftToggleBtn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); });
  craftCloseBtn.addEventListener("pointerup", e => {
    e.preventDefault(); e.stopPropagation();
    craftOverlay.classList.add("hidden");
  });

  function startReload() { if (reloading || ammo >= maxAmmo) return; reloading = true; reloadTimer = 1.05; playReloadSound(); updateHud(); }

  function findNearestEnemy() {
    let best = null, bestD = Infinity;
    const pools = [krasues, krahangs, bosses, spottedDogs];
    for (const pool of pools) {
      for (const k of pool) {
        const d = player.position.distanceTo(k.mesh.position);
        if (d < bestD) { bestD = d; best = k; }
      }
    }
    return best;
  }

  function cycleWeapon() {
    const list = ["pistol", "shotgun"];
    if (hasAxe) list.push("axe");
    const idx = list.indexOf(currentWeapon);
    currentWeapon = list[(idx + 1) % list.length];
    // ปรับทรงปืนบนตัวละครแบบหยาบ
    if (player.userData.gun) {
      if (currentWeapon === "shotgun") player.userData.gun.scale.set(1.3, 1.2, 1.15);
      else if (currentWeapon === "axe") player.userData.gun.scale.set(0.7, 1.4, 0.55);
      else player.userData.gun.scale.set(1, 1, 1);
    }
    updateHud();
  }
  if (weaponBtn) {
    weaponBtn.addEventListener("pointerdown", e => {
      e.preventDefault(); e.stopPropagation();
      cycleWeapon();
    });
  }

  function shoot() {
    if (!running || reloading || !craftOverlay.classList.contains("hidden")) return;
    const now = performance.now();

    // ขวาน = ตีระยะใกล้ ไม่ใช้กระสุน
    if (currentWeapon === "axe") {
      if (now - lastShot < 420) return;
      lastShot = now;
      playHitSound();
      const nearest = findNearestEnemy();
      if (nearest && player.position.distanceTo(nearest.mesh.position) < 2.8) {
        nearest.hp -= 28 + gunLevel * 4;
        playHitSound();
      }
      return;
    }

    if (ammo <= 0) { startReload(); return; }
    const isShotgun = currentWeapon === "shotgun";
    if (now - lastShot < (isShotgun ? 480 : 185)) return;
    const cost = isShotgun ? 3 : 1;
    if (ammo < cost) { startReload(); return; }
    lastShot = now; ammo -= cost; playGunshot(); muzzleTimer = 0.06; player.userData.muzzle.visible = true; updateHud();

    let dir = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const nearest = findNearestEnemy();
    if (nearest && player.position.distanceTo(nearest.mesh.position) < 28) {
      dir = nearest.mesh.position.clone().sub(player.position).setY(0).normalize();
      if (riding === "none") yaw = Math.atan2(-dir.x, -dir.z);
    }

    const pellets = isShotgun ? 5 : 1;
    for (let i = 0; i < pellets; i++) {
      const spread = isShotgun ? (Math.random() - 0.5) * 0.35 : 0;
      const d = dir.clone();
      d.x += Math.cos(yaw) * spread;
      d.z += Math.sin(yaw) * spread;
      d.normalize();
      const size = isShotgun ? 0.14 : (gunLevel >= 2 ? 0.22 : 0.18);
      const col = isShotgun ? 0xfb923c : (gunLevel >= 2 ? 0x38bdf8 : 0xfde047);
      const bMesh = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
      bMesh.position.set(player.position.x + d.x * 1.2, player.position.y + 1.25, player.position.z + d.z * 1.2);
      scene.add(bMesh);
      bullets.push({
        mesh: bMesh,
        dir: d,
        life: isShotgun ? 0.85 : 1.5,
        damage: isShotgun ? Math.floor(bulletDamage * 0.45) : bulletDamage
      });
    }
  }

  let joyId = null, joyCenter = { x: 0, y: 0 }; const joyRadius = 42;
  function setJoy(clientX, clientY) {
    let dx = clientX - joyCenter.x, dy = clientY - joyCenter.y; const dist = Math.hypot(dx, dy);
    if (dist > joyRadius) { dx = (dx / dist) * joyRadius; dy = (dy / dist) * joyRadius; }
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    moveX = dx / joyRadius; moveY = dy / joyRadius;
  }
  joyZone.addEventListener("pointerdown", e => { e.preventDefault(); const r = joyZone.getBoundingClientRect(); joyCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; joyId = e.pointerId; joyZone.setPointerCapture(e.pointerId); setJoy(e.clientX, e.clientY); });
  joyZone.addEventListener("pointermove", e => { if (e.pointerId === joyId) setJoy(e.clientX, e.clientY); });
  function resetJoy(e) { if (e.pointerId !== joyId) return; joyId = null; moveX = 0; moveY = 0; joyKnob.style.transform = "translate(-50%, -50%)"; }
  joyZone.addEventListener("pointerup", resetJoy); joyZone.addEventListener("pointercancel", resetJoy);

  function bindFire(btn, onChange) {
    btn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); ensureAudio(); btn.classList.add("active"); onChange(true); });
    const end = e => { e.preventDefault(); btn.classList.remove("active"); onChange(false); };
    btn.addEventListener("pointerup", end); btn.addEventListener("pointercancel", end); btn.addEventListener("pointerleave", end);
  }
  bindFire(fireLeftBtn, v => (firingLeft = v)); bindFire(fireRightBtn, v => (firingRight = v));
  reloadBtn.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); startReload(); });

  let lookId = null, lastLookX = 0, lastLookY = 0;
  renderer.domElement.addEventListener("pointerdown", e => {
    lookId = e.pointerId; lastLookX = e.clientX; lastLookY = e.clientY;
  });
  renderer.domElement.addEventListener("pointermove", e => {
    if (e.pointerId !== lookId) return;
    yaw -= (e.clientX - lastLookX) * 0.006;
    // ลากขึ้น/ลง เพื่อเงยหน้ามองฟ้า หรือก้มมองพื้น
    pitch -= (e.clientY - lastLookY) * 0.005;
    pitch = Math.max(-1.05, Math.min(0.55, pitch));
    lastLookX = e.clientX; lastLookY = e.clientY;
  });
  const endLook = e => { if (e.pointerId === lookId) lookId = null; };
  renderer.domElement.addEventListener("pointerup", endLook); renderer.domElement.addEventListener("pointercancel", endLook);

  window.addEventListener("keydown", e => {
    keys[e.code] = true;
    if (e.code === "KeyR") startReload();
    if (e.code === "KeyE") gatherNearby();
    if (e.code === "KeyC") craftOverlay.classList.toggle("hidden");
    if (e.code === "KeyF") toggleVehicle();
    if (e.code === "KeyQ") cycleWeapon();
    if (e.code === "KeyZ") toggleRestInHut();
    if (e.code === "KeyX" && inHutIdx !== null) lightHutFire();
  });
  window.addEventListener("keyup", e => (keys[e.code] = false));

  startBtn.addEventListener("click", () => { ensureAudio(); requestLandscapeFullscreen(); startOverlay.classList.add("hidden"); resetGame(); running = true; });
  restartBtn.addEventListener("click", () => { ensureAudio(); gameoverOverlay.classList.add("hidden"); resetGame(); running = true; });
  window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

  let prevTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - prevTime) / 1000, 0.05); prevTime = now; const t = now * 0.001;

    for (let i = 0; i < grassTufts.length; i++) grassTufts[i].rotation.z = Math.sin(t * 1.8 + grassTufts[i].userData.phase) * 0.08;
    starMat.opacity = 0.8 + Math.sin(t * 1.2) * 0.14;
    if (muzzleTimer > 0) { muzzleTimer -= dt; if (muzzleTimer <= 0) player.userData.muzzle.visible = false; }
    if (bannerTimeout > 0) { bannerTimeout -= dt; if (bannerTimeout <= 0) encounterBanner.classList.add("hidden"); }

    // หมาในวิ่งในป่า
    jackals.forEach(j => {
      j.phase += dt * 10;
      j.mesh.position.x += j.vx * dt; j.mesh.position.z += j.vz * dt;
      if (Math.abs(j.mesh.position.x) > ARENA_HALF - 4) j.vx = -j.vx;
      if (Math.abs(j.mesh.position.z) > ARENA_HALF - 4) j.vz = -j.vz;
      j.mesh.rotation.y = Math.atan2(j.vx, j.vz);
      j.mesh.userData.legs.forEach((leg, idx) => { leg.rotation.x = Math.sin(j.phase + idx * Math.PI) * 0.45; });
      j.barkCooldown -= dt;
      if (j.barkCooldown <= 0 && j.mesh.position.distanceTo(player.position) < 12) {
        j.barkCooldown = 9 + Math.random() * 8;
        playDogBark();
      }
    });

    // ชาวบ้านเดินวนใกล้เถียงนา
    villagers.forEach(v => {
      v.walkT += dt;
      const ox = Math.cos(v.walkT * 0.35 + v.phase) * 3.2;
      const oz = Math.sin(v.walkT * 0.35 + v.phase) * 3.2;
      const nx = v.homeX + ox, nz = v.homeZ + oz;
      const dx = nx - v.mesh.position.x, dz = nz - v.mesh.position.z;
      v.mesh.position.x += dx * Math.min(1, dt * 2.2);
      v.mesh.position.z += dz * Math.min(1, dt * 2.2);
      if (Math.hypot(dx, dz) > 0.05) v.mesh.rotation.y = Math.atan2(dx, dz);
      const swing = Math.sin(v.walkT * 6) * 0.4;
      v.mesh.userData.leftLeg.rotation.x = swing;
      v.mesh.userData.rightLeg.rotation.x = -swing;
    });

    if (running) {
      if (hasLanternRegen > 0 && hp < 100) { hp = Math.min(100, hp + hasLanternRegen * 2.2 * dt); updateHud(); }
      if (reloading) { reloadTimer -= dt; if (reloadTimer <= 0) { reloading = false; ammo = maxAmmo; updateHud(); } }
      if (fishCooldown > 0) fishCooldown -= dt;

      resourceNodes.forEach(n => { if (!n.active) { n.respawn -= dt; if (n.respawn <= 0) { n.active = true; n.mesh.visible = true; } } });
      rubberNodes.forEach(n => { if (!n.active) { n.respawn -= dt; if (n.respawn <= 0) { n.active = true; if (n.mesh) n.mesh.visible = true; } } });
      const nearPond = !!findNearestPond();
      const nearRes = !!findNearestResource();
      if (riding === "none" && (nearPond || nearRes)) {
        gatherHint.classList.remove("hidden");
        if (nearPond) {
          gatherHint.textContent = hasRod ? 'กด "เก็บของ" เพื่อตกปลา' : 'คราฟเบ็ดก่อน แล้วค่อยตกปลา';
        } else {
          gatherHint.textContent = 'กด "เก็บของ" เพื่อเก็บวัตถุดิบ';
        }
      } else {
        gatherHint.classList.add("hidden");
      }
      // น้ำระยิบเล็กน้อย
      waterMat.opacity = 0.72 + Math.sin(t * 1.4) * 0.08;

      // แจ้งเตือนขึ้นรถ/ควาย/เถียงนา
      const nearHut = inHutIdx === null ? findNearestHut() : null;
      const nearVeh = getNearbyVehicle();
      if (inHutIdx !== null) {
        vehiclePromptText.textContent = restMode === "sleep"
          ? "😴 กำลังนอน — กด Z สลับนั่ง / F ออกเถียง / X ก่อไฟ"
          : "🪑 นั่งในเถียง — กด Z เพื่อนอน / F ออก / X ก่อไฟ";
        vehiclePrompt.classList.remove("hidden");
      } else if (nearHut) {
        vehiclePromptText.textContent = "🏠 กดปุ่มขึ้นรถ/F เพื่อเข้าเถียงนา (นั่ง นอน ก่อไฟ)";
        vehiclePrompt.classList.remove("hidden");
      } else if (riding === "none" && nearVeh) {
        vehiclePromptText.textContent = nearVeh === "tractor" ? "⚠️ ขึ้นขับรถไถเดินตาม" : "⚠️ ขึ้นขี่ควาย";
        vehiclePrompt.classList.remove("hidden");
      } else {
        vehiclePrompt.classList.add("hidden");
      }

      // พักในเถียง — ฟื้น HP
      if (inHutIdx !== null) {
        const h = fieldHuts[inHutIdx];
        player.position.set(h.x, 1.55, h.z);
        const regen = restMode === "sleep" ? 8 : 3.5;
        const fireBonus = h.hasFire ? 2.5 : 0;
        if (hp < 100) { hp = Math.min(100, hp + (regen + fireBonus) * dt); updateHud(); }
      }

      // กระสือโผล่เป็นครั้งคราวเท่านั้น
      randomEncounterTimer -= dt;
      if (randomEncounterTimer <= 0) {
        randomEncounterTimer = 50 + Math.random() * 40;
        triggerRandomEncounter();
      }

      for (let i = campfires.length - 1; i >= 0; i--) {
        const cf = campfires[i]; cf.flame.scale.y = 0.85 + Math.sin(t * 12 + i) * 0.2;
        cf.life -= dt;
        if (cf.life <= 0) {
          scene.remove(cf.mesh);
          if (cf.isHutFire) {
            fieldHuts.forEach(h => {
              if (h.fireMesh === cf.mesh) { h.hasFire = false; h.fireMesh = null; }
            });
          }
          campfires.splice(i, 1);
        }
      }

      let ix = moveX, iy = moveY;
      if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1; if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;
      if (keys["KeyW"] || keys["ArrowUp"]) iy -= 1; if (keys["KeyS"] || keys["ArrowDown"]) iy += 1;

      const moving = Math.hypot(ix, iy) > 0.12 && inHutIdx === null;
      if (inHutIdx !== null) {
        // อยู่ในเถียง — ไม่เดินออกนอกเอง
        player.userData.leftLeg.rotation.x *= 0.8;
        player.userData.rightLeg.rotation.x *= 0.8;
      } else if (riding === "tractor") {
        if (moving) {
          tractorYaw -= ix * 2.1 * dt;
          const spd = -iy * 11.5 * dt;
          tractor.position.x += -Math.sin(tractorYaw) * spd;
          tractor.position.z += -Math.cos(tractorYaw) * spd;
          // ห้ามลงน้ำลึกขอบแมพ
          tractor.position.x = Math.max(-ARENA_HALF + 6, Math.min(ARENA_HALF - 6, tractor.position.x));
          tractor.position.z = Math.max(-ARENA_HALF + 6, Math.min(ARENA_HALF - 6, tractor.position.z));
          tractor.rotation.y = tractorYaw;
          tractor.userData.wheels.forEach(w => { w.rotation.x += spd * 1.8; });
          if (now - lastEngineSound > 360) { lastEngineSound = now; playEngineSound(); }
        }
        yaw = tractorYaw;
        player.position.set(tractor.position.x + Math.sin(tractorYaw) * 1.5, 0.72, tractor.position.z + Math.cos(tractorYaw) * 1.5);
        player.rotation.y = tractorYaw;
      } else if (riding === "buffalo") {
        if (moving) {
          buffaloYaw -= ix * 2.3 * dt;
          const spd = -iy * 10.2 * dt;
          buffalo.position.x += -Math.sin(buffaloYaw) * spd;
          buffalo.position.z += -Math.cos(buffaloYaw) * spd;
          buffalo.position.x = Math.max(-ARENA_HALF + 6, Math.min(ARENA_HALF - 6, buffalo.position.x));
          buffalo.position.z = Math.max(-ARENA_HALF + 6, Math.min(ARENA_HALF - 6, buffalo.position.z));
          buffalo.rotation.y = buffaloYaw;
          buffalo.userData.legs.forEach((leg, idx) => { leg.rotation.x = Math.sin(t * 12 + idx * Math.PI) * 0.45; });
        }
        yaw = buffaloYaw;
        player.position.set(buffalo.position.x, 1.48, buffalo.position.z);
        player.rotation.y = buffaloYaw;
      } else {
        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const spd = 8.2;
        if (moving) {
          walkTime += dt * 11;
          player.userData.leftLeg.rotation.x = Math.sin(walkTime) * 0.55;
          player.userData.rightLeg.rotation.x = -Math.sin(walkTime) * 0.55;
        } else {
          player.userData.leftLeg.rotation.x *= 0.8; player.userData.rightLeg.rotation.x *= 0.8;
        }
        player.position.addScaledVector(forward, -iy * spd * dt);
        player.position.addScaledVector(right, ix * spd * dt);
        // ห้ามเดินลงน้ำลึกรอบขอบแมพ
        player.position.x = Math.max(-ARENA_HALF + 5, Math.min(ARENA_HALF - 5, player.position.x));
        player.position.z = Math.max(-ARENA_HALF + 5, Math.min(ARENA_HALF - 5, player.position.z));
        player.rotation.y = yaw;
      }

      if (firingLeft || firingRight || keys["Space"]) shoot();

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i]; b.mesh.position.addScaledVector(b.dir, 30 * dt); b.life -= dt;
        if (b.life <= 0) { scene.remove(b.mesh); bullets.splice(i, 1); }
      }

      let nearestDist = Infinity;
      for (let i = krasues.length - 1; i >= 0; i--) {
        const k = krasues[i], ud = k.mesh.userData, phase = ud.phase;
        // กระสือลอยสูงเป็นบางเวลา
        const kSoar = 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.4 + phase));
        ud.bobGroup.position.y = Math.sin(t * 3.6 + phase) * 0.25 + 0.2 + kSoar * 2.8;
        ud.strands.forEach((s, idx) => { s.rotation.z = Math.sin(t * 5 + phase + idx) * 0.22; });

        // กระพริบสลับสีแดง ↔ เขียว ชัดๆ
        const wave = Math.sin(t * ud.blinkSpeed * Math.PI * 2 + phase); // -1..1
        const isRed = wave > 0;
        const colorHex = isRed ? 0xef4444 : 0x22c55e;
        const pulse = 0.55 + 0.45 * Math.abs(wave); // ความสว่างตามจังหวะ
        if (ud.organCore) {
          ud.organCore.material.color.setHex(colorHex);
          ud.organCore.material.opacity = 0.7 + pulse * 0.3;
        }
        if (ud.aura) {
          ud.aura.material.color.setHex(colorHex);
          ud.aura.material.opacity = 0.18 + pulse * 0.28;
        }
        if (ud.ghostLight) {
          ud.ghostLight.color.setHex(colorHex);
          ud.ghostLight.intensity = 1.0 + pulse * 2.2;
        }
        ud.strands.forEach(s => {
          if (s.material) {
            s.material.color.setHex(colorHex);
            s.material.opacity = 0.55 + pulse * 0.45;
          }
        });

        let repelled = false;
        for (const cf of campfires) {
          if (k.mesh.position.distanceTo(cf.mesh.position) < 6.0) {
            const away = k.mesh.position.clone().sub(cf.mesh.position).setY(0).normalize();
            k.mesh.position.addScaledVector(away, k.speed * 1.4 * dt); repelled = true;
          }
        }

        const dist = k.mesh.position.distanceTo(player.position);
        if (dist < nearestDist) nearestDist = dist;

        if (!repelled) {
          if (dist < 14) {
            const chase = player.position.clone().sub(k.mesh.position).setY(0).normalize();
            k.mesh.position.addScaledVector(chase, k.speed * dt); k.mesh.rotation.y = Math.atan2(chase.x, chase.z);
          } else {
            k.mesh.position.x += k.vx * dt; k.mesh.position.z += k.vz * dt;
            if (Math.abs(k.mesh.position.x) > ARENA_HALF - 2) k.vx = -k.vx;
            if (Math.abs(k.mesh.position.z) > ARENA_HALF - 2) k.vz = -k.vz;
            k.mesh.rotation.y = Math.atan2(k.vx, k.vz);
          }
        }

        // พาหนะพุ่งชนกระสือ
        if (riding !== "none" && moving && dist < 2.6) {
          k.hp -= 35 * dt;
        }

        for (let wIdx = walls.length - 1; wIdx >= 0; wIdx--) {
          const w = walls[wIdx];
          if (k.mesh.position.distanceTo(w.mesh.position) < 2.0) {
            w.hp -= 25 * dt;
            const push = k.mesh.position.clone().sub(w.mesh.position).setY(0).normalize();
            k.mesh.position.addScaledVector(push, 2.5 * dt);
            if (w.hp <= 0) { scene.remove(w.mesh); walls.splice(wIdx, 1); }
          }
        }

        if (dist < 1.45 && riding === "none" && inHutIdx === null) { hp -= 6 * dt; updateHud(); }
        else if (dist < 2.2 && inHutIdx !== null) {
          // ในเถียงโดนน้อยลง / มีไฟยิ่งปลอดภัย
          const h = fieldHuts[inHutIdx];
          hp -= (h && h.hasFire ? 1.2 : 2.5) * dt; updateHud();
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.mesh.position.distanceTo(k.mesh.position.clone().setY(1.3)) < 1.25) {
            k.hp -= (b.damage || bulletDamage); playHitSound(); scene.remove(b.mesh); bullets.splice(j, 1);
          }
        }

        if (k.hp <= 0) {
          scene.remove(k.mesh); krasues.splice(i, 1); essence += 1;
          playKrasueScream(0.18); onEnemyKilled(false); updateHud();
        }
      }

      // ===== กะอ่าง (บินได้ เร็วกว่า) =====
      for (let i = krahangs.length - 1; i >= 0; i--) {
        const k = krahangs[i], ud = k.mesh.userData, phase = ud.phase;
        // บินสูงเป็นบางจังหวะ — เงยหน้ามองฟ้าจะเห็น
        const soar = 0.5 + 0.5 * Math.sin(t * 0.55 + phase);
        ud.bobGroup.position.y = Math.sin(t * 4.2 + phase) * 0.4 + 1.2 + soar * 4.5;
        if (ud.wingL) ud.wingL.rotation.z = 0.25 + Math.sin(t * 10 + phase) * 0.35;
        if (ud.wingR) ud.wingR.rotation.z = -0.25 - Math.sin(t * 10 + phase) * 0.35;
        const wave = Math.sin(t * ud.blinkSpeed * Math.PI * 2 + phase);
        const colorHex = wave > 0 ? 0xa78bfa : 0xf472b6;
        if (ud.glow) { ud.glow.material.color.setHex(colorHex); ud.glow.material.opacity = 0.15 + Math.abs(wave) * 0.2; }
        if (ud.light) { ud.light.color.setHex(colorHex); ud.light.intensity = 1.0 + Math.abs(wave) * 1.6; }

        const dist = k.mesh.position.distanceTo(player.position);
        if (dist < nearestDist) nearestDist = dist;

        if (dist < 16) {
          const chase = player.position.clone().sub(k.mesh.position).setY(0).normalize();
          k.mesh.position.addScaledVector(chase, k.speed * dt);
          k.mesh.rotation.y = Math.atan2(chase.x, chase.z);
        } else {
          k.mesh.position.x += k.vx * dt; k.mesh.position.z += k.vz * dt;
          if (Math.abs(k.mesh.position.x) > ARENA_HALF - 2) k.vx = -k.vx;
          if (Math.abs(k.mesh.position.z) > ARENA_HALF - 2) k.vz = -k.vz;
          k.mesh.rotation.y = Math.atan2(k.vx, k.vz);
        }

        if (riding !== "none" && moving && dist < 2.8) k.hp -= 30 * dt;
        if (dist < 1.6 && riding === "none" && inHutIdx === null) { hp -= 5 * dt; updateHud(); }
        else if (dist < 2.4 && inHutIdx !== null) {
          const h = fieldHuts[inHutIdx];
          hp -= (h && h.hasFire ? 1.0 : 2.2) * dt; updateHud();
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.mesh.position.distanceTo(k.mesh.position.clone().setY(1.6)) < 1.35) {
            k.hp -= (b.damage || bulletDamage); playHitSound(); scene.remove(b.mesh); bullets.splice(j, 1);
          }
        }

        if (k.hp <= 0) {
          scene.remove(k.mesh); krahangs.splice(i, 1); essence += 2;
          playKrasueScream(0.22); onEnemyKilled(false); updateHud();
        }
      }

      // ===== บอสเวฟ =====

      // ===== หมาด่างธรรมดา =====
      for (let i = spottedDogs.length - 1; i >= 0; i--) {
        const d = spottedDogs[i];
        const ud = d.mesh.userData || {};
        d.barkCd = (d.barkCd || 0) - dt;
        const dist = d.mesh.position.distanceTo(player.position);
        if (dist < 16) {
          const chase = player.position.clone().sub(d.mesh.position).setY(0).normalize();
          d.mesh.position.addScaledVector(chase, d.speed * dt);
          d.mesh.rotation.y = Math.atan2(chase.x, chase.z);
          if (d.barkCd <= 0 && dist < 12) {
            d.barkCd = 2.5 + Math.random() * 2;
            playSpottedDogBark();
          }
        } else {
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.z += d.vz * dt;
          if (Math.abs(d.mesh.position.x) > ARENA_HALF - 2) d.vx = -d.vx;
          if (Math.abs(d.mesh.position.z) > ARENA_HALF - 2) d.vz = -d.vz;
          d.mesh.rotation.y = Math.atan2(d.vx, d.vz);
        }
        // ขาวิ่ง
        if (ud.legs) {
          const swing = Math.sin(t * 12 + i) * 0.35;
          ud.legs.forEach((leg, li) => { leg.rotation.x = swing * (li % 2 === 0 ? 1 : -1); });
        }
        if (riding !== "none" && moving && dist < 2.2) d.hp -= 40 * dt;
        if (dist < 1.6 && riding === "none" && inHutIdx === null) {
          hp -= 8 * dt; updateHud();
        }
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.mesh.position.distanceTo(d.mesh.position.clone().setY(0.5)) < 1.3) {
            d.hp -= (b.damage || bulletDamage);
            playHitSound();
            scene.remove(b.mesh);
            bullets.splice(j, 1);
          }
        }
        if (d.hp <= 0) {
          scene.remove(d.mesh);
          spottedDogs.splice(i, 1);
          score += 2;
          essence += 1;
          onEnemyKilled(false);
          updateHud();
        }
      }

            for (let i = bosses.length - 1; i >= 0; i--) {
        const k = bosses[i], ud = k.mesh.userData, phase = ud.phase || 0;
        if (ud.bobGroup) {
          ud.bobGroup.position.y = Math.sin(t * 2.8 + phase) * 0.35 + 0.4;
        }
        if (ud.organCore) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 4);
          ud.organCore.material.color.setHex(pulse > 0.5 ? 0xff0033 : 0x7c3aed);
        }
        const dist = k.mesh.position.distanceTo(player.position);
        if (dist < nearestDist) nearestDist = dist;
        if (dist < 22) {
          const chase = player.position.clone().sub(k.mesh.position).setY(0).normalize();
          k.mesh.position.addScaledVector(chase, k.speed * dt);
          k.mesh.rotation.y = Math.atan2(chase.x, chase.z);
        } else {
          k.mesh.position.x += k.vx * dt; k.mesh.position.z += k.vz * dt;
          if (Math.abs(k.mesh.position.x) > ARENA_HALF - 3) k.vx = -k.vx;
          if (Math.abs(k.mesh.position.z) > ARENA_HALF - 3) k.vz = -k.vz;
        }
        if (riding !== "none" && moving && dist < 3.5) k.hp -= 20 * dt;
        if (dist < 2.2 && riding === "none" && inHutIdx === null) { hp -= 10 * dt; updateHud(); }
        else if (dist < 3.0 && inHutIdx !== null) { hp -= 3 * dt; updateHud(); }

        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.mesh.position.distanceTo(k.mesh.position.clone().setY(2.0)) < 2.2) {
            k.hp -= (b.damage || bulletDamage); playHitSound(); scene.remove(b.mesh); bullets.splice(j, 1);
          }
        }
        if (k.hp <= 0) {
          scene.remove(k.mesh); bosses.splice(i, 1);
          if (k.kind === "werewolf") playWerewolfRoar();
          else playBossSound();
          onEnemyKilled(true);
          updateHud();
        }
      }
      if (bosses.length === 0) bossActive = false;

      if (nearestDist < 5.0 && now - lastScreamTime > 3800) { lastScreamTime = now; playKrasueScream(0.24); }
      else if (nearestDist < 12.0 && now - lastLaughTime > 4200) { lastLaughTime = now; playKrasueLaugh(Math.max(0.2, 1 - nearestDist / 12.0)); }

      if (hp <= 0) {
        running = false;
        finalScore.textContent = score;
        finalWave.textContent = "เวฟ " + encounterWave;
        stopTractorEngine();
        gameoverOverlay.classList.remove("hidden");
      }
    }

    // กล้องเฉียงไหล่ขวา — มองเห็นหน้า/ด้านข้างตัวละคร
    const camDist = riding === "tractor" ? 10.5 : (inHutIdx !== null ? 6.5 : 7.2);
    const camHeight = (riding === "tractor" ? 4.2 : 3.2) - pitch * 2.0;
    const lookLift = pitch * 14;
    const side = 2.4; // เยื้องขวาเพื่อเห็นหน้า
    const backX = Math.sin(yaw) * camDist + Math.cos(yaw) * side;
    const backZ = Math.cos(yaw) * camDist - Math.sin(yaw) * side;
    camera.position.set(
      player.position.x + backX,
      player.position.y + camHeight,
      player.position.z + backZ
    );
    // มองไปที่หัว/ใบหน้าตัวละคร
    camera.lookAt(
      player.position.x - Math.sin(yaw) * 1.2,
      player.position.y + 1.75 + lookLift,
      player.position.z - Math.cos(yaw) * 1.2
    );
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();


(() => {
  const radar = document.getElementById("radar-canvas");
  const rctx = radar ? radar.getContext("2d") : null;
  const dashBtn = document.getElementById("dash-btn");
  const comboEl = document.getElementById("combo-val");
  const dashEl = document.getElementById("dash-val");
  const comboPop = document.getElementById("combo-pop");
  const scoreEl = document.getElementById("score-val");
  const waveEl = document.getElementById("wave-val");

  let lastScore = 0;
  let combo = 0;
  let comboTimer = 0;
  let dashCd = 0;
  let popTimer = 0;

  function triggerComboPop(txt) {
    if (!comboPop) return;
    comboPop.textContent = txt;
    comboPop.classList.add("show");
    popTimer = 1.4;
  }

  function doDash() {
    if (dashCd > 0) return;
    dashCd = 3.2;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "ShiftLeft" }));
    setTimeout(() => window.dispatchEvent(new KeyboardEvent("keyup", { code: "ShiftLeft" })), 180);
    triggerComboPop("⚡ พุ่งหลบกระสือ!");
  }

  if (dashBtn) {
    dashBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      doDash();
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      if (dashCd <= 0) {
        dashCd = 3.2;
        triggerComboPop("⚡ พุ่งหลบกระสือ!");
      }
    }
  });

  // วาดเรดาร์นำทางรอบตัวผู้เล่น (แสดงทิศทางแบบจำลองเพื่อช่วยหาเป้าเมื่ออยู่ในป่า)
  let pulseAngle = 0;
  function tickFunLayer(now) {
    const dt = 0.05;
    if (scoreEl) {
      const curScore = parseInt(scoreEl.textContent || "0", 10) || 0;
      if (curScore > lastScore) {
        const diff = curScore - lastScore;
        lastScore = curScore;
        combo += diff;
        comboTimer = 4.5;
        triggerComboPop(`🔥 คอมโบ ${combo}x (+${diff} ปราบ)`);
      } else if (curScore < lastScore) {
        lastScore = curScore;
        combo = 0;
      }
    }

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }
    if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
    if (popTimer > 0) {
      popTimer -= dt;
      if (popTimer <= 0 && comboPop) comboPop.classList.remove("show");
    }

    if (comboEl) comboEl.textContent = String(combo);
    if (dashEl) dashEl.textContent = dashCd > 0 ? `${dashCd.toFixed(1)}s` : "พร้อม";

    if (rctx && radar) {
      const w = radar.width, h = radar.height, cx = w / 2, cy = h / 2;
      rctx.clearRect(0, 0, w, h);
      rctx.strokeStyle = "rgba(52, 211, 153, 0.35)";
      rctx.lineWidth = 1;
      rctx.beginPath();
      rctx.arc(cx, cy, 20, 0, Math.PI * 2);
      rctx.arc(cx, cy, 38, 0, Math.PI * 2);
      rctx.stroke();

      // เส้นสแกนเรดาร์
      pulseAngle += 0.06;
      rctx.strokeStyle = "rgba(52, 211, 153, 0.7)";
      rctx.beginPath();
      rctx.moveTo(cx, cy);
      rctx.lineTo(cx + Math.cos(pulseAngle) * 42, cy + Math.sin(pulseAngle) * 42);
      rctx.stroke();

      // จุดผู้เล่นตรงกลาง
      rctx.fillStyle = "#34d399";
      rctx.beginPath();
      rctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      rctx.fill();

      // จุดเป้าหมายจำลองรอบวงตาม wave
      const wv = parseInt((waveEl && waveEl.textContent) || "1", 10) || 1;
      const dots = Math.min(8, 2 + wv);
      for (let i = 0; i < dots; i++) {
        const a = pulseAngle * 0.25 + (i / dots) * Math.PI * 2;
        const dist = 16 + ((i * 11) % 22);
        rctx.fillStyle = i % 3 === 0 ? "#ef4444" : "#fde047";
        rctx.beginPath();
        rctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 2.6, 0, Math.PI * 2);
        rctx.fill();
      }
    }

    requestAnimationFrame(tickFunLayer);
  }
  requestAnimationFrame(tickFunLayer);
})();


(() => {
  // เพิ่มป้าย/ขอบเขตโซนในฉากแบบเบามาก ไม่กระทบระบบเดิม
  if (typeof scene === "undefined" || typeof THREE === "undefined") return;
  function makeZonePad(x, z, w, d, colorHex, opacity) {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity, depthWrite: false })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.02, z);
    scene.add(pad);
  }
  // โซนป่ายาง (ตะวันตก)
  makeZonePad(-48, -6, 36, 44, 0x166534, 0.14);
  // โซนป่า (เหนือ/ตะวันออก)
  makeZonePad(22, -46, 56, 36, 0x0f3d2e, 0.16);
  // โซนทุ่งนา (ใต้)
  makeZonePad(0, 32, 68, 36, 0x4d7c0f, 0.14);
})();
