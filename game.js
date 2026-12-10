"use strict";

const startButton = document.getElementById("startButton");
const helpButton = document.getElementById("helpButton");
const closeHelpButton = document.getElementById("closeHelpButton");
const acknowledgeButton = document.getElementById("acknowledgeButton");
const helpModal = document.getElementById("helpModal");
const statusText = document.getElementById("statusText");
const statusMessage = document.getElementById("statusMessage");
const startButtonLabel = document.getElementById("startButtonLabel");
const pauseButton = document.getElementById("pauseButton");
const soundToggleButton = document.getElementById("soundToggleButton");
const soundToggleLabel = document.getElementById("soundToggleLabel");
const pauseSoundToggleButton = document.getElementById("pauseSoundToggleButton");
const pauseSoundToggleLabel = document.getElementById("pauseSoundToggleLabel");
const buildBarrierButton = document.getElementById("buildBarrierButton");
const barrierCooldownValue = document.getElementById("barrierCooldownValue");
const scoreValue = document.getElementById("scoreValue");
const bestScoreValue = document.getElementById("bestScoreValue");
const livesValue = document.getElementById("livesValue");
const waveValue = document.getElementById("waveValue");
const survivalTimeValue = document.getElementById("survivalTimeValue");
const waveAnnouncement = document.getElementById("waveAnnouncement");
const waveAnnouncementTitle = document.getElementById("waveAnnouncementTitle");
const waveAnnouncementDetail = document.getElementById("waveAnnouncementDetail");
const missionStateScreen = document.getElementById("missionStateScreen");
const pauseScreen = document.getElementById("pauseScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const victoryScreen = document.getElementById("victoryScreen");
const resumeMissionButton = document.getElementById("resumeMissionButton");
const pauseMainMenuButton = document.getElementById("pauseMainMenuButton");
const restartMissionButton = document.getElementById("restartMissionButton");
const returnToMenuButton = document.getElementById("returnToMenuButton");
const victoryRestartButton = document.getElementById("victoryRestartButton");
const victoryMenuButton = document.getElementById("victoryMenuButton");
const finalScoreValue = document.getElementById("finalScoreValue");
const finalBestScoreValue = document.getElementById("finalBestScoreValue");
const finalWavesValue = document.getElementById("finalWavesValue");
const victoryScoreValue = document.getElementById("victoryScoreValue");
const victoryBestScoreValue = document.getElementById("victoryBestScoreValue");
const victoryWavesValue = document.getElementById("victoryWavesValue");
const victoryCopy = document.getElementById("victoryCopy");
const stationHealthValue = document.getElementById("stationHealthValue");
const stationHealthMeter = document.getElementById("stationHealthMeter");
const stationHealthBar = document.getElementById("stationHealthBar");
const stationCondition = document.getElementById("stationCondition");
const integrityDisplay = document.querySelector(".footer-coordinates");
const missionScene = document.querySelector(".mission-scene");
const gameCanvas = document.getElementById("gameCanvas");
const gameContext = gameCanvas.getContext("2d");

if (!gameContext) {
  throw new Error("Canvas 2D is not available in this browser.");
}

const backgroundCanvas = document.createElement("canvas");
const backgroundContext = backgroundCanvas.getContext("2d");
const stationCanvas = document.createElement("canvas");
const stationContext = stationCanvas.getContext("2d");

if (!backgroundContext || !stationContext) {
  throw new Error("Unable to initialize the space scene canvases.");
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const scene = {
  width: 0,
  height: 0,
  pixelRatio: 1,
  stars: [],
  stationX: 0,
  stationY: 0,
  stationScale: 0,
  stationCacheWidth: 0,
  stationCacheHeight: 0,
  protectionRadius: 0,
};

const METEOR_TYPES = [
  {
    name: "cinder",
    weight: 4,
    pointCount: 10,
    surface: "cratered",
    glow: "rgba(255, 91, 35, 0.8)",
    glowInner: "rgba(255, 91, 35, 0.24)",
    particle: "255, 145, 75",
    damage: 30,
    points: 100,
    speedMultiplier: 0.86,
    shadow: "#ff5226",
    rim: "#ff9b55",
    highlight: "#ffc27a",
    body: "#bf4528",
    dark: "#552323",
    detail: "#ffd08b",
  },
  {
    name: "ferric",
    weight: 3,
    pointCount: 9,
    surface: "fractured",
    glow: "rgba(255, 54, 42, 0.78)",
    glowInner: "rgba(255, 54, 42, 0.24)",
    particle: "255, 100, 76",
    damage: 36,
    points: 140,
    speedMultiplier: 1,
    shadow: "#ff3934",
    rim: "#ff765b",
    highlight: "#ffad77",
    body: "#a83231",
    dark: "#421e2a",
    detail: "#ffc093",
  },
  {
    name: "flare",
    weight: 3,
    pointCount: 12,
    surface: "spiked",
    glow: "rgba(255, 133, 34, 0.82)",
    glowInner: "rgba(255, 133, 34, 0.24)",
    particle: "255, 188, 81",
    damage: 42,
    points: 180,
    speedMultiplier: 1.18,
    shadow: "#ff8b22",
    rim: "#ffc04e",
    highlight: "#ffe08a",
    body: "#c75725",
    dark: "#57251c",
    detail: "#fff0a5",
  },
];

const HEAVY_METEOR_TYPE = {
  name: "bulwark",
  pointCount: 11,
  surface: "fractured",
  glow: "rgba(255, 188, 58, 0.86)",
  glowInner: "rgba(255, 135, 32, 0.32)",
  particle: "255, 197, 93",
  damage: 55,
  points: 300,
  speedMultiplier: 0.72,
  shadow: "#ff9c2c",
  rim: "#ffc75d",
  highlight: "#fff0a0",
  body: "#b65a27",
  dark: "#51271e",
  detail: "#fff2af",
  isHeavy: true,
};

const METEOR_LIMIT = 7;
const PARTICLE_LIMIT = 220;
const BARRIER_LIMIT = 3;
const BARRIER_DURABILITY = 3;
const BARRIER_LIFETIME = 15;
const BARRIER_COOLDOWN = 5;
const WAVE_DURATION_SECONDS = 20;
const FINAL_WAVE = 5;
const WAVE_OBJECTIVES = [
  "OBJECTIVE: SURVIVE INITIAL CONTACTS",
  "OBJECTIVE: HOLD THE LINE • 20 SEC",
  "OBJECTIVE: BLOCK HEAVIES • 20 SEC",
  "OBJECTIVE: PROTECT HELIOS • 20 SEC",
  "FINAL OBJECTIVE: STOP THE HEAVIES",
];
const BEST_SCORE_STORAGE_KEY = "meteorEngineerBestScore";
let bestScore = loadBestScore();
let waveAnnouncementTimeout = null;
let audioContext = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let musicSource = null;
let ambientMusicBuffer = null;
let soundMuted = false;
const activeSoundVoices = new Set();
const mission = {
  state: "menu",
  nextSpawnAt: Infinity,
  meteors: [],
  particles: [],
  damageEffects: [],
  nextMeteorId: 1,
  elapsedSeconds: 0,
  displayedElapsedSecond: -1,
  nextWaveAt: WAVE_DURATION_SECONDS,
  stationHealth: 100,
  lives: 3,
  wave: 1,
  score: 0,
  spawnRemainingMs: 0,
  barriers: [],
  barrierEffects: [],
  barrierCooldownRemaining: 0,
  placementMode: false,
  placementLocked: false,
  previewPosition: null,
};

let animationFrameId = null;
let lastFrameTime = null;

function createRandomGenerator(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function createStars(count) {
  const random = createRandomGenerator(73021);
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    size: 0.45 + random() * 1.15,
    phase: random() * Math.PI * 2,
    speed: 0.55 + random() * 1.5,
    brightness: 0.3 + random() * 0.55,
  }));
}

scene.stars = createStars(150);

function drawPlanet(context, x, y, radius, colors, rotation) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);

  context.beginPath();
  context.ellipse(0, 0, radius * 1.7, radius * 0.42, 0, 0, Math.PI * 2);
  context.strokeStyle = colors.ring;
  context.lineWidth = Math.max(1, radius * 0.045);
  context.stroke();

  const planetGradient = context.createRadialGradient(
    -radius * 0.38,
    -radius * 0.42,
    radius * 0.06,
    0,
    0,
    radius,
  );
  planetGradient.addColorStop(0, colors.highlight);
  planetGradient.addColorStop(0.55, colors.mid);
  planetGradient.addColorStop(1, colors.shadow);
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fillStyle = planetGradient;
  context.fill();

  context.save();
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.clip();
  context.globalAlpha = 0.24;
  context.strokeStyle = colors.highlight;
  context.lineWidth = Math.max(1, radius * 0.12);
  for (let band = -2; band <= 2; band += 1) {
    context.beginPath();
    context.ellipse(0, band * radius * 0.28, radius * 0.88, radius * 0.12, 0, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();

  context.beginPath();
  context.ellipse(0, 0, radius * 1.7, radius * 0.42, 0, Math.PI * 1.02, Math.PI * 1.98);
  context.strokeStyle = colors.ring;
  context.lineWidth = Math.max(1, radius * 0.045);
  context.stroke();
  context.restore();
}

function drawBackground(context, width, height) {
  const baseGradient = context.createLinearGradient(0, 0, width, height);
  baseGradient.addColorStop(0, "#050914");
  baseGradient.addColorStop(0.52, "#091529");
  baseGradient.addColorStop(1, "#07101f");
  context.fillStyle = baseGradient;
  context.fillRect(0, 0, width, height);

  const nebulaX = width * 0.72;
  const nebulaY = height * 0.46;
  const nebulaRadius = Math.max(width, height) * 0.68;
  const blueNebula = context.createRadialGradient(nebulaX, nebulaY, 0, nebulaX, nebulaY, nebulaRadius);
  blueNebula.addColorStop(0, "rgba(25, 117, 168, 0.2)");
  blueNebula.addColorStop(0.48, "rgba(29, 66, 122, 0.12)");
  blueNebula.addColorStop(1, "rgba(5, 9, 20, 0)");
  context.fillStyle = blueNebula;
  context.fillRect(0, 0, width, height);

  const violetX = width * 0.87;
  const violetY = height * 0.2;
  const violetRadius = Math.min(width, height) * 0.48;
  const violetNebula = context.createRadialGradient(violetX, violetY, 0, violetX, violetY, violetRadius);
  violetNebula.addColorStop(0, "rgba(100, 67, 151, 0.14)");
  violetNebula.addColorStop(1, "rgba(66, 53, 117, 0)");
  context.fillStyle = violetNebula;
  context.fillRect(0, 0, width, height);

  const distantPlanetRadius = Math.min(width, height) * 0.085;
  const planetEdge = distantPlanetRadius * 1.7 + 8;
  const planetX = Math.max(planetEdge, Math.min(width - planetEdge, width * 0.86));
  const planetY = Math.max(distantPlanetRadius + 14, height * 0.2);
  drawPlanet(context, planetX, planetY, distantPlanetRadius, {
    highlight: "#92cbe0",
    mid: "#385b83",
    shadow: "#111b37",
    ring: "rgba(155, 208, 235, 0.34)",
  }, -0.22);

  const moonRadius = Math.max(7, Math.min(width, height) * 0.022);
  const moonX = Math.min(width - moonRadius - 18, width * 0.93);
  const moonY = Math.min(height - moonRadius - 18, height * 0.8);
  const moonGradient = context.createRadialGradient(
    moonX - moonRadius * 0.3,
    moonY - moonRadius * 0.3,
    1,
    moonX,
    moonY,
    moonRadius,
  );
  moonGradient.addColorStop(0, "#b8d6e8");
  moonGradient.addColorStop(1, "#263753");
  context.beginPath();
  context.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
  context.fillStyle = moonGradient;
  context.fill();
}

function drawSolarPanel(context, centerX, centerY, width, height, skew) {
  const left = centerX - width / 2;
  const right = centerX + width / 2;
  const top = centerY - height / 2;

  context.beginPath();
  context.moveTo(left + skew, top);
  context.lineTo(right + skew, top);
  context.lineTo(right - skew, top + height);
  context.lineTo(left - skew, top + height);
  context.closePath();

  const panelGradient = context.createLinearGradient(left, top, right, top + height);
  panelGradient.addColorStop(0, "#154c79");
  panelGradient.addColorStop(0.5, "#102e55");
  panelGradient.addColorStop(1, "#0b1c3b");
  context.fillStyle = panelGradient;
  context.fill();
  context.strokeStyle = "rgba(119, 222, 255, 0.76)";
  context.lineWidth = 0.018;
  context.stroke();

  context.beginPath();
  for (let column = 1; column < 5; column += 1) {
    const x = left + (width * column) / 5;
    context.moveTo(x + skew * 0.3, top + 0.02);
    context.lineTo(x - skew * 0.3, top + height - 0.02);
  }
  context.moveTo(left, centerY);
  context.lineTo(right, centerY);
  context.strokeStyle = "rgba(102, 207, 255, 0.42)";
  context.lineWidth = 0.012;
  context.stroke();
}

function drawRoundedRect(context, x, y, width, height, radius) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.lineTo(x + width - corner, y);
  context.quadraticCurveTo(x + width, y, x + width, y + corner);
  context.lineTo(x + width, y + height - corner);
  context.quadraticCurveTo(x + width, y + height, x + width - corner, y + height);
  context.lineTo(x + corner, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - corner);
  context.lineTo(x, y + corner);
  context.quadraticCurveTo(x, y, x + corner, y);
  context.closePath();
}

function drawStation(context, centerX, centerY, scale) {
  context.save();
  context.translate(centerX, centerY);
  context.scale(scale, scale);

  const ringGradient = context.createLinearGradient(-0.65, -0.9, 0.65, 0.9);
  ringGradient.addColorStop(0, "#426d92");
  ringGradient.addColorStop(0.5, "#a6daef");
  ringGradient.addColorStop(1, "#31516f");
  context.beginPath();
  context.ellipse(0, 0, 0.64, 0.92, -0.12, 0, Math.PI * 2);
  context.strokeStyle = ringGradient;
  context.lineWidth = 0.105;
  context.stroke();

  context.beginPath();
  context.ellipse(0, 0, 0.56, 0.83, -0.12, 0, Math.PI * 2);
  context.strokeStyle = "rgba(114, 226, 255, 0.3)";
  context.lineWidth = 0.025;
  context.stroke();

  context.lineCap = "round";
  context.lineWidth = 0.105;
  context.strokeStyle = "#718ca9";
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(side * 0.43, -0.1);
    context.lineTo(side * 0.95, -0.36);
    context.moveTo(side * 0.43, 0.1);
    context.lineTo(side * 0.95, 0.36);
    context.stroke();

    drawSolarPanel(context, side * 1.72, -0.37, 1.25, 0.5, side * 0.08);
    drawSolarPanel(context, side * 1.72, 0.37, 1.25, 0.5, side * 0.08);
  }

  context.strokeStyle = "#91afc8";
  context.lineWidth = 0.1;
  context.beginPath();
  context.moveTo(0, -0.58);
  context.lineTo(0, -0.96);
  context.moveTo(0, 0.58);
  context.lineTo(0, 0.96);
  context.stroke();

  const moduleGradient = context.createLinearGradient(-0.28, 0, 0.28, 0);
  moduleGradient.addColorStop(0, "#263c5a");
  moduleGradient.addColorStop(0.5, "#9ab5cb");
  moduleGradient.addColorStop(1, "#324969");
  for (const moduleY of [-1.02, 1.02]) {
    drawRoundedRect(context, -0.27, moduleY - 0.16, 0.54, 0.32, 0.09);
    context.fillStyle = moduleGradient;
    context.fill();
    context.strokeStyle = "rgba(204, 239, 255, 0.72)";
    context.lineWidth = 0.018;
    context.stroke();
    context.beginPath();
    context.arc(0, moduleY, 0.075, 0, Math.PI * 2);
    context.fillStyle = "#55c8e8";
    context.fill();
  }

  const hullGradient = context.createLinearGradient(0, -0.4, 0, 0.4);
  hullGradient.addColorStop(0, "#d0e5f1");
  hullGradient.addColorStop(0.3, "#829bb3");
  hullGradient.addColorStop(0.72, "#405772");
  hullGradient.addColorStop(1, "#24354f");
  drawRoundedRect(context, -0.76, -0.34, 1.52, 0.68, 0.17);
  context.fillStyle = hullGradient;
  context.fill();
  context.strokeStyle = "rgba(226, 246, 255, 0.9)";
  context.lineWidth = 0.025;
  context.stroke();

  drawRoundedRect(context, -0.38, -0.24, 0.76, 0.48, 0.11);
  context.fillStyle = "#132b49";
  context.fill();
  context.strokeStyle = "rgba(109, 232, 255, 0.78)";
  context.lineWidth = 0.025;
  context.stroke();

  for (const coreX of [-0.19, 0.19]) {
    const coreGradient = context.createRadialGradient(coreX - 0.025, -0.04, 0.01, coreX, 0, 0.13);
    coreGradient.addColorStop(0, "#f1ffff");
    coreGradient.addColorStop(0.22, "#9af6ff");
    coreGradient.addColorStop(0.58, "#32cfff");
    coreGradient.addColorStop(1, "rgba(30, 132, 218, 0.08)");
    context.beginPath();
    context.arc(coreX, 0, 0.105, 0, Math.PI * 2);
    context.fillStyle = coreGradient;
    context.fill();
    context.strokeStyle = "rgba(208, 252, 255, 0.92)";
    context.lineWidth = 0.018;
    context.stroke();
  }

  context.lineWidth = 0.025;
  context.strokeStyle = "rgba(205, 235, 249, 0.8)";
  for (const portX of [-0.61, 0.61]) {
    context.beginPath();
    context.arc(portX, 0, 0.105, 0, Math.PI * 2);
    context.fillStyle = "#172b45";
    context.fill();
    context.stroke();
    context.beginPath();
    context.arc(portX, 0, 0.048, 0, Math.PI * 2);
    context.fillStyle = "#68dff5";
    context.fill();
  }

  context.beginPath();
  context.moveTo(-0.52, -0.27);
  context.lineTo(-0.42, -0.43);
  context.lineTo(0.42, -0.43);
  context.lineTo(0.52, -0.27);
  context.closePath();
  context.fillStyle = "#667f9c";
  context.fill();
  context.strokeStyle = "rgba(194, 235, 255, 0.75)";
  context.lineWidth = 0.018;
  context.stroke();

  context.restore();
}

function drawProtectionZone(context, centerX, centerY, radius, time) {
  context.save();
  const zoneGradient = context.createRadialGradient(centerX, centerY, radius * 0.54, centerX, centerY, radius);
  zoneGradient.addColorStop(0, "rgba(54, 154, 218, 0.012)");
  zoneGradient.addColorStop(0.82, "rgba(63, 180, 236, 0.035)");
  zoneGradient.addColorStop(1, "rgba(57, 193, 255, 0.13)");
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, Math.PI * 2);
  context.fillStyle = zoneGradient;
  context.fill();

  context.setLineDash([5, 11]);
  context.lineDashOffset = prefersReducedMotion ? 0 : -time * 0.004;
  context.lineWidth = 1.1;
  context.strokeStyle = "rgba(103, 221, 255, 0.58)";
  context.stroke();
  context.setLineDash([]);

  context.beginPath();
  context.arc(centerX, centerY, radius - 5, 0, Math.PI * 2);
  context.lineWidth = 1;
  context.strokeStyle = "rgba(103, 221, 255, 0.12)";
  context.stroke();

  const markerCount = 12;
  for (let marker = 0; marker < markerCount; marker += 1) {
    const angle = (Math.PI * 2 * marker) / markerCount;
    const innerRadius = radius - (marker % 3 === 0 ? 10 : 5);
    context.beginPath();
    context.moveTo(centerX + Math.cos(angle) * innerRadius, centerY + Math.sin(angle) * innerRadius);
    context.lineTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
    context.strokeStyle = marker % 3 === 0 ? "rgba(117, 229, 255, 0.72)" : "rgba(117, 229, 255, 0.3)";
    context.lineWidth = marker % 3 === 0 ? 1.4 : 0.8;
    context.stroke();
  }
  context.restore();
}

function drawStars(context, time) {
  for (const star of scene.stars) {
    const twinkle = prefersReducedMotion ? 1 : 0.58 + Math.sin(time * 0.001 * star.speed + star.phase) * 0.36;
    context.globalAlpha = star.brightness * twinkle;
    context.fillStyle = star.size > 1.25 ? "#dff9ff" : "#b9d9f4";
    context.beginPath();
    context.arc(star.x * scene.width, star.y * scene.height, star.size, 0, Math.PI * 2);
    context.fill();

    if (star.size > 1.35) {
      context.globalAlpha *= 0.42;
      context.fillRect(star.x * scene.width - 2.4, star.y * scene.height - 0.45, 4.8, 0.9);
      context.fillRect(star.x * scene.width - 0.45, star.y * scene.height - 2.4, 0.9, 4.8);
    }
  }
  context.globalAlpha = 1;
}

function drawEnergyPulse(context, time) {
  const pulse = prefersReducedMotion ? 1 : 0.82 + (Math.sin(time * 0.0025) + 1) * 0.16;
  const corePositions = [-0.19, 0.19];
  for (const coreX of corePositions) {
    const x = scene.stationX + coreX * scene.stationScale;
    const y = scene.stationY;
    const radius = scene.stationScale * 0.18 * pulse;
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, "rgba(118, 247, 255, 0.28)");
    glow.addColorStop(0.36, "rgba(61, 208, 255, 0.13)");
    glow.addColorStop(1, "rgba(39, 151, 255, 0)");
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = glow;
    context.fill();
  }

  const lights = [
    [-1.76, -0.37], [-1.76, 0.37], [1.76, -0.37], [1.76, 0.37],
    [0, -1.02], [0, 1.02], [-0.62, 0], [0.62, 0],
  ];
  lights.forEach(([x, y], index) => {
    const flicker = prefersReducedMotion ? 0.72 : 0.52 + (Math.sin(time * 0.003 + index * 1.7) + 1) * 0.22;
    context.globalAlpha = flicker;
    context.beginPath();
    context.arc(
      scene.stationX + x * scene.stationScale,
      scene.stationY + y * scene.stationScale,
      Math.max(1.4, scene.stationScale * 0.022),
      0,
      Math.PI * 2,
    );
    context.fillStyle = index < 4 ? "#83eaff" : "#b8f8ff";
    context.fill();
  });
  context.globalAlpha = 1;
}

function randomBetween(minimum, maximum) {
  return minimum + Math.random() * (maximum - minimum);
}

function loadBestScore() {
  const savedScore = Number(window.localStorage.getItem(BEST_SCORE_STORAGE_KEY));
  return Number.isSafeInteger(savedScore) && savedScore > 0 ? savedScore : 0;
}

function formatScore(score) {
  return String(score).padStart(6, "0");
}

function updateScoreHud() {
  scoreValue.textContent = formatScore(mission.score);
  bestScoreValue.textContent = formatScore(bestScore);
}

function awardScore(points) {
  const award = Math.max(0, Math.floor(points));
  if (!award) {
    return;
  }

  mission.score += award;
  if (mission.score > bestScore) {
    bestScore = mission.score;
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(bestScore));
  }
  updateScoreHud();
}

function updateSurvivalClock() {
  const elapsedSecond = Math.max(0, Math.floor(mission.elapsedSeconds));
  if (elapsedSecond === mission.displayedElapsedSecond) {
    return;
  }

  mission.displayedElapsedSecond = elapsedSecond;
  const minutes = Math.floor(elapsedSecond / 60);
  const seconds = elapsedSecond % 60;
  survivalTimeValue.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function showWaveAnnouncement(wave, survivalBonus = null) {
  waveAnnouncementTitle.textContent = `WAVE ${String(wave).padStart(2, "0")}`;
  if (survivalBonus !== null) {
    waveAnnouncementDetail.textContent = wave === FINAL_WAVE
      ? `FINAL WAVE CLEARED • BONUS +${survivalBonus.toLocaleString("en-US")}`
      : `${WAVE_OBJECTIVES[wave - 1]} • BONUS +${survivalBonus.toLocaleString("en-US")}`;
  } else {
    waveAnnouncementDetail.textContent = WAVE_OBJECTIVES[wave - 1];
  }
  window.clearTimeout(waveAnnouncementTimeout);
  waveAnnouncement.hidden = true;
  waveAnnouncement.hidden = false;
  waveAnnouncementTimeout = window.setTimeout(() => {
    waveAnnouncement.hidden = true;
    waveAnnouncementTimeout = null;
  }, 2800);
}

function createAmbientMusicBuffer(context) {
  const duration = 16;
  const sampleRate = context.sampleRate;
  const frameCount = Math.ceil(sampleRate * duration);
  const buffer = context.createBuffer(2, frameCount, sampleRate);
  const chords = [
    [55, 82.41, 110, 164.81],
    [49, 73.42, 98, 146.83],
    [43.65, 65.41, 87.31, 130.81],
    [52, 77.78, 103.83, 155.56],
  ];
  const voiceLevels = [0.34, 0.2, 0.12, 0.07];

  for (let channel = 0; channel < 2; channel += 1) {
    const channelData = buffer.getChannelData(channel);
    const tuning = channel === 0 ? 0.998 : 1.002;
    for (let frame = 0; frame < frameCount; frame += 1) {
      const time = frame / sampleRate;
      const chordPosition = time / 4;
      const chordIndex = Math.floor(chordPosition) % chords.length;
      const chordTime = time % 4;
      const edgeFade = Math.max(0, Math.min(1, chordTime / 0.22, (4 - chordTime) / 0.22));
      const envelope = edgeFade * edgeFade * (3 - 2 * edgeFade);
      let sample = 0;

      for (let voice = 0; voice < voiceLevels.length; voice += 1) {
        sample += Math.sin(2 * Math.PI * chords[chordIndex][voice] * tuning * time) * voiceLevels[voice];
      }

      const slowDrift = 0.84 + Math.sin(2 * Math.PI * time / 11) * 0.16;
      channelData[frame] = sample * envelope * slowDrift * 0.22;
    }
  }
  return buffer;
}

function initializeAudio() {
  if (!audioContext) {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      statusText.textContent = "WEB AUDIO UNAVAILABLE - GAMEPLAY CONTINUES";
      return false;
    }

    audioContext = new AudioContextConstructor();
    masterGain = audioContext.createGain();
    musicGain = audioContext.createGain();
    sfxGain = audioContext.createGain();
    masterGain.gain.value = soundMuted ? 0 : 1;
    musicGain.gain.value = 0.0001;
    sfxGain.gain.value = 0.48;
    musicGain.connect(masterGain);
    sfxGain.connect(masterGain);
    masterGain.connect(audioContext.destination);
    ambientMusicBuffer = createAmbientMusicBuffer(audioContext);
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      statusText.textContent = "AUDIO COULD NOT START - GAMEPLAY CONTINUES";
      console.error("Unable to resume the Web Audio context.", error);
    });
  }
  return true;
}

function startMusic() {
  if (!initializeAudio() || mission.state !== "running" || musicSource) {
    return;
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  source.buffer = ambientMusicBuffer;
  source.loop = true;
  filter.type = "lowpass";
  filter.frequency.value = 900;
  source.connect(filter);
  filter.connect(musicGain);

  const now = audioContext.currentTime;
  musicGain.gain.cancelScheduledValues(now);
  musicGain.gain.setValueAtTime(0.0001, now);
  musicGain.gain.linearRampToValueAtTime(0.16, now + 1.8);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
  };
  source.start(now);
  musicSource = source;
}

function stopMusic() {
  if (!audioContext || !musicSource) {
    return;
  }

  const source = musicSource;
  musicSource = null;
  const now = audioContext.currentTime;
  musicGain.gain.cancelScheduledValues(now);
  musicGain.gain.setValueAtTime(musicGain.gain.value, now);
  musicGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
  source.stop(now + 0.2);
}

function stopActiveSoundEffects() {
  if (!audioContext) {
    return;
  }

  const now = audioContext.currentTime;
  for (const voice of activeSoundVoices) {
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0.0001, now, 0.015);
    voice.oscillator.stop(now + 0.06);
  }
}

function playTone(frequency, endingFrequency, duration, volume, waveform, delay = 0) {
  if (!audioContext || soundMuted) {
    return;
  }

  const startAt = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endingFrequency), startAt + duration);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.max(700, frequency * 2.5), startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(sfxGain);

  const voice = { oscillator, filter, gain };
  activeSoundVoices.add(voice);
  oscillator.onended = () => {
    activeSoundVoices.delete(voice);
    oscillator.disconnect();
    filter.disconnect();
    gain.disconnect();
  };
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.025);
}

function playSoundEffect(effect) {
  if (soundMuted || !initializeAudio()) {
    return;
  }

  switch (effect) {
    case "meteorSpawn":
      playTone(310, 620, 0.14, 0.045, "sine");
      playTone(620, 330, 0.2, 0.025, "triangle", 0.035);
      break;
    case "barrierBuild":
      playTone(330, 660, 0.3, 0.075, "triangle");
      playTone(495, 990, 0.38, 0.045, "sine", 0.055);
      break;
    case "barrierHit":
      playTone(880, 230, 0.16, 0.08, "sawtooth");
      playTone(1320, 440, 0.12, 0.035, "sine", 0.01);
      break;
    case "barrierDestroyed":
      playTone(260, 42, 0.46, 0.1, "sawtooth");
      playTone(118, 38, 0.56, 0.075, "triangle", 0.025);
      break;
    case "stationDamage":
      playTone(150, 42, 0.48, 0.11, "sawtooth");
      playTone(78, 32, 0.55, 0.075, "triangle", 0.025);
      break;
    case "waveComplete":
      playTone(392, 392, 0.26, 0.055, "sine");
      playTone(523, 523, 0.3, 0.06, "sine", 0.12);
      playTone(659, 659, 0.42, 0.065, "triangle", 0.24);
      break;
    case "gameOver":
      playTone(220, 110, 0.62, 0.085, "triangle");
      playTone(165, 55, 0.85, 0.065, "sine", 0.13);
      break;
    case "victory":
      playTone(440, 440, 0.3, 0.055, "sine", 0.36);
      playTone(554, 554, 0.34, 0.055, "sine", 0.48);
      playTone(659, 659, 0.52, 0.07, "triangle", 0.6);
      break;
    default:
      break;
  }
}

function updateSoundToggle() {
  const label = soundMuted ? "Sound Off" : "Sound On";
  const ariaLabel = soundMuted ? "Unmute audio" : "Mute audio";
  soundToggleLabel.textContent = label;
  pauseSoundToggleLabel.textContent = label;
  soundToggleButton.setAttribute("aria-pressed", String(soundMuted));
  pauseSoundToggleButton.setAttribute("aria-pressed", String(soundMuted));
  soundToggleButton.setAttribute("aria-label", ariaLabel);
  pauseSoundToggleButton.setAttribute("aria-label", ariaLabel);
}

function toggleSound() {
  soundMuted = !soundMuted;
  updateSoundToggle();

  if (!soundMuted) {
    initializeAudio();
  }
  if (masterGain && audioContext) {
    const now = audioContext.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(soundMuted ? 0 : 1, now, 0.035);
  }
}

function chooseMeteorType() {
  const heavyChance = mission.wave < 3
    ? 0
    : mission.wave === FINAL_WAVE
      ? 0.3
      : 0.08 + (mission.wave - 3) * 0.08;
  if (Math.random() < heavyChance) {
    return HEAVY_METEOR_TYPE;
  }

  const totalWeight = METEOR_TYPES.reduce((total, type) => total + type.weight, 0);
  let choice = Math.random() * totalWeight;
  for (const type of METEOR_TYPES) {
    choice -= type.weight;
    if (choice <= 0) {
      return type;
    }
  }
  return METEOR_TYPES[0];
}

function createMeteorShape(type) {
  return Array.from({ length: type.pointCount }, (_, index) => {
    const angle = (index / type.pointCount) * Math.PI * 2 + randomBetween(-0.09, 0.09);
    const alternatingPeak = type.surface === "spiked" && index % 2 === 0;
    const minimumRadius = alternatingPeak ? 0.92 : 0.68;
    const maximumRadius = alternatingPeak ? 1.18 : 0.94;
    return {
      x: Math.cos(angle) * randomBetween(minimumRadius, maximumRadius),
      y: Math.sin(angle) * randomBetween(minimumRadius, maximumRadius),
    };
  });
}

function createMeteor() {
  const type = chooseMeteorType();
  const standardRadius = Math.max(8, Math.min(25, scene.height * randomBetween(0.018, 0.034)));
  const radius = type.isHeavy ? Math.min(36, standardRadius * 1.45) : standardRadius;
  const edge = Math.floor(Math.random() * 4);
  let x;
  let y;

  if (edge === 0) {
    x = randomBetween(0, scene.width);
    y = -radius;
  } else if (edge === 1) {
    x = scene.width + radius;
    y = randomBetween(0, scene.height);
  } else if (edge === 2) {
    x = randomBetween(0, scene.width);
    y = scene.height + radius;
  } else {
    x = -radius;
    y = randomBetween(0, scene.height);
  }

  const targetX = scene.stationX + randomBetween(-scene.stationScale * 0.12, scene.stationScale * 0.12);
  const targetY = scene.stationY + randomBetween(-scene.stationScale * 0.12, scene.stationScale * 0.12);
  const direction = Math.atan2(targetY - y, targetX - x);
  const difficultySpeed = 1 + getMissionDifficulty() * 0.45;
  const speed = Math.max(38, scene.height * randomBetween(0.075, 0.12))
    * type.speedMultiplier
    * difficultySpeed;
  const craters = Array.from({ length: type.surface === "cratered" ? 4 : 2 }, () => ({
    x: randomBetween(-0.42, 0.42),
    y: randomBetween(-0.42, 0.42),
    size: randomBetween(0.09, 0.19),
    rotation: randomBetween(0, Math.PI),
  }));
  const fractures = Array.from({ length: type.surface === "fractured" ? 5 : 3 }, () => ({
    angle: randomBetween(0, Math.PI * 2),
    length: randomBetween(0.28, 0.72),
    bend: randomBetween(-0.18, 0.18),
  }));

  return {
    id: mission.nextMeteorId++,
    type,
    x,
    y,
    vx: Math.cos(direction) * speed,
    vy: Math.sin(direction) * speed,
    speed,
    heading: direction,
    targetX,
    targetY,
    radius,
    angle: randomBetween(0, Math.PI * 2),
    spin: randomBetween(-1.4, 1.4),
    age: 0,
    trailAccumulator: 0,
    collisionResolved: false,
    vertices: createMeteorShape(type),
    craters,
    fractures,
  };
}

function spawnMeteor() {
  mission.meteors.push(createMeteor());
  playSoundEffect("meteorSpawn");
}

function getMissionDifficulty() {
  return Math.min(Math.max(mission.wave - 1, 0) / (FINAL_WAVE - 1), 1);
}

function getMeteorSpawnDelay() {
  const difficulty = getMissionDifficulty();
  return randomBetween(3200 - difficulty * 1900, 4400 - difficulty * 2400);
}

function emitMeteorParticle(meteor) {
  if (mission.particles.length >= PARTICLE_LIMIT) {
    mission.particles.splice(0, 12);
  }

  const directionX = meteor.vx / meteor.speed;
  const directionY = meteor.vy / meteor.speed;
  const spread = meteor.radius * 0.22;
  const lifetime = randomBetween(0.28, 0.62);
  mission.particles.push({
    x: meteor.x - directionX * meteor.radius * 0.68 + randomBetween(-spread, spread),
    y: meteor.y - directionY * meteor.radius * 0.68 + randomBetween(-spread, spread),
    vx: -directionX * randomBetween(9, 25) + randomBetween(-12, 12),
    vy: -directionY * randomBetween(9, 25) + randomBetween(-12, 12),
    radius: randomBetween(1.1, Math.max(1.8, meteor.radius * 0.14)),
    age: 0,
    lifetime,
    color: meteor.type.particle,
  });
}

function getSegmentCircleContact(startX, startY, endX, endY, centerX, centerY, radius) {
  const segmentX = endX - startX;
  const segmentY = endY - startY;
  const offsetX = startX - centerX;
  const offsetY = startY - centerY;
  const a = segmentX * segmentX + segmentY * segmentY;
  const c = offsetX * offsetX + offsetY * offsetY - radius * radius;
  let contactTime = 0;

  if (c > 0) {
    if (a === 0) {
      return null;
    }
    const b = 2 * (offsetX * segmentX + offsetY * segmentY);
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) {
      return null;
    }
    contactTime = (-b - Math.sqrt(discriminant)) / (2 * a);
    if (contactTime < 0 || contactTime > 1) {
      return null;
    }
  }

  if (!Number.isFinite(contactTime)) {
    return null;
  }
  return {
    x: startX + segmentX * contactTime,
    y: startY + segmentY * contactTime,
    time: contactTime,
  };
}

function getBarrierGeometry(angle) {
  const normalX = Math.cos(angle);
  const normalY = Math.sin(angle);
  const tangentX = -normalY;
  const tangentY = normalX;
  const centerX = scene.stationX + normalX * scene.protectionRadius * 0.76;
  const centerY = scene.stationY + normalY * scene.protectionRadius * 0.76;
  const length = Math.max(54, Math.min(148, scene.stationScale * 1.65));
  return {
    angle,
    centerX,
    centerY,
    startX: centerX - tangentX * length / 2,
    startY: centerY - tangentY * length / 2,
    endX: centerX + tangentX * length / 2,
    endY: centerY + tangentY * length / 2,
    length,
    thickness: Math.max(8, scene.stationScale * 0.13),
  };
}

function getBarrierPlacement(clientX, clientY) {
  const bounds = gameCanvas.getBoundingClientRect();
  const x = clientX - bounds.left;
  const y = clientY - bounds.top;
  const angle = Math.atan2(y - scene.stationY, x - scene.stationX);
  return { x, y, angle, ...getBarrierGeometry(angle) };
}

function repositionBarriers() {
  mission.barriers.forEach((barrier) => {
    Object.assign(barrier, getBarrierGeometry(barrier.angle));
  });
  if (mission.previewPosition) {
    Object.assign(mission.previewPosition, getBarrierGeometry(mission.previewPosition.angle));
  }
}

function setBarrierControls() {
  const missionIsRunning = mission.state === "running";
  buildBarrierButton.hidden = !missionIsRunning;
  buildBarrierButton.disabled = !missionIsRunning
    || (!mission.placementMode && (
      mission.barrierCooldownRemaining > 0
      || mission.barriers.length >= BARRIER_LIMIT
    ));

  if (mission.placementMode) {
    const label = mission.placementLocked ? "Confirm Barrier" : "Cancel Placement";
    if (buildBarrierButton.textContent !== label) {
      buildBarrierButton.textContent = label;
    }
    if (barrierCooldownValue.textContent !== "PLACE") {
      barrierCooldownValue.textContent = "PLACE";
    }
    missionScene.classList.add("is-placing");
    return;
  }

  if (buildBarrierButton.textContent !== "Build Barrier") {
    buildBarrierButton.textContent = "Build Barrier";
  }
  missionScene.classList.remove("is-placing");
  let cooldownLabel = "READY";
  if (mission.barrierCooldownRemaining > 0) {
    cooldownLabel = `${mission.barrierCooldownRemaining.toFixed(1)}s`;
  } else if (mission.barriers.length >= BARRIER_LIMIT) {
    cooldownLabel = "MAX";
  }
  if (barrierCooldownValue.textContent !== cooldownLabel) {
    barrierCooldownValue.textContent = cooldownLabel;
  }
}

function startBarrierPlacement() {
  if (mission.state !== "running" || mission.barrierCooldownRemaining > 0) {
    return;
  }
  if (mission.barriers.length >= BARRIER_LIMIT) {
    statusText.textContent = "DEFENSE GRID FULL - WAIT FOR A BARRIER TO EXPIRE";
    return;
  }

  mission.placementMode = true;
  mission.placementLocked = false;
  mission.previewPosition = getBarrierGeometry(-Math.PI / 2);
  mission.previewPosition.x = scene.stationX;
  mission.previewPosition.y = scene.stationY - scene.protectionRadius * 0.76;
  statusMessage.classList.remove("is-paused", "is-danger");
  statusText.textContent = "SELECT A DEFENSE ARC, THEN CONFIRM";
  setBarrierControls();
}

function cancelBarrierPlacement() {
  if (!mission.placementMode) {
    return;
  }
  mission.placementMode = false;
  mission.placementLocked = false;
  mission.previewPosition = null;
  setBarrierControls();
  if (mission.state === "running") {
    statusText.textContent = "MISSION ACTIVE - INCOMING CONTACTS TRACKED";
  }
}

function createBarrierEffect(type, x, y, radius, angle, length) {
  if (mission.barrierEffects.length >= 12) {
    mission.barrierEffects.shift();
  }
  mission.barrierEffects.push({
    type,
    x,
    y,
    radius,
    angle,
    length,
    age: 0,
    lifetime: type === "hit" ? 0.48 : 0.72,
  });
}

function constructBarrier() {
  if (
    mission.state !== "running"
    || !mission.placementMode
    || !mission.placementLocked
    || !mission.previewPosition
    || mission.barrierCooldownRemaining > 0
    || mission.barriers.length >= BARRIER_LIMIT
  ) {
    return;
  }

  const barrier = {
    id: `${Date.now()}-${mission.barriers.length}`,
    ...getBarrierGeometry(mission.previewPosition.angle),
    durability: BARRIER_DURABILITY,
    remainingLifetime: BARRIER_LIFETIME,
    disruptionRemaining: 0,
    flickerPhase: randomBetween(0, Math.PI * 2),
  };
  mission.barriers.push(barrier);
  playSoundEffect("barrierBuild");
  createBarrierEffect("build", barrier.centerX, barrier.centerY, barrier.length * 0.55, barrier.angle, barrier.length);
  mission.barrierCooldownRemaining = BARRIER_COOLDOWN;
  mission.placementMode = false;
  mission.placementLocked = false;
  mission.previewPosition = null;
  setBarrierControls();
  statusText.textContent = `BARRIER ONLINE - ${mission.barriers.length}/${BARRIER_LIMIT} ACTIVE`;
}

function handleBarrierButton() {
  if (!mission.placementMode) {
    startBarrierPlacement();
  } else if (mission.placementLocked) {
    constructBarrier();
  } else {
    cancelBarrierPlacement();
  }
}

function handleScenePointerMove(event) {
  if (mission.state !== "running" || !mission.placementMode || mission.placementLocked) {
    return;
  }
  mission.previewPosition = getBarrierPlacement(event.clientX, event.clientY);
}

function handleScenePointerDown(event) {
  if (
    mission.state !== "running"
    || !mission.placementMode
    || event.target.closest("button")
    || event.target.closest("a")
  ) {
    return;
  }
  event.preventDefault();
  mission.previewPosition = getBarrierPlacement(event.clientX, event.clientY);
  mission.placementLocked = true;
  statusText.textContent = "DEFENSE ARC LOCKED - CONFIRM BARRIER";
  setBarrierControls();
}

function getSweptCircleSegmentContact(startX, startY, endX, endY, segment, radius) {
  const tangentX = (segment.endX - segment.startX) / segment.length;
  const tangentY = (segment.endY - segment.startY) / segment.length;
  const normalX = -tangentY;
  const normalY = tangentX;
  const startOffsetX = startX - segment.startX;
  const startOffsetY = startY - segment.startY;
  const endOffsetX = endX - segment.startX;
  const endOffsetY = endY - segment.startY;
  const startAlong = startOffsetX * tangentX + startOffsetY * tangentY;
  const endAlong = endOffsetX * tangentX + endOffsetY * tangentY;
  const startAcross = startOffsetX * normalX + startOffsetY * normalY;
  const endAcross = endOffsetX * normalX + endOffsetY * normalY;

  const getSlabInterval = (start, end, minimum, maximum) => {
    const delta = end - start;
    if (Math.abs(delta) < 1e-8) {
      return start >= minimum && start <= maximum ? [-Infinity, Infinity] : null;
    }
    const first = (minimum - start) / delta;
    const second = (maximum - start) / delta;
    return [Math.min(first, second), Math.max(first, second)];
  };

  const alongInterval = getSlabInterval(startAlong, endAlong, 0, segment.length);
  const acrossInterval = getSlabInterval(startAcross, endAcross, -radius, radius);
  let contactTime = null;
  if (alongInterval && acrossInterval) {
    const entryTime = Math.max(0, alongInterval[0], acrossInterval[0]);
    const exitTime = Math.min(1, alongInterval[1], acrossInterval[1]);
    if (entryTime <= exitTime) {
      contactTime = entryTime;
    }
  }

  const getCircleEntryTime = (centerX, centerY) => {
    const movementX = endX - startX;
    const movementY = endY - startY;
    const offsetX = startX - centerX;
    const offsetY = startY - centerY;
    const a = movementX * movementX + movementY * movementY;
    const c = offsetX * offsetX + offsetY * offsetY - radius * radius;
    if (c <= 0) {
      return 0;
    }
    if (a === 0) {
      return null;
    }
    const b = 2 * (offsetX * movementX + offsetY * movementY);
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) {
      return null;
    }
    const entryTime = (-b - Math.sqrt(discriminant)) / (2 * a);
    return entryTime >= 0 && entryTime <= 1 ? entryTime : null;
  };

  for (const endpoint of [
    { x: segment.startX, y: segment.startY },
    { x: segment.endX, y: segment.endY },
  ]) {
    const endpointTime = getCircleEntryTime(endpoint.x, endpoint.y);
    if (endpointTime !== null && (contactTime === null || endpointTime < contactTime)) {
      contactTime = endpointTime;
    }
  }
  if (contactTime === null) {
    return null;
  }

  const centerX = startX + (endX - startX) * contactTime;
  const centerY = startY + (endY - startY) * contactTime;
  const centerAlong = Math.max(
    0,
    Math.min(segment.length, (centerX - segment.startX) * tangentX + (centerY - segment.startY) * tangentY),
  );
  return {
    x: segment.startX + tangentX * centerAlong,
    y: segment.startY + tangentY * centerAlong,
    time: contactTime,
  };
}

function getBarrierContact(meteor, previousX, previousY) {
  let earliestContact = null;
  for (const barrier of mission.barriers) {
    if (barrier.durability <= 0) {
      continue;
    }
    const hitRadius = meteor.radius + barrier.thickness / 2;
    const contact = getSweptCircleSegmentContact(
      previousX,
      previousY,
      meteor.x,
      meteor.y,
      barrier,
      hitRadius,
    );
    if (contact && (earliestContact === null || contact.time < earliestContact.time)) {
      earliestContact = {
        barrier,
        ...contact,
      };
    }
  }
  return earliestContact;
}

function updateBarrierSystem(deltaSeconds) {
  mission.barrierCooldownRemaining = Math.max(0, mission.barrierCooldownRemaining - deltaSeconds);
  for (let index = mission.barriers.length - 1; index >= 0; index -= 1) {
    const barrier = mission.barriers[index];
    barrier.remainingLifetime -= deltaSeconds;
    barrier.disruptionRemaining = Math.max(0, (barrier.disruptionRemaining || 0) - deltaSeconds);
    if (barrier.remainingLifetime <= 0) {
      playSoundEffect("barrierDestroyed");
      createBarrierEffect("expire", barrier.centerX, barrier.centerY, barrier.length * 0.45, barrier.angle, barrier.length);
      mission.barriers.splice(index, 1);
    }
  }
  for (let index = mission.barrierEffects.length - 1; index >= 0; index -= 1) {
    const effect = mission.barrierEffects[index];
    effect.age += deltaSeconds;
    if (effect.age >= effect.lifetime) {
      mission.barrierEffects.splice(index, 1);
    }
  }
  setBarrierControls();
}

function updateStationIntegrity() {
  const health = Math.max(0, Math.round(mission.stationHealth));
  stationHealthValue.textContent = `${health}%`;
  stationHealthBar.style.width = `${health}%`;
  stationHealthMeter.setAttribute("aria-valuenow", String(health));
  livesValue.textContent = String(mission.lives).padStart(2, "0");

  const condition = health > 65 ? "NOMINAL" : health > 35 ? "DAMAGED" : health > 0 ? "CRITICAL" : "LOST";
  stationCondition.textContent = condition;
  integrityDisplay.classList.toggle("is-warning", health <= 65 && health > 35);
  integrityDisplay.classList.toggle("is-critical", health <= 35);
}

function emitImpactParticles(meteor, x, y) {
  const count = 18 + Math.round(meteor.radius * 0.45);
  for (let index = 0; index < count; index += 1) {
    if (mission.particles.length >= PARTICLE_LIMIT) {
      mission.particles.splice(0, 12);
    }

    const angle = randomBetween(0, Math.PI * 2);
    const speed = randomBetween(28, 135);
    const lifetime = randomBetween(0.32, 0.82);
    mission.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: randomBetween(1.4, Math.max(2, meteor.radius * 0.16)),
      age: 0,
      lifetime,
      color: meteor.type.particle,
    });
  }
}

function emitBarrierImpactParticles(meteor, x, y) {
  for (let index = 0; index < 14; index += 1) {
    if (mission.particles.length >= PARTICLE_LIMIT) {
      mission.particles.splice(0, 12);
    }

    const angle = randomBetween(0, Math.PI * 2);
    const speed = randomBetween(42, 170);
    const lifetime = randomBetween(0.25, 0.58);
    mission.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: randomBetween(1.4, Math.max(2, meteor.radius * 0.18)),
      age: 0,
      lifetime,
      color: "107, 235, 255",
    });
  }
}

function registerBarrierImpact(meteor, contact) {
  if (meteor.collisionResolved) {
    return false;
  }
  const barrierIndex = mission.barriers.indexOf(contact.barrier);
  if (barrierIndex < 0 || contact.barrier.durability <= 0) {
    return false;
  }

  meteor.collisionResolved = true;
  const barrier = contact.barrier;
  barrier.durability = Math.max(0, barrier.durability - 1);
  barrier.disruptionRemaining = 0.6;
  awardScore(meteor.type.points);
  playSoundEffect("barrierHit");
  createBarrierEffect("hit", contact.x, contact.y, Math.max(20, meteor.radius * 1.8), barrier.angle, barrier.length);
  emitImpactParticles(meteor, contact.x, contact.y);
  emitBarrierImpactParticles(meteor, contact.x, contact.y);

  if (barrier.durability === 0) {
    playSoundEffect("barrierDestroyed");
    createBarrierEffect("expire", barrier.centerX, barrier.centerY, barrier.length * 0.45, barrier.angle, barrier.length);
    mission.barriers.splice(barrierIndex, 1);
  }
  setBarrierControls();
  return true;
}

function updateMissionControls() {
  const missionIsActive = mission.state === "running" || mission.state === "paused";
  const missionIsTerminal = mission.state === "over" || mission.state === "victory";
  missionScene.classList.toggle("is-active", missionIsActive || missionIsTerminal);
  missionScene.classList.toggle("is-over", mission.state === "over");
  missionScene.classList.toggle("is-victory", mission.state === "victory");
  missionScene.classList.toggle("is-paused", mission.state === "paused");
  pauseButton.hidden = !missionIsActive;
  pauseButton.textContent = mission.state === "paused" ? "Resume Mission" : "Pause Mission";
  pauseButton.setAttribute("aria-pressed", String(mission.state === "paused"));
  startButtonLabel.textContent = missionIsTerminal
    ? "Restart Mission"
    : missionIsActive ? "Mission Active" : "Start Mission";
  if (mission.state === "paused" || missionIsTerminal) {
    showMissionStateScreen(mission.state);
  } else if (missionStateScreen.open) {
    missionStateScreen.close();
  }
  setBarrierControls();
}

function showMissionStateScreen(state) {
  pauseScreen.hidden = state !== "paused";
  gameOverScreen.hidden = state !== "over";
  victoryScreen.hidden = state !== "victory";
  gameOverScreen.classList.toggle("state-card-danger", state === "over");
  victoryScreen.classList.toggle("state-card-victory", state === "victory");

  if (state === "over" || state === "victory") {
    const wavesSurvived = state === "victory" ? FINAL_WAVE : Math.max(0, mission.wave - 1);
    finalScoreValue.textContent = formatScore(mission.score);
    finalBestScoreValue.textContent = formatScore(bestScore);
    finalWavesValue.textContent = String(wavesSurvived).padStart(2, "0");
    victoryScoreValue.textContent = formatScore(mission.score);
    victoryBestScoreValue.textContent = formatScore(bestScore);
    victoryWavesValue.textContent = String(wavesSurvived).padStart(2, "0");
    victoryCopy.textContent = `${FINAL_WAVE} waves defended. Helios Station is safe—for now.`;
  }

  const titleId = state === "paused"
    ? "pauseScreenTitle"
    : state === "victory" ? "victoryTitle" : "gameOverTitle";
  missionStateScreen.setAttribute("aria-labelledby", titleId);
  if (helpModal.open) {
    helpModal.close();
  }
  if (!missionStateScreen.open) {
    missionStateScreen.showModal();
  }
}

function finishMission(outcome = "over") {
  if (mission.state === "over" || mission.state === "victory") {
    return;
  }
  mission.state = outcome;
  mission.nextSpawnAt = Infinity;
  mission.meteors.length = 0;
  mission.placementMode = false;
  mission.placementLocked = false;
  mission.previewPosition = null;
  stopMusic();
  stopActiveSoundEffects();
  updateMissionControls();
  statusMessage.classList.remove("is-paused");
  statusMessage.classList.toggle("is-danger", outcome === "over");
  statusText.textContent = outcome === "victory"
    ? `MISSION COMPLETE - ${FINAL_WAVE} WAVES DEFENDED`
    : "STATION LOST - MISSION OVER";
  if (outcome === "victory") {
    playSoundEffect("waveComplete");
    playSoundEffect("victory");
  } else {
    playSoundEffect("gameOver");
  }
}

function registerStationImpact(meteor, contact) {
  if (meteor.collisionResolved) {
    return false;
  }
  meteor.collisionResolved = true;
  mission.stationHealth = Math.max(0, mission.stationHealth - meteor.type.damage);
  mission.lives = Math.max(0, mission.lives - 1);
  if (mission.damageEffects.length >= 6) {
    mission.damageEffects.shift();
  }
  mission.damageEffects.push({
    x: contact.x,
    y: contact.y,
    age: 0,
    lifetime: 0.68,
    maxRadius: Math.max(22, meteor.radius * 3.2),
  });
  emitImpactParticles(meteor, contact.x, contact.y);
  playSoundEffect("stationDamage");
  updateStationIntegrity();

  if (mission.lives === 0 || mission.stationHealth === 0) {
    finishMission();
    return true;
  }

  statusMessage.classList.remove("is-paused", "is-danger");
  statusText.textContent = `STATION HIT - INTEGRITY ${Math.round(mission.stationHealth)}%`;
  return true;
}

function advanceWaveIfDue() {
  while (mission.state === "running" && mission.elapsedSeconds >= mission.nextWaveAt) {
    const completedWave = mission.wave;
    const survivalBonus = 250 + completedWave * 100;
    awardScore(survivalBonus);
    if (completedWave >= FINAL_WAVE) {
      showWaveAnnouncement(completedWave, survivalBonus);
      finishMission("victory");
      return;
    }

    playSoundEffect("waveComplete");
    mission.wave = completedWave + 1;
    mission.nextWaveAt += WAVE_DURATION_SECONDS;
    waveValue.textContent = String(mission.wave).padStart(2, "0");
    showWaveAnnouncement(mission.wave, survivalBonus);
  }
}

function updateMeteorSystem(time, deltaSeconds) {
  if (mission.state !== "running") {
    return;
  }

  updateBarrierSystem(deltaSeconds);
  mission.elapsedSeconds += deltaSeconds;

  if (time >= mission.nextSpawnAt) {
    if (mission.meteors.length < METEOR_LIMIT) {
      spawnMeteor();
      mission.nextSpawnAt = time + getMeteorSpawnDelay();
    } else {
      mission.nextSpawnAt = time + randomBetween(650, 950);
    }
  }

  for (let index = mission.particles.length - 1; index >= 0; index -= 1) {
    const particle = mission.particles[index];
    particle.age += deltaSeconds;
    particle.x += particle.vx * deltaSeconds;
    particle.y += particle.vy * deltaSeconds;
    particle.vx *= 1 - deltaSeconds * 1.7;
    particle.vy *= 1 - deltaSeconds * 1.7;
    if (particle.age >= particle.lifetime) {
      mission.particles.splice(index, 1);
    }
  }

  for (let index = mission.damageEffects.length - 1; index >= 0; index -= 1) {
    const effect = mission.damageEffects[index];
    effect.age += deltaSeconds;
    if (effect.age >= effect.lifetime) {
      mission.damageEffects.splice(index, 1);
    }
  }

  const targetRadius = Math.max(scene.stationScale * 0.76, 10);
  for (let index = mission.meteors.length - 1; index >= 0; index -= 1) {
    const meteor = mission.meteors[index];
    if (meteor.collisionResolved) {
      mission.meteors.splice(index, 1);
      continue;
    }
    const previousX = meteor.x;
    const previousY = meteor.y;
    meteor.age += deltaSeconds;
    meteor.x += meteor.vx * deltaSeconds;
    meteor.y += meteor.vy * deltaSeconds;
    meteor.angle += meteor.spin * deltaSeconds;
    meteor.trailAccumulator += deltaSeconds;

    while (meteor.trailAccumulator >= 0.045) {
      emitMeteorParticle(meteor);
      meteor.trailAccumulator -= 0.045;
    }

    const barrierContact = getBarrierContact(meteor, previousX, previousY);
    const contact = getSegmentCircleContact(
      previousX,
      previousY,
      meteor.x,
      meteor.y,
      scene.stationX,
      scene.stationY,
      targetRadius + meteor.radius,
    );
    if (
      barrierContact
      && (!contact || barrierContact.time <= contact.time)
      && registerBarrierImpact(meteor, barrierContact)
    ) {
      mission.meteors.splice(index, 1);
      continue;
    }

    const outOfBounds = meteor.x < -meteor.radius * 3
      || meteor.x > scene.width + meteor.radius * 3
      || meteor.y < -meteor.radius * 3
      || meteor.y > scene.height + meteor.radius * 3;

    if (contact) {
      mission.meteors.splice(index, 1);
      registerStationImpact(meteor, contact);
      if (mission.state !== "running") {
        break;
      }
    } else if (outOfBounds || meteor.age > 50) {
      mission.meteors.splice(index, 1);
    }
  }

  updateSurvivalClock();
  advanceWaveIfDue();
}

function drawMeteorTrail(context) {
  context.save();
  context.globalCompositeOperation = "lighter";
  for (const particle of mission.particles) {
    const lifeRatio = 1 - particle.age / particle.lifetime;
    const radius = particle.radius * (0.45 + lifeRatio * 0.65);
    context.globalAlpha = lifeRatio * 0.68;
    context.beginPath();
    context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(${particle.color}, ${lifeRatio * 0.8})`;
    context.fill();
  }
  context.restore();
}

function traceMeteorShape(context, meteor) {
  context.beginPath();
  meteor.vertices.forEach((vertex, index) => {
    const x = vertex.x * meteor.radius;
    const y = vertex.y * meteor.radius;
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.closePath();
}

function drawMeteor(context, meteor) {
  const { radius, type } = meteor;
  context.save();
  context.translate(meteor.x, meteor.y);
  context.rotate(meteor.angle);

  const halo = context.createRadialGradient(-radius * 0.18, -radius * 0.2, radius * 0.08, 0, 0, radius * 1.55);
  halo.addColorStop(0, type.glow);
  halo.addColorStop(0.45, type.glowInner);
  halo.addColorStop(1, "rgba(255, 68, 32, 0)");
  context.beginPath();
  context.arc(0, 0, radius * 1.55, 0, Math.PI * 2);
  context.fillStyle = halo;
  context.fill();

  context.save();
  context.translate(-radius * 0.12, 0);
  context.rotate(meteor.heading - meteor.angle);
  const flame = context.createLinearGradient(-radius * 2.8, 0, -radius * 0.45, 0);
  flame.addColorStop(0, "rgba(255, 53, 26, 0)");
  flame.addColorStop(0.48, "rgba(255, 88, 30, 0.2)");
  flame.addColorStop(1, "rgba(255, 208, 108, 0.8)");
  context.beginPath();
  context.moveTo(-radius * 0.35, -radius * 0.22);
  context.quadraticCurveTo(-radius * 1.25, -radius * 0.38, -radius * 2.65, 0);
  context.quadraticCurveTo(-radius * 1.25, radius * 0.38, -radius * 0.35, radius * 0.22);
  context.closePath();
  context.fillStyle = flame;
  context.fill();
  context.restore();

  traceMeteorShape(context, meteor);
  const bodyGradient = context.createRadialGradient(
    -radius * 0.32,
    -radius * 0.38,
    radius * 0.04,
    radius * 0.1,
    radius * 0.12,
    radius * 1.22,
  );
  bodyGradient.addColorStop(0, type.highlight);
  bodyGradient.addColorStop(0.28, type.rim);
  bodyGradient.addColorStop(0.68, type.body);
  bodyGradient.addColorStop(1, type.dark);
  context.shadowColor = type.shadow;
  context.shadowBlur = radius * 0.72;
  context.fillStyle = bodyGradient;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = type.rim;
  context.lineWidth = Math.max(1, radius * 0.055);
  context.stroke();

  context.save();
  traceMeteorShape(context, meteor);
  context.clip();

  if (type.surface === "cratered") {
    for (const crater of meteor.craters) {
      context.save();
      context.translate(crater.x * radius, crater.y * radius);
      context.rotate(crater.rotation);
      context.beginPath();
      context.ellipse(0, 0, crater.size * radius, crater.size * radius * 0.68, 0, 0, Math.PI * 2);
      context.fillStyle = "rgba(64, 24, 21, 0.72)";
      context.fill();
      context.strokeStyle = "rgba(255, 197, 130, 0.56)";
      context.lineWidth = Math.max(0.7, radius * 0.035);
      context.stroke();
      context.restore();
    }
  }

  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = type.detail;
  context.shadowColor = type.glow;
  context.shadowBlur = radius * 0.16;
  context.lineWidth = Math.max(0.8, radius * 0.035);
  for (const fracture of meteor.fractures) {
    const endX = Math.cos(fracture.angle) * radius * fracture.length;
    const endY = Math.sin(fracture.angle) * radius * fracture.length;
    context.beginPath();
    context.moveTo(-Math.cos(fracture.angle) * radius * 0.1, -Math.sin(fracture.angle) * radius * 0.1);
    context.lineTo(endX * 0.52 + fracture.bend * radius, endY * 0.52);
    context.lineTo(endX, endY);
    context.stroke();
  }
  context.restore();
  context.restore();
}

function drawMeteors(context) {
  drawMeteorTrail(context);
  for (const meteor of mission.meteors) {
    drawMeteor(context, meteor);
  }
}

function drawDamageEffects(context) {
  context.save();
  context.globalCompositeOperation = "lighter";
  for (const effect of mission.damageEffects) {
    const progress = Math.min(effect.age / effect.lifetime, 1);
    const opacity = 1 - progress;
    const radius = effect.maxRadius * (0.25 + progress * 0.75);
    const glow = context.createRadialGradient(effect.x, effect.y, 0, effect.x, effect.y, radius);
    glow.addColorStop(0, `rgba(255, 206, 132, ${opacity * 0.72})`);
    glow.addColorStop(0.35, `rgba(255, 106, 57, ${opacity * 0.52})`);
    glow.addColorStop(1, "rgba(255, 65, 44, 0)");
    context.beginPath();
    context.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    context.fillStyle = glow;
    context.fill();

    context.beginPath();
    context.arc(effect.x, effect.y, radius * 0.78, 0, Math.PI * 2);
    context.strokeStyle = `rgba(255, 151, 87, ${opacity * 0.86})`;
    context.lineWidth = Math.max(1, 3 * opacity);
    context.stroke();
  }
  context.restore();
}

function drawBarrierSegment(context, geometry, opacity, durability, preview, time, barrier = null) {
  const disruption = barrier ? Math.min(1, (barrier.disruptionRemaining || 0) / 0.6) : 0;
  const unstable = !preview && (durability === 1 || disruption > 0);
  const flickerWave = Math.sin(time * 0.055 + (barrier ? barrier.flickerPhase || 0 : 0));
  const flicker = unstable && !prefersReducedMotion
    ? (flickerWave > 0.88 ? 0.38 : 0.76 + Math.max(0, flickerWave) * 0.18)
    : 1;
  context.save();
  context.translate(geometry.centerX, geometry.centerY);
  context.rotate(geometry.angle + Math.PI / 2);
  context.globalAlpha = opacity * flicker;
  context.globalCompositeOperation = "lighter";
  context.lineCap = "round";

  if (preview) {
    context.setLineDash([9, 7]);
    context.lineDashOffset = prefersReducedMotion ? 0 : -time * 0.025;
  }
  context.shadowColor = "#37dfff";
  context.shadowBlur = preview ? 12 : 20;
  context.strokeStyle = "rgba(31, 137, 255, 0.54)";
  context.lineWidth = geometry.thickness * 1.8;
  context.beginPath();
  context.moveTo(-geometry.length / 2, 0);
  context.lineTo(geometry.length / 2, 0);
  context.stroke();

  if (disruption > 0) {
    context.globalAlpha = opacity * disruption * 0.8;
    context.setLineDash([3, 5]);
    context.lineDashOffset = prefersReducedMotion ? 0 : time * 0.035;
    context.shadowBlur = 10;
    context.strokeStyle = "#d9ffff";
    context.lineWidth = Math.max(2, geometry.thickness * 0.28);
    context.beginPath();
    context.moveTo(-geometry.length * 0.46, 0);
    context.lineTo(geometry.length * 0.46, 0);
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = opacity * flicker;
  }

  context.shadowBlur = 12;
  context.strokeStyle = preview ? "rgba(83, 222, 255, 0.68)" : "rgba(64, 218, 255, 0.84)";
  context.lineWidth = Math.max(4, geometry.thickness * 0.72);
  context.beginPath();
  context.moveTo(-geometry.length / 2, 0);
  context.lineTo(geometry.length / 2, 0);
  context.stroke();

  context.shadowBlur = 7;
  context.strokeStyle = "rgba(225, 255, 255, 0.92)";
  context.lineWidth = Math.max(1.5, geometry.thickness * 0.16);
  context.beginPath();
  context.moveTo(-geometry.length / 2 + 5, 0);
  context.lineTo(geometry.length / 2 - 5, 0);
  context.stroke();

  if (!preview && durability < BARRIER_DURABILITY) {
    const crackCount = (BARRIER_DURABILITY - durability) * 2;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.shadowBlur = 7;
    for (let crack = 0; crack < crackCount; crack += 1) {
      const crackX = ((crack + 1) / (crackCount + 1) - 0.5) * geometry.length;
      context.beginPath();
      context.moveTo(crackX - 3, -geometry.thickness * 0.9);
      context.lineTo(crackX + 1, -geometry.thickness * 0.25);
      context.lineTo(crackX - 2, geometry.thickness * 0.15);
      context.lineTo(crackX + 4, geometry.thickness * 0.9);
      context.strokeStyle = "rgba(10, 59, 91, 0.95)";
      context.lineWidth = Math.max(2.5, geometry.thickness * 0.24);
      context.stroke();
      context.strokeStyle = "rgba(226, 255, 255, 0.96)";
      context.lineWidth = Math.max(1, geometry.thickness * 0.1);
      context.stroke();
    }
  }

  context.setLineDash([]);
  context.shadowBlur = 6;
  for (const endpoint of [-1, 1]) {
    context.beginPath();
    context.arc(endpoint * geometry.length / 2, 0, Math.max(2, geometry.thickness * 0.2), 0, Math.PI * 2);
    context.fillStyle = "#b9f8ff";
    context.fill();
  }

  if (!preview) {
    const tickSpacing = geometry.length / (BARRIER_DURABILITY + 1);
    for (let tick = 0; tick < BARRIER_DURABILITY; tick += 1) {
      context.globalAlpha = opacity * (tick < durability ? 0.98 : 0.32);
      context.fillStyle = tick < durability ? "#d8ffff" : "#547b91";
      context.beginPath();
      context.arc(-geometry.length / 2 + tickSpacing * (tick + 1), -geometry.thickness * 1.28, 2.5, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.restore();
}

function drawBarriers(context, time) {
  for (const barrier of mission.barriers) {
    const fading = Math.min(1, barrier.remainingLifetime / 3);
    const integrityOpacity = 0.48 + (barrier.durability / BARRIER_DURABILITY) * 0.52;
    drawBarrierSegment(
      context,
      barrier,
      (0.55 + fading * 0.45) * integrityOpacity,
      barrier.durability,
      false,
      time,
      barrier,
    );
  }
  if (mission.placementMode && mission.previewPosition) {
    drawBarrierSegment(context, mission.previewPosition, 0.72, BARRIER_DURABILITY, true, time);
  }
}

function drawBarrierEffects(context) {
  context.save();
  context.globalCompositeOperation = "lighter";
  for (const effect of mission.barrierEffects) {
    const progress = effect.age / effect.lifetime;
    const opacity = 1 - progress;
    const radius = effect.radius * (0.25 + progress * 0.8);
    context.globalAlpha = opacity;
    context.beginPath();
    context.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    context.strokeStyle = effect.type === "hit" ? "#b9ffff" : "#45dfff";
    context.lineWidth = effect.type === "hit" ? 2.5 * opacity : 1.8 * opacity;
    context.shadowColor = "#44dfff";
    context.shadowBlur = 14;
    context.stroke();

    if (effect.type !== "hit") {
      const geometry = {
        angle: effect.angle,
        centerX: effect.x,
        centerY: effect.y,
        length: effect.length,
        thickness: 8,
      };
      context.save();
      context.translate(geometry.centerX, geometry.centerY);
      context.rotate(geometry.angle + Math.PI / 2);
      context.beginPath();
      context.moveTo(-geometry.length / 2, 0);
      context.lineTo(geometry.length / 2, 0);
      context.strokeStyle = `rgba(131, 247, 255, ${opacity * 0.78})`;
      context.lineWidth = 3 + opacity * 5;
      context.stroke();
      context.restore();
    }
  }
  context.restore();
}

function retargetMeteors() {
  for (const meteor of mission.meteors) {
    meteor.targetX = scene.stationX;
    meteor.targetY = scene.stationY;
    const direction = Math.atan2(meteor.targetY - meteor.y, meteor.targetX - meteor.x);
    meteor.vx = Math.cos(direction) * meteor.speed;
    meteor.vy = Math.sin(direction) * meteor.speed;
    meteor.heading = direction;
  }
}

function renderEnvironment(time) {
  const { width, height, pixelRatio } = scene;
  if (!width || !height) {
    return;
  }

  gameContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  gameContext.clearRect(0, 0, width, height);
  gameContext.drawImage(backgroundCanvas, 0, 0, width, height);
  drawStars(gameContext, time);
  drawProtectionZone(gameContext, scene.stationX, scene.stationY, scene.protectionRadius, time);
  drawMeteors(gameContext);
  drawBarriers(gameContext, time);
  gameContext.drawImage(
    stationCanvas,
    scene.stationX - scene.stationCacheWidth / 2,
    scene.stationY - scene.stationCacheHeight / 2,
    scene.stationCacheWidth,
    scene.stationCacheHeight,
  );
  drawEnergyPulse(gameContext, time);
  drawBarrierEffects(gameContext);
  drawDamageEffects(gameContext);
}

function resizeEnvironment() {
  const bounds = gameCanvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) {
    return;
  }

  scene.width = bounds.width;
  scene.height = bounds.height;
  scene.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  const pixelWidth = Math.round(scene.width * scene.pixelRatio);
  const pixelHeight = Math.round(scene.height * scene.pixelRatio);
  const compactLayout = scene.width < 600;
  scene.stationScale = Math.min(
    scene.width * (compactLayout ? 0.19 : 0.14),
    scene.height * (compactLayout ? 0.22 : 0.195),
  );
  scene.stationY = scene.height * (compactLayout ? 0.75 : 0.5);
  scene.protectionRadius = Math.min(
    scene.stationScale * 2.45,
    scene.width * 0.47,
    scene.height * 0.49,
  );
  const horizontalPadding = Math.max(scene.stationScale * 2.5, scene.protectionRadius);
  scene.stationX = Math.min(scene.width * 0.7, scene.width - horizontalPadding);
  scene.stationX = Math.max(horizontalPadding, scene.stationX);
  retargetMeteors();
  repositionBarriers();

  scene.stationCacheWidth = scene.stationScale * 5.2;
  scene.stationCacheHeight = scene.stationScale * 2.8;
  gameCanvas.width = pixelWidth;
  gameCanvas.height = pixelHeight;
  backgroundCanvas.width = pixelWidth;
  backgroundCanvas.height = pixelHeight;
  stationCanvas.width = Math.ceil(scene.stationCacheWidth * scene.pixelRatio);
  stationCanvas.height = Math.ceil(scene.stationCacheHeight * scene.pixelRatio);

  gameContext.setTransform(scene.pixelRatio, 0, 0, scene.pixelRatio, 0, 0);
  backgroundContext.setTransform(scene.pixelRatio, 0, 0, scene.pixelRatio, 0, 0);
  stationContext.setTransform(scene.pixelRatio, 0, 0, scene.pixelRatio, 0, 0);

  drawBackground(backgroundContext, scene.width, scene.height);
  drawStation(
    stationContext,
    scene.stationCacheWidth / 2,
    scene.stationCacheHeight / 2,
    scene.stationScale,
  );
  renderEnvironment(performance.now());
}

function scheduleAnimationFrame() {
  if (animationFrameId === null) {
    animationFrameId = requestAnimationFrame(animateEnvironment);
  }
}

function animateEnvironment(time) {
  animationFrameId = null;
  const deltaSeconds = lastFrameTime === null
    ? 0
    : Math.max(0, Math.min((time - lastFrameTime) / 1000, 0.05));
  lastFrameTime = time;
  if (mission.state === "running") {
    updateMeteorSystem(time, deltaSeconds);
  }
  renderEnvironment(time);
  if (!prefersReducedMotion || mission.state === "running") {
    scheduleAnimationFrame();
  }
}

function startMission() {
  if (mission.state === "running" || mission.state === "paused") {
    return;
  }

  mission.state = "running";
  mission.meteors.length = 0;
  mission.particles.length = 0;
  mission.damageEffects.length = 0;
  mission.barriers.length = 0;
  mission.barrierEffects.length = 0;
  mission.barrierCooldownRemaining = 0;
  mission.placementMode = false;
  mission.placementLocked = false;
  mission.previewPosition = null;
  mission.elapsedSeconds = 0;
  mission.displayedElapsedSecond = -1;
  mission.nextWaveAt = WAVE_DURATION_SECONDS;
  mission.stationHealth = 100;
  mission.lives = 3;
  mission.wave = 1;
  mission.score = 0;
  mission.nextSpawnAt = performance.now() + randomBetween(1000, 1700);
  mission.spawnRemainingMs = 0;
  updateScoreHud();
  waveValue.textContent = "01";
  updateSurvivalClock();
  updateStationIntegrity();
  updateMissionControls();
  statusMessage.classList.remove("is-paused", "is-danger");
  statusText.textContent = "MISSION ACTIVE - INCOMING CONTACTS TRACKED";
  initializeAudio();
  startMusic();
  window.clearTimeout(waveAnnouncementTimeout);
  waveAnnouncement.hidden = true;
  waveAnnouncementTimeout = null;
  showWaveAnnouncement(mission.wave);
  lastFrameTime = performance.now();
  scheduleAnimationFrame();
}

function toggleMissionPause() {
  if (mission.state === "running") {
    cancelBarrierPlacement();
    mission.spawnRemainingMs = Math.max(0, mission.nextSpawnAt - performance.now());
    mission.state = "paused";
    stopMusic();
    stopActiveSoundEffects();
    updateMissionControls();
    statusMessage.classList.remove("is-danger");
    statusMessage.classList.add("is-paused");
    statusText.textContent = "MISSION PAUSED - RESUME WHEN READY";
    return;
  }

  if (mission.state === "paused") {
    mission.nextSpawnAt = performance.now() + mission.spawnRemainingMs;
    mission.state = "running";
    updateMissionControls();
    statusMessage.classList.remove("is-paused", "is-danger");
    statusText.textContent = "MISSION RESUMED - INCOMING CONTACTS TRACKED";
    lastFrameTime = performance.now();
    startMusic();
    scheduleAnimationFrame();
  }
}

function returnToMainMenu() {
  stopMusic();
  stopActiveSoundEffects();
  mission.state = "menu";
  mission.nextSpawnAt = Infinity;
  mission.meteors.length = 0;
  mission.particles.length = 0;
  mission.damageEffects.length = 0;
  mission.barriers.length = 0;
  mission.barrierEffects.length = 0;
  mission.barrierCooldownRemaining = 0;
  mission.placementMode = false;
  mission.placementLocked = false;
  mission.previewPosition = null;
  mission.elapsedSeconds = 0;
  mission.displayedElapsedSecond = -1;
  mission.nextWaveAt = WAVE_DURATION_SECONDS;
  mission.stationHealth = 100;
  mission.lives = 3;
  mission.wave = 1;
  mission.score = 0;
  mission.spawnRemainingMs = 0;
  scoreValue.textContent = formatScore(mission.score);
  waveValue.textContent = "01";
  updateSurvivalClock();
  updateStationIntegrity();
  updateMissionControls();
  statusMessage.classList.remove("is-paused", "is-danger");
  statusText.textContent = "MISSION SYSTEMS STANDBY";
  window.clearTimeout(waveAnnouncementTimeout);
  waveAnnouncement.hidden = true;
  waveAnnouncementTimeout = null;
  scheduleAnimationFrame();
}

startButton.addEventListener("click", startMission);
pauseButton.addEventListener("click", toggleMissionPause);
buildBarrierButton.addEventListener("click", handleBarrierButton);
soundToggleButton.addEventListener("click", toggleSound);
pauseSoundToggleButton.addEventListener("click", toggleSound);
resumeMissionButton.addEventListener("click", toggleMissionPause);
pauseMainMenuButton.addEventListener("click", returnToMainMenu);
restartMissionButton.addEventListener("click", startMission);
returnToMenuButton.addEventListener("click", returnToMainMenu);
victoryRestartButton.addEventListener("click", startMission);
victoryMenuButton.addEventListener("click", returnToMainMenu);
missionScene.addEventListener("pointermove", handleScenePointerMove);
missionScene.addEventListener("pointerdown", handleScenePointerDown);

missionStateScreen.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (mission.state === "paused") {
    toggleMissionPause();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Escape" && mission.placementMode) {
    cancelBarrierPlacement();
  }
  if (event.code === "KeyP" && !event.repeat && !helpModal.open) {
    toggleMissionPause();
  }
});

helpButton.addEventListener("click", () => {
  helpModal.showModal();
});

closeHelpButton.addEventListener("click", () => {
  helpModal.close();
});

acknowledgeButton.addEventListener("click", () => {
  helpModal.close();
});

if ("ResizeObserver" in window) {
  const sceneObserver = new ResizeObserver(resizeEnvironment);
  sceneObserver.observe(gameCanvas);
} else {
  window.addEventListener("resize", resizeEnvironment);
}

updateSoundToggle();
updateScoreHud();
updateSurvivalClock();
resizeEnvironment();
if (!prefersReducedMotion) {
  scheduleAnimationFrame();
}
