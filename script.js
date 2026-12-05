const PIX_KEY = "wilyan.al@hotmail.com";
const TARGET_SCORE = 12;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ==========================================
// ÁUDIO SUAVE
// ==========================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;

  if (type === 'shoot') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.start(now);
    osc.stop(now + 0.09);
  } else if (type === 'hit') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523, now);
    osc.frequency.setValueAtTime(784, now + 0.06);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.18);
  } else if (type === 'bad') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(65, now + 0.22);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.start(now);
    osc.stop(now + 0.22);
  } else if (type === 'win') {
    osc.type = 'triangle';
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      osc.frequency.setValueAtTime(f, now + i * 0.1);
    });
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.start(now);
    osc.stop(now + 0.55);
  }
}

// ==========================================
// ESTADO DO MAPA INFINITO
// ==========================================
let playing = false;
let score = 0;
let distance = 0;
let frameCount = 0;
let scrollFar = 0;
let scrollNear = 0;
let scrollGround = 0;

let targets = [];
let lasers = [];
let particles = [];
let aim = { x: 0, y: 0, active: 0 };
let lastSpawn = 0;

const GROUND_Y = 540;
const PLAYER_X = 72;

const stars = Array.from({ length: 40 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * 290,
  r: Math.random() * 1.6 + 0.6,
  alpha: Math.random() * 0.7 + 0.3
}));

const farBuildings = [
  { w: 72, h: 215, color: "#13172e" },
  { w: 92, h: 265, color: "#171d38" },
  { w: 68, h: 195, color: "#13172e" },
  { w: 86, h: 245, color: "#171d38" },
  { w: 76, h: 225, color: "#13172e" }
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function startGame() {
  playing = true;
  score = 0;
  distance = 0;
  targets = [];
  lasers = [];
  particles = [];
  updateHUD();
  document.getElementById("startScreen").style.display = "none";
  requestAnimationFrame(gameLoop);
}

function skipToPix() {
  playing = false;
  document.getElementById("startScreen").style.display = "none";
  document.getElementById("endTitle").innerText = "Atalho do Pix! 🎂";
  document.getElementById("endMsg").innerText = "Pulou a patrulha direto pro presente! Vai mandar aquele Pix?";
  document.getElementById("endScreen").style.display = "flex";
}

function updateHUD() {
  document.getElementById("hudDist").innerText = `🔥 Patrulha: ${Math.floor(distance)}m`;
  document.getElementById("hudScore").innerText = `Alvos: ${score}/${TARGET_SCORE}`;
  document.getElementById("progressBar").style.width = `${Math.min(100, (score / TARGET_SCORE) * 100)}%`;
}

// ==========================================
// CENÁRIO INFINITO SUAVE (PARALLAX)
// ==========================================
function drawInfiniteWorld(speed) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  skyGrad.addColorStop(0, "#090c1c");
  skyGrad.addColorStop(0.65, "#17142e");
  skyGrad.addColorStop(1, "#2a1728");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const horizonGlow = ctx.createRadialGradient(180, GROUND_Y - 40, 20, 180, GROUND_Y - 40, 240);
  horizonGlow.addColorStop(0, "rgba(255, 115, 0, 0.22)");
  horizonGlow.addColorStop(1, "rgba(255, 115, 0, 0)");
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 180, canvas.width, GROUND_Y - 180);

  stars.forEach(s => {
    if (playing) {
      s.x -= speed * 0.08;
      if (s.x < 0) s.x = canvas.width;
    }
    ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });

  if (playing) scrollFar = (scrollFar + speed * 0.35) % 394;
  let bx = -scrollFar;
  for (let loop = 0; loop < 2; loop++) {
    farBuildings.forEach((b, idx) => {
      const by = GROUND_Y - b.h;
      ctx.fillStyle = b.color;
      roundRect(ctx, bx, by, b.w, b.h + 10, [10, 10, 0, 0]);

      ctx.fillStyle = idx % 2 === 0 ? "rgba(251, 191, 36, 0.65)" : "rgba(56, 189, 248, 0.55)";
      for (let wy = by + 20; wy < GROUND_Y - 30; wy += 28) {
        roundRect(ctx, bx + 14, wy, 7, 10, 3);
        roundRect(ctx, bx + b.w - 22, wy, 7, 10, 3);
      }
      bx += b.w + 10;
    });
  }

  if (playing) scrollNear = (scrollNear + speed * 0.85) % 220;
  for (let px = -scrollNear + 40; px < canvas.width + 60; px += 220) {
    ctx.fillStyle = "#334155";
    roundRect(ctx, px, GROUND_Y - 135, 6, 138, 3);
    roundRect(ctx, px - 6, GROUND_Y - 135, 20, 5, 3);

    const lightGlow = ctx.createRadialGradient(px + 4, GROUND_Y - 125, 2, px + 4, GROUND_Y - 70, 90);
    lightGlow.addColorStop(0, "rgba(253, 224, 71, 0.25)");
    lightGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = lightGlow;
    ctx.beginPath();
    ctx.arc(px + 4, GROUND_Y - 95, 85, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#161e31";
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);

  ctx.fillStyle = "#ff7300";
  ctx.fillRect(0, GROUND_Y, canvas.width, 4);

  if (playing) scrollGround = (scrollGround + speed) % 80;
  ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
  for (let rx = -scrollGround; rx < canvas.width + 80; rx += 80) {
    roundRect(ctx, rx, GROUND_Y + 42, 42, 6, 3);
  }
}

// ==========================================
// BONECO ESTILIZADO ARREDONDADO (VIGILANTE WIL)
// ==========================================
function drawVigilanteRunner(x, groundY) {
  const cycle = playing ? Math.floor(frameCount / 6) % 4 : 0;
  const bob = (cycle === 1 || cycle === 3) ? -3 : 0;
  const y = groundY - 72 + bob;

  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(x + 2, groundY + 4, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ff7300";
  ctx.beginPath();
  ctx.moveTo(x - 10, y);
  ctx.lineTo(x + 10, y);
  ctx.lineTo(x, y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(x, y - 17, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f1c29b";
  roundRect(ctx, x - 11, y + 2, 23, 24, 9);

  ctx.fillStyle = "#3b2314";
  roundRect(ctx, x - 13, y, 25, 10, 6);
  roundRect(ctx, x - 14, y + 4, 7, 14, 4);

  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(x + 7, y + 13, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#7c4d2b";
  roundRect(ctx, x - 10, y + 17, 22, 10, 5);
  roundRect(ctx, x + 2, y + 16, 10, 4, 2);

  ctx.fillStyle = "#111827";
  roundRect(ctx, x - 13, y + 27, 26, 25, 8);
  ctx.fillStyle = "#1f2937";
  roundRect(ctx, x - 11, y + 28, 23, 22, 6);

  ctx.fillStyle = "#38bdf8";
  roundRect(ctx, x + 3, y + 32, 6, 8, 2);

  ctx.fillStyle = "#0f172a";
  if (cycle === 0 || cycle === 2) {
    roundRect(ctx, x - 8, y + 50, 8, 19, 4);
    roundRect(ctx, x + 2, y + 50, 8, 19, 4);
  } else if (cycle === 1) {
    roundRect(ctx, x - 14, y + 48, 8, 17, 4);
    roundRect(ctx, x + 8, y + 47, 8, 17, 4);
  } else {
    roundRect(ctx, x + 6, y + 48, 8, 17, 4);
    roundRect(ctx, x - 12, y + 47, 8, 17, 4);
  }

  ctx.fillStyle = "#111827";
  roundRect(ctx, x - 2, y + 33, 18, 7, 3.5);
  ctx.fillStyle = "#475569";
  roundRect(ctx, x + 14, y + 31, 13, 6, 3);
  ctx.fillStyle = "#ff7300";
  ctx.beginPath();
  ctx.arc(x + 27, y + 34, 3, 0, Math.PI * 2);
  ctx.fill();
}

// ==========================================
// ALVOS EM ORBES LUMINOSAS E TIROS
// ==========================================
function spawnTarget() {
  const isBad = Math.random() < 0.30;
  const emojisGood = ["🎂", "🍻", "🎁"];
  const emoji = isBad ? "📄" : emojisGood[Math.floor(Math.random() * emojisGood.length)];

  targets.push({
    x: canvas.width + 25,
    y: 125 + Math.random() * (GROUND_Y - 200),
    baseY: 0,
    radius: 23,
    vx: -(2.6 + Math.random() * 1.8 + (score * 0.12)),
    waveOffset: Math.random() * Math.PI * 2,
    isBad,
    emoji
  });
  targets[targets.length - 1].baseY = targets[targets.length - 1].y;
}

function createExplosion(x, y, color) {
  for (let i = 0; i < 16; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      r: Math.random() * 3 + 2,
      color,
      life: 24
    });
  }
}

function handleShot(clientX, clientY) {
  if (!playing) return;
  const rect = canvas.getBoundingClientRect();
  const x = (clientX - rect.left) * (canvas.width / rect.width);
  const y = (clientY - rect.top) * (canvas.height / rect.height);

  aim = { x, y, active: 12 };
  playSound('shoot');

  lasers.push({
    x1: PLAYER_X + 27,
    y1: GROUND_Y - 38,
    x2: x,
    y2: y,
    life: 7
  });

  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    const dist = Math.hypot(x - t.x, y - t.y);

    if (dist <= 38) {
      if (t.isBad) {
        playSound('bad');
        score = Math.max(0, score - 1);
        createExplosion(t.x, t.y, "#ef4444");
      } else {
        playSound('hit');
        score++;
        createExplosion(t.x, t.y, "#fbbf24");
      }
      targets.splice(i, 1);
      updateHUD();

      if (score >= TARGET_SCORE) {
        finishGame();
      }
      break;
    }
  }
}

canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  handleShot(e.clientX, e.clientY);
});

// ==========================================
// LOOP PRINCIPAL
// ==========================================
function gameLoop(timestamp) {
  if (!playing) return;
  frameCount++;

  const speed = 3.2 + (score * 0.15);
  distance += speed * 0.08;
  updateHUD();

  drawInfiniteWorld(speed);

  if (timestamp - lastSpawn > 850) {
    spawnTarget();
    lastSpawn = timestamp;
  }

  ctx.font = "28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    t.x += t.vx;
    t.y = t.baseY + Math.sin(frameCount * 0.06 + t.waveOffset) * 18;

    ctx.fillStyle = t.isBad ? "rgba(239, 68, 68, 0.25)" : "rgba(34, 197, 94, 0.22)";
    ctx.strokeStyle = t.isBad ? "rgba(239, 68, 68, 0.7)" : "rgba(74, 222, 128, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillText(t.emoji, t.x, t.y + 2);

    if (t.x < -40) {
      targets.splice(i, 1);
    }
  }

  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i];
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(l.x1, l.y1);
    ctx.lineTo(l.x2, l.y2);
    ctx.stroke();
    l.life--;
    if (l.life <= 0) lasers.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }

  drawVigilanteRunner(PLAYER_X, GROUND_Y);

  if (aim.active > 0) {
    ctx.strokeStyle = "#ff7300";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 3, 0, Math.PI * 2);
    ctx.fill();
    aim.active--;
  }

  requestAnimationFrame(gameLoop);
}

// ==========================================
// TELA FINAL E BOTÃO FUJÃO
// ==========================================
function finishGame() {
  playing = false;
  playSound('win');
  document.getElementById("endTitle").innerText = "Missão Cumprida! 🏆";
  document.getElementById("endMsg").innerText = "Patrulha concluída com sucesso! Vai mandar aquele Pix de aniversário?";
  document.getElementById("endScreen").style.display = "flex";
}

const frasesFuga = [
  "Errou o tiro! 😂",
  "Mão de vaca! 🐮",
  "Tenta de novo!",
  "Escorregou! 😜",
  "Clica no verde!"
];

function dodgeButton() {
  const btn = document.getElementById("btnNo");
  const container = document.getElementById("container");
  const rect = container.getBoundingClientRect();

  const maxX = rect.width - btn.offsetWidth - 20;
  const maxY = rect.height - btn.offsetHeight - 20;

  const rx = Math.max(12, Math.floor(Math.random() * maxX));
  const ry = Math.max(12, Math.floor(Math.random() * maxY));

  btn.style.position = "absolute";
  btn.style.width = "auto";
  btn.style.padding = "12px 18px";
  btn.style.left = rx + "px";
  btn.style.top = ry + "px";
  btn.innerText = frasesFuga[Math.floor(Math.random() * frasesFuga.length)];
  playSound('bad');
}

function showPix() {
  playSound('win');
  document.getElementById("choiceArea").style.display = "none";
  document.getElementById("btnNo").style.display = "none";
  document.getElementById("endMsg").innerText = "Valeu pelo presente! Deus abençoe! 🙌";
  document.getElementById("pixArea").style.display = "block";
}

function copyPix() {
  navigator.clipboard.writeText(PIX_KEY);
  const btn = document.getElementById("btnCopy");
  btn.innerText = "✅ Pix Copiado!";
  btn.style.background = "linear-gradient(135deg, #22c55e, #10b981)";
}

// Tela inicial estática
drawInfiniteWorld(0);
drawVigilanteRunner(PLAYER_X, GROUND_Y);
