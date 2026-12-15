"use strict";

const gameState = {
  score: 0,
  health: 100,
  energy: 100,
  level: 1,
  currentScreen: "menu",
  settings: {
    sound: false,
    music: false,
    animations: true
  }
};

const settingsStorageKey = "meteor-engineer-settings";
let gameInitialized = false;
let audioContext = null;
let musicNodes = null;

const screenIds = {
  menu: "main-menu",
  instructions: "how-to-play",
  arena: "arena",
  "game-over": "game-over",
  victory: "victory"
};

function getElement(id) {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Required game element "${id}" was not found.`);
  }
  return element;
}

function showScreen(screenName) {
  if (!Object.prototype.hasOwnProperty.call(screenIds, screenName)) {
    throw new Error(`Unknown game screen "${screenName}".`);
  }

  Object.keys(screenIds).forEach((name) => {
    getElement(screenIds[name]).hidden = name !== screenName;
  });
  gameState.currentScreen = screenName;

  if (screenName === "arena") {
    drawArena();
  }
}

function updateHud() {
  getElement("score-value").textContent = String(gameState.score).padStart(6, "0");
  getElement("health-value").textContent = String(gameState.health);
  getElement("energy-value").textContent = String(gameState.energy);
  getElement("level-value").textContent = String(gameState.level).padStart(2, "0");
  getElement("health-meter").style.width = `${gameState.health}%`;
  getElement("energy-meter").style.width = `${gameState.energy}%`;
}

function resetGameState() {
  gameState.score = 0;
  gameState.health = 100;
  gameState.energy = 100;
  gameState.level = 1;
  updateHud();
}

function startGame() {
  resetGameState();
  showScreen("arena");
}

function returnToMainMenu() {
  showScreen("menu");
}

function restartGame() {
  startGame();
}

function updateResultScores() {
  const formattedScore = String(gameState.score).padStart(6, "0");
  getElement("game-over-score").textContent = formattedScore;
  getElement("victory-score").textContent = formattedScore;
}

function setSettingsStatus(message) {
  getElement("settings-status").textContent = message;
}

function loadSettings() {
  try {
    const storedSettings = window.sessionStorage.getItem(settingsStorageKey);
    if (!storedSettings) {
      return;
    }

    const settings = JSON.parse(storedSettings);
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
      throw new Error("Saved settings have an invalid format.");
    }

    Object.keys(gameState.settings).forEach((key) => {
      if (typeof settings[key] === "boolean") {
        gameState.settings[key] = settings[key];
      }
    });
  } catch (error) {
    setSettingsStatus(`Settings could not be restored: ${error.message}`);
  }
}

function saveSettings() {
  try {
    window.sessionStorage.setItem(settingsStorageKey, JSON.stringify(gameState.settings));
    setSettingsStatus("");
  } catch (error) {
    setSettingsStatus(`Settings could not be saved: ${error.message}`);
  }
}

function applySettingsToControls() {
  getElement("sound-toggle").checked = gameState.settings.sound;
  getElement("music-toggle").checked = gameState.settings.music;
  getElement("animation-toggle").checked = gameState.settings.animations;
}

function getAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    throw new Error("Web Audio is not supported in this browser.");
  }

  if (!audioContext) {
    audioContext = new AudioContextConstructor();
  }
  return audioContext;
}

async function resumeAudioContext() {
  const context = getAudioContext();
  if (context.state === "suspended") {
    await context.resume();
  }
  return context;
}

async function playUiTone() {
  if (!gameState.settings.sound) {
    return;
  }

  try {
    const context = await resumeAudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, now);
    oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.025, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.addEventListener("ended", () => {
      oscillator.disconnect();
      gain.disconnect();
    }, { once: true });
    oscillator.start(now);
    oscillator.stop(now + 0.13);
  } catch (error) {
    setSettingsStatus(`Sound is unavailable: ${error.message}`);
  }
}

function stopAmbientMusic() {
  if (!musicNodes) {
    return;
  }

  musicNodes.oscillators.forEach((oscillator) => {
    oscillator.stop();
    oscillator.disconnect();
  });
  musicNodes.gain.disconnect();
  musicNodes = null;
}

async function synchronizeAmbientMusic() {
  if (!gameState.settings.music) {
    stopAmbientMusic();
    return;
  }

  try {
    const context = await resumeAudioContext();
    if (!gameState.settings.music || musicNodes) {
      return;
    }

    const gain = context.createGain();
    const now = context.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.009, now + 1);
    gain.connect(context.destination);

    const oscillators = [55, 82.41, 110].map((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = index === 2 ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.connect(gain);
      oscillator.start(now);
      return oscillator;
    });
    musicNodes = { oscillators, gain };
  } catch (error) {
    setSettingsStatus(`Music is unavailable: ${error.message}`);
  }
}

function bindSetting(id, settingName) {
  const input = getElement(id);
  input.addEventListener("change", () => {
    gameState.settings[settingName] = input.checked;
    saveSettings();

    if (settingName === "music") {
      void synchronizeAmbientMusic();
    } else if (settingName === "sound" && input.checked) {
      void playUiTone();
    }
  });
}

function drawArena() {
  const canvas = getElement("game-canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("The browser could not initialize the game canvas.");
  }

  const bounds = canvas.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const width = bounds.width;
  const height = bounds.height;
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#0b1727");
  background.addColorStop(0.55, "#080f1c");
  background.addColorStop(1, "#101526");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  for (let index = 0; index < 85; index += 1) {
    const x = ((index * 137.5) % 997) / 997 * width;
    const y = ((index * 83.7) % 991) / 991 * height;
    const radius = index % 9 === 0 ? 1.35 : 0.65;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = index % 9 === 0 ? "rgba(133, 226, 232, 0.75)" : "rgba(209, 228, 242, 0.58)";
    context.fill();
  }

  const centerX = width * 0.5;
  const centerY = height * 0.52;
  const stationSize = Math.min(width * 0.115, height * 0.19, 84);
  context.save();
  context.translate(centerX, centerY);
  context.strokeStyle = "rgba(102, 228, 230, 0.24)";
  context.lineWidth = 1;
  context.beginPath();
  context.ellipse(0, 0, stationSize * 2.2, stationSize * 0.7, -0.25, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = "rgba(102, 228, 230, 0.42)";
  context.beginPath();
  context.ellipse(0, 0, stationSize * 1.55, stationSize * 0.48, 0.34, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#182b3a";
  context.strokeStyle = "#75e3e1";
  context.lineWidth = 1.5;
  context.fillRect(-stationSize * 0.22, -stationSize * 0.22, stationSize * 0.44, stationSize * 0.44);
  context.strokeRect(-stationSize * 0.22, -stationSize * 0.22, stationSize * 0.44, stationSize * 0.44);
  context.fillStyle = "#92f2eb";
  context.fillRect(-stationSize * 0.06, -stationSize * 0.06, stationSize * 0.12, stationSize * 0.12);
  context.fillStyle = "#254050";
  context.fillRect(-stationSize * 1.15, -stationSize * 0.11, stationSize * 0.8, stationSize * 0.22);
  context.fillRect(stationSize * 0.35, -stationSize * 0.11, stationSize * 0.8, stationSize * 0.22);
  context.strokeStyle = "rgba(117, 227, 225, 0.7)";
  context.strokeRect(-stationSize * 1.15, -stationSize * 0.11, stationSize * 0.8, stationSize * 0.22);
  context.strokeRect(stationSize * 0.35, -stationSize * 0.11, stationSize * 0.8, stationSize * 0.22);
  context.restore();

  const glow = context.createRadialGradient(centerX, centerY, stationSize, centerX, centerY, stationSize * 4);
  glow.addColorStop(0, "rgba(45, 154, 168, 0.12)");
  glow.addColorStop(1, "rgba(45, 154, 168, 0)");
  context.fillStyle = glow;
  context.fillRect(centerX - stationSize * 4, centerY - stationSize * 4, stationSize * 8, stationSize * 8);
}

function initializeGame() {
  if (gameInitialized) {
    return;
  }
  gameInitialized = true;

  loadSettings();
  applySettingsToControls();
  updateHud();
  updateResultScores();
  showScreen("menu");

  bindSetting("sound-toggle", "sound");
  bindSetting("music-toggle", "music");
  bindSetting("animation-toggle", "animations");

  getElement("home-link").addEventListener("click", (event) => {
    event.preventDefault();
    returnToMainMenu();
  });
  getElement("start-button").addEventListener("click", startGame);
  getElement("how-to-button").addEventListener("click", () => showScreen("instructions"));
  getElement("briefing-back-button").addEventListener("click", returnToMainMenu);
  getElement("arena-menu-button").addEventListener("click", returnToMainMenu);
  getElement("game-over-restart-button").addEventListener("click", restartGame);
  getElement("game-over-menu-button").addEventListener("click", returnToMainMenu);
  getElement("victory-restart-button").addEventListener("click", restartGame);
  getElement("victory-menu-button").addEventListener("click", returnToMainMenu);

  document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest(".button")) {
      void playUiTone();
    }
  });
  window.addEventListener("pointerdown", () => {
    if (gameState.settings.music) {
      void synchronizeAmbientMusic();
    }
  }, { passive: true });
  window.addEventListener("resize", () => {
    if (gameState.currentScreen === "arena") {
      drawArena();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeGame, { once: true });
} else {
  initializeGame();
}
