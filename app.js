// ==========================================
// 1. Peaceful Tropical Music & Ocean Ambience
// ==========================================
class TropicalAudio {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.masterGain = null;
    this.musicTimer = null;
    this.noteIndex = 0;
    // C major pentatonic frequencies for peaceful marimba/kalimba melody
    this.scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    this.melodyPattern = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 5, 4, 2, 1];
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0;
    this.masterGain.connect(this.ctx.destination);

    this.setupOceanAmbience();
  }

  setupOceanAmbience() {
    // Generate 4 seconds of soft pink-like noise for ocean waves
    const bufferSize = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.0990460;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;

    // Slow LFO to simulate rolling waves
    const lfo = this.ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.14; // ~7 seconds per wave cycle

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 260;

    const oceanGain = this.ctx.createGain();
    oceanGain.gain.value = 0.35;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(oceanGain);
    oceanGain.connect(this.masterGain);

    noise.start();
    lfo.start();
  }

  playMarimbaNote(freq) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 1.45);
  }

  startMusicLoop() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = setInterval(() => {
      if (!this.isPlaying) return;
      const idx = this.melodyPattern[this.noteIndex % this.melodyPattern.length];
      this.playMarimbaNote(this.scale[idx]);
      this.noteIndex++;
    }, 650);
  }

  toggle() {
    this.init();
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    this.isPlaying = !this.isPlaying;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.isPlaying ? 0.8 : 0.0, now, 0.25);

    if (this.isPlaying && !this.musicTimer) {
      this.startMusicLoop();
    }
    return this.isPlaying;
  }
}

// ==========================================
// 2. 2D Tropical Coastal Canvas Scene
// ==========================================
const canvas = document.getElementById("coastCanvas");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;
let time = 0;
let isPlayingMode = false;
let plantedCount = 0;

// Scene entities
const clouds = Array.from({ length: 6 }, (_, i) => ({
  x: i * 280,
  y: 60 + (i % 3) * 45,
  scale: 0.7 + (i % 3) * 0.25,
  speed: 0.18 + (i % 3) * 0.08
}));

const birds = Array.from({ length: 5 }, (_, i) => ({
  x: 150 + i * 220,
  y: 90 + (i % 3) * 35,
  speed: 0.6 + (i % 2) * 0.3,
  wingPhase: i * 1.2
}));

// Mangrove planting zones (normalized x/y positions along the shore)
const plantingZones = [
  { nx: 0.18, ny: 0.64, planted: false, growth: 0 },
  { nx: 0.32, ny: 0.67, planted: false, growth: 0 },
  { nx: 0.48, ny: 0.65, planted: false, growth: 0 },
  { nx: 0.65, ny: 0.68, planted: false, growth: 0 },
  { nx: 0.80, ny: 0.64, planted: false, growth: 0 }
];

function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

// Draw helpers
function drawSkyAndSun() {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.55);
  skyGrad.addColorStop(0, "#4facfe");
  skyGrad.addColorStop(0.65, "#8de6f7");
  skyGrad.addColorStop(1, "#fff1c1");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height * 0.55);

  // Sun
  const sunX = width * 0.82;
  const sunY = height * 0.18;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 110);
  sunGlow.addColorStop(0, "rgba(255, 248, 190, 1)");
  sunGlow.addColorStop(0.4, "rgba(255, 224, 130, 0.45)");
  sunGlow.addColorStop(1, "rgba(255, 224, 130, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff7c2";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(c.scale, c.scale);
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.arc(28, -8, 32, 0, Math.PI * 2);
  ctx.arc(60, 0, 24, 0, Math.PI * 2);
  ctx.arc(30, 10, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBird(b) {
  const flap = Math.sin(time * 0.08 + b.wingPhase) * 6;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.strokeStyle = "#1d4e5f";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-10, flap);
  ctx.quadraticCurveTo(-5, -6, 0, 0);
  ctx.quadraticCurveTo(5, -6, 10, flap);
  ctx.stroke();
  ctx.restore();
}

function drawOcean() {
  const horizonY = height * 0.46;
  const shoreY = height * 0.63;

  const oceanGrad = ctx.createLinearGradient(0, horizonY, 0, shoreY + 30);
  oceanGrad.addColorStop(0, "#0b6e8f");
  oceanGrad.addColorStop(0.55, "#199fb1");
  oceanGrad.addColorStop(1, "#4fd1c5");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, horizonY, width, shoreY - horizonY + 35);

  // Animated wave crests
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const baseY = horizonY + 25 + layer * 32;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= width; x += 24) {
      const y = baseY + Math.sin(x * 0.015 + time * 0.03 + layer * 1.5) * 5;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.22 + layer * 0.1})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function drawBeach() {
  const shoreY = height * 0.62;
  const waveOffset = Math.sin(time * 0.025) * 8;

  // Wet sand / surf foam
  ctx.beginPath();
  ctx.moveTo(0, shoreY + waveOffset);
  for (let x = 0; x <= width; x += 30) {
    const y = shoreY + waveOffset + Math.sin(x * 0.01 + time * 0.02) * 8;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = "#e7cfa0";
  ctx.fill();

  // Dry golden sand
  const sandGrad = ctx.createLinearGradient(0, shoreY + 18, 0, height);
  sandGrad.addColorStop(0, "#f6dfb1");
  sandGrad.addColorStop(1, "#e8c07d");
  ctx.beginPath();
  ctx.moveTo(0, shoreY + 18);
  for (let x = 0; x <= width; x += 30) {
    const y = shoreY + 18 + Math.sin(x * 0.008) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = sandGrad;
  ctx.fill();
}

function drawHouse(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Stilts
  ctx.fillStyle = "#7a5230";
  ctx.fillRect(-26, 22, 6, 16);
  ctx.fillRect(20, 22, 6, 16);

  // House body
  ctx.fillStyle = "#fff4e0";
  ctx.fillRect(-30, -14, 60, 38);

  // Door & Window
  ctx.fillStyle = "#8c5832";
  ctx.fillRect(-8, 2, 14, 22);
  ctx.fillStyle = "#5cc8ff";
  ctx.fillRect(12, -4, 12, 12);

  // Thatched/Terracotta Roof
  ctx.beginPath();
  ctx.moveTo(-38, -12);
  ctx.lineTo(0, -40);
  ctx.lineTo(38, -12);
  ctx.closePath();
  ctx.fillStyle = "#d96b43";
  ctx.fill();

  ctx.restore();
}

function drawPalmTree(x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const sway = Math.sin(time * 0.02 + x) * 4;

  // Trunk
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(10, -35, 16 + sway, -70);
  ctx.strokeStyle = "#7c5333";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.stroke();

  // Fronds
  const topX = 16 + sway;
  const topY = -70;
  ctx.fillStyle = "#2d936c";
  const angles = [-2.5, -1.7, -0.8, 0.2, 0.9];
  angles.forEach((a) => {
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(a + sway * 0.01);
    ctx.beginPath();
    ctx.ellipse(22, 0, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.restore();
}

function drawMangroveZone(zone) {
  const x = zone.nx * width;
  const y = zone.ny * height;

  if (!zone.planted) {
    // Highlighted planting zone marker
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.06);
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = `rgba(45, 147, 108, ${0.45 + pulse * 0.45})`;
    ctx.fillStyle = `rgba(45, 147, 108, ${0.15 + pulse * 0.12})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    // Small wooden stake
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(-2, -14, 4, 14);
    ctx.restore();
  } else {
    // Grow mangrove smoothly
    if (zone.growth < 1) zone.growth = Math.min(1, zone.growth + 0.03);
    const s = zone.growth;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Prop roots
    ctx.strokeStyle = "#5c3d24";
    ctx.lineWidth = 3;
    [-14, -6, 6, 14].forEach((rx) => {
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(rx * 0.7, -4, rx, 6);
      ctx.stroke();
    });

    // Canopy
    ctx.fillStyle = "#1f7a56";
    ctx.beginPath();
    ctx.arc(-10, -24, 14, 0, Math.PI * 2);
    ctx.arc(10, -24, 14, 0, Math.PI * 2);
    ctx.arc(0, -34, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function animate() {
  time++;
  ctx.clearRect(0, 0, width, height);

  drawSkyAndSun();

  clouds.forEach((c) => {
    c.x += c.speed;
    if (c.x - 100 > width) c.x = -120;
    drawCloud(c);
  });

  birds.forEach((b) => {
    b.x += b.speed;
    if (b.x - 20 > width) b.x = -30;
    drawBird(b);
  });

  drawOcean();
  drawBeach();

  // Coastal Village Houses & Palms
  drawPalmTree(width * 0.12, height * 0.80, 1.0);
  drawHouse(width * 0.22, height * 0.81, 0.95);
  drawHouse(width * 0.76, height * 0.82, 1.05);
  drawPalmTree(width * 0.88, height * 0.81, 1.1);

  // Mangrove Planting Zones
  plantingZones.forEach(drawMangroveZone);

  requestAnimationFrame(animate);
}

animate();

// ==========================================
// 3. UI & Interactive Controls
// ==========================================
const audio = new TropicalAudio();
const soundToggle = document.getElementById("soundToggle");
const soundIconOn = document.getElementById("soundIconOn");
const soundIconOff = document.getElementById("soundIconOff");
const soundLabel = document.getElementById("soundLabel");

const introOverlay = document.getElementById("introOverlay");
const startBtn = document.getElementById("startBtn");
const howToPlayBtn = document.getElementById("howToPlayBtn");
const hud = document.getElementById("hud");
const mangroveCountEl = document.getElementById("mangroveCount");
const backToMenuBtn = document.getElementById("backToMenuBtn");

const howToPlayModal = document.getElementById("howToPlayModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalGotItBtn = document.getElementById("modalGotItBtn");

function updateSoundUI(playing) {
  soundIconOn.classList.toggle("hidden", !playing);
  soundIconOff.classList.toggle("hidden", playing);
  soundLabel.textContent = playing ? "Sound: On" : "Sound: Off";
}

soundToggle.addEventListener("click", () => {
  const playing = audio.toggle();
  updateSoundUI(playing);
});

startBtn.addEventListener("click", () => {
  isPlayingMode = true;
  introOverlay.classList.add("hidden");
  hud.classList.remove("hidden");
  canvas.style.cursor = "pointer";
  if (!audio.isPlaying) {
    const playing = audio.toggle();
    updateSoundUI(playing);
  }
});

backToMenuBtn.addEventListener("click", () => {
  isPlayingMode = false;
  hud.classList.add("hidden");
  introOverlay.classList.remove("hidden");
  canvas.style.cursor = "default";
});

howToPlayBtn.addEventListener("click", () => {
  howToPlayModal.classList.remove("hidden");
});

[closeModalBtn, modalGotItBtn].forEach((btn) => {
  btn.addEventListener("click", () => {
    howToPlayModal.classList.add("hidden");
  });
});

canvas.addEventListener("click", (e) => {
  if (!isPlayingMode) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  plantingZones.forEach((zone) => {
    if (zone.planted) return;
    const zx = zone.nx * width;
    const zy = zone.ny * height;
    const dist = Math.hypot(mx - zx, my - zy);
    if (dist < 40) {
      zone.planted = true;
      plantedCount++;
      mangroveCountEl.textContent = `Mangroves: ${plantedCount}`;
    }
  });
});
