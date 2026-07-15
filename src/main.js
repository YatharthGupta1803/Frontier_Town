import * as THREE from 'three';
import { Cowboy } from './engine/Cowboy.js';
import { Environment } from './engine/Environment.js';
import { NetworkManager } from './network/socket.js';
import { IntroCutscene } from '../cutscene/IntroCutscene.js';

// --- YouTube Background Music Player ---
let ytPlayer = null;
let gongPlayer = null;
let gunshotPlayer = null;
let userInteracted = false;
let isMusicOn = true;

const tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
const firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

window.onYouTubeIframeAPIReady = function() {
  // Background music player
  ytPlayer = new YT.Player('yt-player', {
    height: '0',
    width: '0',
    videoId: 'FvzYMyeTdQc',
    playerVars: {
      autoplay: 0,
      loop: 1,
      playlist: 'FvzYMyeTdQc',
      controls: 0,
      disablekb: 1,
      fs: 0,
      modestbranding: 1,
      rel: 0,
      showinfo: 0
    },
    events: {
      onReady: (event) => {
        event.target.setVolume(30); // 30% volume
        if (userInteracted && isMusicOn) {
          event.target.playVideo();
        }
      },
      onStateChange: (event) => {
        if (event.data === YT.PlayerState.ENDED) {
          event.target.playVideo();
        }
      }
    }
  });

  // Gong sound player
  gongPlayer = new YT.Player('gong-player', {
    height: '0',
    width: '0',
    videoId: '-6qZ9A6GFik',
    playerVars: {
      autoplay: 0,
      loop: 0,
      controls: 0,
      disablekb: 1,
      fs: 0,
      modestbranding: 1,
      rel: 0,
      showinfo: 0
    },
    events: {
      onReady: (event) => {
        event.target.setVolume(100); // full volume for impact
        if (userInteracted) {
          event.target.playVideo();
          event.target.pauseVideo();
        }
      },
      onStateChange: (event) => {
        if (event.data === YT.PlayerState.PLAYING) {
          onGongSoundStarted();
        }
      }
    }
  });

  // Gunshot sound player
  gunshotPlayer = new YT.Player('gunshot-player', {
    height: '0',
    width: '0',
    videoId: 'lGNwnstqAO4',
    playerVars: {
      autoplay: 0,
      loop: 0,
      controls: 0,
      disablekb: 1,
      fs: 0,
      modestbranding: 1,
      rel: 0,
      showinfo: 0
    },
    events: {
      onReady: (event) => {
        event.target.setVolume(100); // full volume for gunshots
        if (userInteracted) {
          event.target.playVideo();
          event.target.pauseVideo();
        }
      }
    }
  });
};

function startBgMusic() {
  userInteracted = true;
  let ytReady = (ytPlayer && typeof ytPlayer.playVideo === 'function');
  let gongReady = (gongPlayer && typeof gongPlayer.playVideo === 'function');
  let gunshotReady = (gunshotPlayer && typeof gunshotPlayer.playVideo === 'function');

  if (ytReady) {
    if (isMusicOn) {
      ytPlayer.playVideo();
    } else {
      ytPlayer.pauseVideo();
    }
  }
  if (gongReady) {
    gongPlayer.playVideo();
    gongPlayer.pauseVideo();
  }
  if (gunshotReady) {
    gunshotPlayer.playVideo();
    gunshotPlayer.pauseVideo();
  }

  // Only remove listeners if all players are successfully initialized and played/primed
  if (ytReady && gongReady && gunshotReady) {
    window.removeEventListener('pointerdown', startBgMusic);
    window.removeEventListener('keydown', startBgMusic);
  }
}

function updateMusicUI() {
  const btn = document.getElementById('btn-toggle-music');
  if (btn) {
    btn.innerHTML = isMusicOn ? '🔊 MUSIC: ON' : '🔇 MUSIC: OFF';
  }
}

window.addEventListener('pointerdown', startBgMusic);
window.addEventListener('keydown', startBgMusic);

// --- Global Audio Synthesizer (Zero-Assets Sound Effects) ---
let audioCtx = null;
let speechVoice = null;

if ('speechSynthesis' in window) {
  const loadVoices = () => {
    const voices = window.speechSynthesis.getVoices();
    speechVoice = voices.find(v => {
      const name = v.name.toLowerCase();
      return (name.includes('male') || name.includes('david') || name.includes('daniel') || name.includes('alex') || name.includes('google us')) && v.lang.startsWith('en');
    });
  };
  loadVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
}

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSpeech(text) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.1; // crisp pacing
    utterance.pitch = 0.75; // gravelly voice tone
    if (speechVoice) {
      utterance.voice = speechVoice;
    }
    window.speechSynthesis.speak(utterance);
  }
}

function playTickSound() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(650, audioCtx.currentTime);
  
  gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.06);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.07);
}

function playSyntheticGunshot() {
  if (!audioCtx) return;

  // 1. White Noise for muzzle blast hiss
  const bufferSize = audioCtx.sampleRate * 0.5; // 0.5s duration
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const noiseNode = audioCtx.createBufferSource();
  noiseNode.buffer = buffer;

  const noiseFilter = audioCtx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 1000;
  
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.6, audioCtx.currentTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);

  noiseNode.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  gainNodeConnect(noiseGain);

  // 2. Low Oscillator Boom
  const osc = audioCtx.createOscillator();
  const oscGain = audioCtx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(140, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.15);
  
  oscGain.gain.setValueAtTime(1.0, audioCtx.currentTime);
  oscGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
  
  osc.connect(oscGain);
  oscGain.connect(audioCtx.destination);
  
  noiseNode.start();
  osc.start();
  osc.stop(audioCtx.currentTime + 0.45);
}

function playGunshotSound() {
  if (gunshotPlayer && typeof gunshotPlayer.playVideo === 'function') {
    gunshotPlayer.seekTo(0.0, true);
    gunshotPlayer.playVideo();
  } else {
    playSyntheticGunshot();
  }
}

// Helper function to connect gain nodes cleanly
function gainNodeConnect(node) {
  node.connect(audioCtx.destination);
}

function playDryFireSound() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'square';
  osc.frequency.setValueAtTime(150, audioCtx.currentTime);
  
  gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.04);
}

function playWhipCrackSound() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(800, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(2200, audioCtx.currentTime + 0.12);
  
  gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.16);
}

const churchBellAudio = new Audio('/dist/universfield-single-church-bell-156463.mp3');

function playChurchBell() {
  churchBellAudio.currentTime = 0;
  churchBellAudio.play().catch(err => console.error("Error playing church bell:", err));
}

function playGongSound() {
  if (gongPlayer && typeof gongPlayer.playVideo === 'function') {
    gongPlayer.seekTo(2.0, true); // Seek to 2.0s to bypass silent introduction and play instantly
    gongPlayer.playVideo();
  }
}

function stopGongSound() {
  if (gongPlayer && typeof gongPlayer.pauseVideo === 'function') {
    gongPlayer.pauseVideo();
  }
}

function onGongSoundStarted() {
  if (gameState === 'COUNTDOWN' || gameState === 'WAITING_FOR_GONG') {
    gameState = 'DRAW';
    
    const countTextEl = document.getElementById('countdown-text');
    if (countTextEl) {
      countTextEl.classList.remove('countdown-bounce');
      countTextEl.classList.add('draw-pulse');
      countTextEl.innerText = 'SHOOT!';
    }

    // Cowboys spin around instantly to face each other
    cowboyPlayer.spin();
    cowboyOpponent.spin();

    // Snap camera to over-the-shoulder perspective of Player 1
    targetCamPos.set(cowboyPlayer.mesh.position.x - 1.8, 1.6, 1.0);
    targetCamLookAt.set(cowboyOpponent.mesh.position.x, 1.2, 0);

    if (gameMode === 'singleplayer') {
      spDrawTime = Date.now();
      triggerBotReaction();
      
      spTimeoutTimer = setTimeout(() => {
        resolveLocalRoundTimeout();
      }, 4000);
    } else {
      localDrawTime = Date.now();
    }
  }
}


// --- Game Initialization Variables ---
let scene, camera, renderer;
let environment, cowboyPlayer, cowboyOpponent;
let clock;

let gameMode = 'singleplayer'; // 'singleplayer' | 'multiplayer'
let gameState = 'MENU'; // 'MENU' | 'LOBBY' | 'COUNTDOWN' | 'DRAW' | 'RESOLUTION'
let activeCutscene = null;

// Single Player State variables
let botDifficulty = 'medium';
let spRound = 1;
let spScores = { player: 0, bot: 0 };
let spDrawTime = 0;
let localDrawTime = 0;
let spCountdownTimer = null;
let spTimeoutTimer = null;
let hasShot = false;

// Network Manager instance
let network = null;

// Camera dynamics
let targetCamPos = new THREE.Vector3(-14, 5, 14);
let targetCamLookAt = new THREE.Vector3(0, 2, 0);
let currentCamLookAt = new THREE.Vector3(0, 2, 0);

// --- Dom Hook Elements ---
const screens = {
  landing: document.getElementById('landing-screen'),
  menu: document.getElementById('menu-screen'),
  difficulty: document.getElementById('difficulty-screen'),
  tokenInput: document.getElementById('token-input-screen'),
  lobby: document.getElementById('lobby-screen'),
  instructions: document.getElementById('instructions-screen'),
  hud: document.getElementById('hud-layer'),
  result: document.getElementById('result-screen'),
  uiLayer: document.getElementById('ui-layer')
};

// Start setup
init3DScene();
setupUIHandlers();
animate();

// Touch events disabled per request: Spacebar only.


// --- 3D Scene Initialization ---
function init3DScene() {
  clock = new THREE.Clock();

  // Create Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd95738); // Sunset warm pink/orange

  // Atmospheric sunset fog
  scene.fog = new THREE.FogExp2(0xd95738, 0.02);

  // Setup Camera
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
  // Default camera orbiting path starting coordinates
  camera.position.set(-26, 8, 14);

  // Renderer Settings
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('canvas-container').appendChild(renderer.domElement);

  // Environment and Lighting Setup
  environment = new Environment();
  scene.add(environment.group);

  // Soft Ambient Sunset lighting
  const ambientLight = new THREE.AmbientLight(0xff7552, 0.75);
  scene.add(ambientLight);

  // Strong Directional Light for casting shadows (Golden Hour angle)
  const dirLight = new THREE.DirectionalLight(0xffbe73, 2.0);
  dirLight.position.set(-35, 14, -18);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 80;
  
  // Shadow boundaries box adjustments
  const d = 25;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;

  scene.add(dirLight);

  // Instantiate Cowboys
  // Player 1 (Local - left side, walks -X direction)
  cowboyPlayer = new Cowboy('player1');
  cowboyPlayer.mesh.position.set(-0.8, 0, 0);
  cowboyPlayer.mesh.rotation.y = -Math.PI / 2; // face +X
  scene.add(cowboyPlayer.mesh);

  // Player 2 (Opponent - right side, walks +X direction)
  cowboyOpponent = new Cowboy('player2');
  cowboyOpponent.mesh.position.set(0.8, 0, 0);
  cowboyOpponent.mesh.rotation.y = Math.PI / 2; // face -X
  scene.add(cowboyOpponent.mesh);

  // Handle Resize
  window.addEventListener('resize', onWindowResize, false);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}


// --- Main 3D Animation & Rendering Loop ---
function animate() {
  requestAnimationFrame(animate);

  const deltaTime = clock.getDelta();

  // Update animated entities
  if (cowboyPlayer) cowboyPlayer.update(deltaTime);
  if (cowboyOpponent) cowboyOpponent.update(deltaTime);
  if (environment) environment.update(deltaTime);

  // Smooth Camera Movements
  updateCamera(deltaTime);

  renderer.render(scene, camera);
}

function updateCamera(deltaTime) {
  if (gameState === 'MENU') {
    // Lazy orbiting panning during Menu mode
    const speed = 0.12;
    const time = Date.now() * 0.001 * speed;
    targetCamPos.set(
      Math.sin(time) * 18 - 8,
      4.5 + Math.sin(time * 0.5) * 1.5,
      Math.cos(time) * 18
    );
    targetCamLookAt.set(0, 1.8, 0);
  } else if (gameState === 'CUTSCENE') {
    if (activeCutscene) {
      activeCutscene.update(deltaTime, targetCamPos, targetCamLookAt);
    }
  } else if (gameState === 'COUNTDOWN') {
    // Profile tracking camera that dynamically backs out as cowboys walk apart
    const dist = Math.abs(cowboyPlayer.mesh.position.x - cowboyOpponent.mesh.position.x);
    targetCamPos.set(0, 2.0 + dist * 0.1, 7.0 + dist * 0.75);
    targetCamLookAt.set(0, 1.3, 0);
  } else if (gameState === 'DRAW') {
    // Snap camera behind local player looking at opponent
    targetCamPos.set(cowboyPlayer.mesh.position.x - 1.8, 1.6, 1.0);
    targetCamLookAt.set(cowboyOpponent.mesh.position.x, 1.2, 0);
  }

  // Linear interpolation (lerp) towards target coordinates
  camera.position.lerp(targetCamPos, deltaTime * 3.5);
  currentCamLookAt.lerp(targetCamLookAt, deltaTime * 4.0);
  camera.lookAt(currentCamLookAt);
}


// --- Dynamic UI State Handling ---
function showScreen(screenToShow) {
  Object.values(screens).forEach(screen => {
    if (screen && screen !== screens.uiLayer) {
      screen.classList.add('hidden');
    }
  });
  if (screenToShow) {
    screenToShow.classList.remove('hidden');
    screens.uiLayer.classList.remove('overlay-hidden');
    screens.uiLayer.classList.add('overlay-visible');
  } else {
    // Hide UI entirely during active duel
    screens.uiLayer.classList.add('overlay-hidden');
    screens.uiLayer.classList.remove('overlay-visible');
  }
}


// --- Input Event Binding (SPACE / Mobile Tap) ---
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    // Prevent default scroll behavior
    e.preventDefault();
    triggerPlayerAction();
  }
});

// Bind pointerdown and touchstart for mobile/touch shooting
const mobileTapZone = document.getElementById('mobile-tap-zone');
if (mobileTapZone) {
  const handleTouchShoot = (e) => {
    e.preventDefault();
    triggerPlayerAction();
  };
  mobileTapZone.addEventListener('pointerdown', handleTouchShoot);
  mobileTapZone.addEventListener('touchstart', handleTouchShoot, { passive: false });
}

function triggerPlayerAction() {
  initAudio(); // Unlock audio context on action

  // Only allow action during active play states
  if (gameState === 'COUNTDOWN' || gameState === 'WAITING_FOR_GONG' || gameState === 'DRAW') {
    if (gameMode === 'singleplayer') {
      resolvePlayerShootLocal();
    } else {
      // Send WebSocket action to server with client measured reaction offset
      if (network) {
        const reactionTime = Date.now() - localDrawTime;
        network.shoot(reactionTime);
      }
    }
  }
}


// --- Local Single-Player Core Gameplay Logic ---

function startSinglePlayerMatch() {
  initAudio();
  gameMode = 'singleplayer';
  spRound = 1;
  spScores.player = 0;
  spScores.bot = 0;

  // Set names in HUD
  document.getElementById('hud-name-local').innerText = document.getElementById('nickname-input').value.toUpperCase() || 'YOU';
  document.getElementById('hud-name-opponent').innerText = `${botDifficulty.toUpperCase()} BOT`;

  initLocalRound();
}

function startMatchIntro(onComplete) {
  gameState = 'CUTSCENE';
  showScreen(null);
  
  // Reset cowboys
  cowboyPlayer.reset();
  cowboyOpponent.reset();
  cowboyPlayer.mesh.position.set(-0.8, 0, 0);
  cowboyPlayer.mesh.rotation.y = -Math.PI / 2;
  cowboyOpponent.mesh.position.set(0.8, 0, 0);
  cowboyOpponent.mesh.rotation.y = Math.PI / 2;
  
  activeCutscene = new IntroCutscene({
    cowboyPlayer,
    cowboyOpponent,
    playChurchBell,
    playWhipCrackSound,
    onComplete: () => {
      activeCutscene = null;
      gameState = 'MENU';
      onComplete();
    }
  });
  
  activeCutscene.start();
}

function initLocalRound() {
  gameState = 'COUNTDOWN';
  hasShot = false;
  
  // Clean elements and hide panels
  showScreen(null);
  screens.hud.classList.remove('hidden');

  document.getElementById('round-number').innerText = `ROUND ${spRound}`;
  document.getElementById('hud-score-local').innerText = spScores.player;
  document.getElementById('hud-score-opponent').innerText = spScores.bot;

  // Reset Cowboys in 3D
  cowboyPlayer.reset();
  cowboyOpponent.reset();

  // Face away initially (back-to-back: player faces left/negative X, bot faces right/positive X)
  cowboyPlayer.mesh.position.set(-0.8, 0, 0);
  cowboyPlayer.mesh.rotation.y = -Math.PI / 2; // face -X
  
  cowboyOpponent.mesh.position.set(0.8, 0, 0);
  cowboyOpponent.mesh.rotation.y = Math.PI / 2; // face +X

  // Reset Camera: profile tracking camera
  targetCamPos.set(0, 2.5, 9);
  targetCamLookAt.set(0, 1.2, 0);

  // Set states
  cowboyPlayer.setState('walking');
  cowboyOpponent.setState('walking');

  // Trigger 5s tick countdown
  let count = 5;
  const countTextEl = document.getElementById('countdown-text');
  countTextEl.classList.remove('draw-pulse');
  countTextEl.classList.add('countdown-bounce');
  
  // Show mobile tap zone on mobile/touch screens during play
  const mobileZone = document.getElementById('mobile-tap-zone');
  if (mobileZone) {
    mobileZone.classList.remove('hidden');
  }

  spCountdownTimer = setInterval(() => {
    count--;
    if (count > 0) {
      countTextEl.innerText = count;
      
      // Step cowboys slightly further apart on each tick
      // Player 1 walks left (-X), Player 2 walks right (+X)
      cowboyPlayer.mesh.position.x -= 0.65;
      cowboyOpponent.mesh.position.x += 0.65;
    } else {
      clearInterval(spCountdownTimer);
      spCountdownTimer = null;
      countTextEl.innerText = ''; // Clear number 1 from screen during suspense delay
      
      // Random draw delay between 2 and 15 seconds (2000ms to 15000ms) for Spaghetti Western suspense
      const randomDelay = 2000 + Math.random() * 13000;
      spCountdownTimer = setTimeout(() => {
        triggerLocalDraw();
      }, randomDelay);
    }
  }, 1000);
}

function triggerLocalDraw() {
  gameState = 'WAITING_FOR_GONG';
  playGongSound();
}

function triggerBotReaction() {
  // Determine response speed based on difficulty settings
  let minTime = 300;
  let maxTime = 500;

  if (botDifficulty === 'easy') {
    minTime = 380; maxTime = 550;
  } else if (botDifficulty === 'medium') {
    minTime = 260; maxTime = 350;
  } else if (botDifficulty === 'hard') {
    minTime = 180; maxTime = 250;
  } else if (botDifficulty === 'desperado') {
    minTime = 125; maxTime = 160;
  }

  const reactionTime = minTime + Math.random() * (maxTime - minTime);

  setTimeout(() => {
    // Check if bot can shoot (nobody won or fouled yet)
    if (gameState === 'DRAW' && !hasShot) {
      resolveBotShootLocal(reactionTime);
    }
  }, reactionTime);
}

function resolvePlayerShootLocal() {
  if (hasShot) return;

  const now = Date.now();

  if (gameState === 'COUNTDOWN' || gameState === 'WAITING_FOR_GONG') {
    // FOUL: early shoot
    hasShot = true;
    if (spCountdownTimer) {
      clearInterval(spCountdownTimer);
      clearTimeout(spCountdownTimer);
      spCountdownTimer = null;
    }
    
    playDryFireSound();
    cowboyPlayer.triggerJam();
    
    // Bot takes immediate counter-shot
    setTimeout(() => {
      playGunshotSound();
      cowboyOpponent.spin(); // Bot spins
      cowboyOpponent.drawAndShoot();
      cowboyPlayer.die();
      
      resolveLocalRoundFinish('bot', 'Foul! You drew early and jammed your gun. Bot shot you down!');
    }, 500);

  } else if (gameState === 'DRAW') {
    hasShot = true;
    clearTimeout(spTimeoutTimer);

    const reactionTime = now - spDrawTime;
    playGunshotSound();
    cowboyPlayer.spin(); // Shooter spins around to face opponent
    cowboyPlayer.drawAndShoot();
    cowboyOpponent.die(); // Opponent gets shot in the back

    // Focus camera first on the dead player (loser cowboyOpponent) on the ground
    targetCamPos.set(cowboyOpponent.mesh.position.x - 1.8, 1.2, 1.6);
    targetCamLookAt.set(cowboyOpponent.mesh.position.x, 0.9, 0);

    // Then transition to the winner cowboyPlayer after 1.4 seconds
    setTimeout(() => {
      targetCamPos.set(cowboyPlayer.mesh.position.x + 1.8, 1.2, 1.6);
      targetCamLookAt.set(cowboyPlayer.mesh.position.x, 0.9, 0);
    }, 1400);

    resolveLocalRoundFinish('player', `You shot in ${reactionTime.toFixed(0)}ms! Beat the computer bot.`);
  }
}

function resolveBotShootLocal(botReactionTime) {
  if (hasShot) return;
  hasShot = true;
  clearTimeout(spTimeoutTimer);

  playGunshotSound();
  cowboyOpponent.spin(); // Shooter spins around to face player
  cowboyOpponent.drawAndShoot();
  cowboyPlayer.die(); // Player gets shot in the back

  // Focus camera first on the dead player (loser cowboyPlayer) on the ground
  targetCamPos.set(cowboyPlayer.mesh.position.x + 1.8, 1.2, 1.6);
  targetCamLookAt.set(cowboyPlayer.mesh.position.x, 0.9, 0);

  // Then transition to the winner cowboyOpponent after 1.4 seconds
  setTimeout(() => {
    targetCamPos.set(cowboyOpponent.mesh.position.x - 1.8, 1.2, 1.6);
    targetCamLookAt.set(cowboyOpponent.mesh.position.x, 0.9, 0);
  }, 1400);

  resolveLocalRoundFinish('bot', `Bot drew and shot in ${botReactionTime.toFixed(0)}ms! Better luck next time.`);
}

function resolveLocalRoundTimeout() {
  if (hasShot) return;
  hasShot = true;

  // Both draw but too slow
  const countTextEl = document.getElementById('countdown-text');
  countTextEl.innerText = 'TOO SLOW!';
  
  resolveLocalRoundFinish('none', 'Neither cowboy fired in time. Tumbleweeds continue to roll.');
}

function resolveLocalRoundFinish(winner, reason) {
  gameState = 'RESOLUTION';
  stopGongSound();
  
  // Hide mobile tap zone
  const mobileZone = document.getElementById('mobile-tap-zone');
  if (mobileZone) {
    mobileZone.classList.add('hidden');
  }
  
  // Clear the center "SHOOT!" text immediately so players don't think it is a tie
  const countTextEl = document.getElementById('countdown-text');
  if (countTextEl && countTextEl.innerText === 'SHOOT!') {
    countTextEl.innerText = '';
    countTextEl.classList.remove('draw-pulse');
  }
  
  if (winner === 'player') spScores.player++;
  if (winner === 'bot') spScores.bot++;

  setTimeout(() => {
    // Hide HUD text
    document.getElementById('countdown-text').innerText = '';
    
    const isGameOver = spScores.player >= 2 || spScores.bot >= 2;
    
    const resTitle = document.getElementById('result-title');
    const resReason = document.getElementById('result-reason');
    
    // Set score summary
    document.getElementById('stat-name-1').innerText = document.getElementById('nickname-input').value.toUpperCase() || 'YOU';
    document.getElementById('stat-score-1').innerText = spScores.player;
    
    document.getElementById('stat-name-2').innerText = `${botDifficulty.toUpperCase()} BOT`;
    document.getElementById('stat-score-2').innerText = spScores.bot;

    if (isGameOver) {
      const matchWinner = spScores.player >= 2 ? 'player' : 'bot';
      
      if (matchWinner === 'player') {
        resTitle.innerText = 'MATCH VICTORY!';
        resTitle.className = 'title-large victory';
      } else {
        resTitle.innerText = 'MATCH LOST...';
        resTitle.className = 'title-large wasted';
      }
      resReason.innerText = `Final Winner: ${matchWinner === 'player' ? 'YOU' : 'BOT'}.\n${reason}`;
      
      document.getElementById('btn-rematch').innerText = 'PLAY AGAIN';
    } else {
      resTitle.innerText = winner === 'player' ? 'ROUND WON' : (winner === 'bot' ? 'ROUND LOST' : 'ROUND TIE');
      resTitle.className = winner === 'player' ? 'title-large victory' : (winner === 'bot' ? 'title-large wasted' : 'title-large');
      resReason.innerText = reason;
      
      document.getElementById('btn-rematch').innerText = 'NEXT ROUND';
    }

    showScreen(screens.result);
  }, 3200); 
}


// --- Online Multiplayer Core Logic ---

function setupMultiplayerCallbacks() {
  gameMode = 'multiplayer';
  const callbacks = {
    onRoomCreated: (token, players) => {
      document.getElementById('display-room-token').innerText = token;
      updateLobbySlots(players);
      
      // Update ready button state
      const readyBtn = document.getElementById('btn-lobby-ready');
      readyBtn.disabled = true; // wait for player 2
      readyBtn.innerText = 'READY TO DUEL';
      readyBtn.classList.remove('btn-success');
      readyBtn.classList.add('btn-primary');

      showScreen(screens.lobby);
    },

    onRoomUpdated: (players) => {
      updateLobbySlots(players);
      
      // Enable ready button if 2 players are present
      const readyBtn = document.getElementById('btn-lobby-ready');
      if (players.length === 2) {
        readyBtn.disabled = false;
      } else {
        readyBtn.disabled = true;
      }
    },

    onJoinError: (msg) => {
      const errEl = document.getElementById('join-error-message');
      errEl.innerText = msg;
      setTimeout(() => { errEl.innerText = ''; }, 3000);
    },

    onCountdownStart: () => {
      gameState = 'COUNTDOWN';
      showScreen(null);
      screens.hud.classList.remove('hidden');

      // Update Names on HUD
      const localId = network.getPlayerId();
      const localPlayer = network.playersCached?.find(p => p.id === localId);
      const oppPlayer = network.playersCached?.find(p => p.id !== localId);

      document.getElementById('hud-name-local').innerText = localPlayer?.nickname.toUpperCase() || 'YOU';
      document.getElementById('hud-name-opponent').innerText = oppPlayer?.nickname.toUpperCase() || 'OPPONENT';
      
      document.getElementById('hud-score-local').innerText = localPlayer?.score || 0;
      document.getElementById('hud-score-opponent').innerText = oppPlayer?.score || 0;

      // Reset positions
      cowboyPlayer.reset();
      cowboyOpponent.reset();

      cowboyPlayer.mesh.position.set(-0.8, 0, 0);
      cowboyPlayer.mesh.rotation.y = -Math.PI / 2; // face -X
      
      cowboyOpponent.mesh.position.set(0.8, 0, 0);
      cowboyOpponent.mesh.rotation.y = Math.PI / 2; // face +X

      // Set camera
      targetCamPos.set(0, 2.5, 9);
      targetCamLookAt.set(0, 1.2, 0);

      cowboyPlayer.setState('walking');
      cowboyOpponent.setState('walking');

      const mobileZone = document.getElementById('mobile-tap-zone');
      if (mobileZone) {
        mobileZone.classList.remove('hidden');
      }

      const countTextEl = document.getElementById('countdown-text');
      countTextEl.classList.remove('draw-pulse');
      countTextEl.classList.add('countdown-bounce');
      
    },

    onCountdownTick: (count) => {
      const countTextEl = document.getElementById('countdown-text');
      if (count === 0) {
        countTextEl.innerText = '';
      } else {
        countTextEl.innerText = count;
        // Step cowboys
        cowboyPlayer.mesh.position.x -= 0.65;
        cowboyOpponent.mesh.position.x += 0.65;
      }
    },

    onDrawSignal: () => {
      gameState = 'WAITING_FOR_GONG';
      playGongSound();
    },

    onPlayerShotLogged: (playerId) => {
      // Play a quick sound click indicating a shot buffer
      playDryFireSound();
    },

    onPlayerFouled: (playerId, nickname) => {
      const isLocal = (playerId === network.getPlayerId());
      if (isLocal) {
        cowboyPlayer.triggerJam();
      } else {
        cowboyOpponent.triggerJam();
      }
    },

    onRoundResolved: ({ round, winnerId, loserId, reason, players, matchWinnerId }) => {
      gameState = 'RESOLUTION';
      stopGongSound();
      const localId = network.getPlayerId();
      
      // Hide mobile tap zone
      const mobileZone = document.getElementById('mobile-tap-zone');
      if (mobileZone) {
        mobileZone.classList.add('hidden');
      }
      
      // Clear "SHOOT!" immediately if someone shot, or display timeout/foul status in the center
      const countTextEl = document.getElementById('countdown-text');
      if (countTextEl) {
        if (winnerId || loserId) {
          if (countTextEl.innerText === 'SHOOT!') {
            countTextEl.innerText = '';
            countTextEl.classList.remove('draw-pulse');
          }
        } else {
          // Double foul or timeout
          if (reason.toLowerCase().includes('slow') || reason.toLowerCase().includes('time')) {
            countTextEl.innerText = 'TOO SLOW!';
            countTextEl.classList.remove('draw-pulse');
          } else {
            countTextEl.innerText = 'DOUBLE FOUL!';
            countTextEl.classList.remove('draw-pulse');
          }
        }
      }
      
      const winner = players.find(p => p.id === winnerId);
      const loser = players.find(p => p.id === loserId);

      // Trigger firing and dying animations in 3D
      if (winnerId && loserId) {
        playGunshotSound();
        if (winnerId === localId) {
          cowboyPlayer.spin(); // Winner spins around
          cowboyPlayer.drawAndShoot();
          cowboyOpponent.die(); // Loser gets shot in the back
          
          // Focus camera first on the dead player on the ground (cowboyOpponent)
          targetCamPos.set(cowboyOpponent.mesh.position.x - 1.8, 1.2, 1.6);
          targetCamLookAt.set(cowboyOpponent.mesh.position.x, 0.9, 0);

          // Then pan to the winner after 1.4 seconds
          setTimeout(() => {
            targetCamPos.set(cowboyPlayer.mesh.position.x + 1.8, 1.2, 1.6);
            targetCamLookAt.set(cowboyPlayer.mesh.position.x, 0.9, 0);
          }, 1400);
        } else {
          cowboyOpponent.spin(); // Winner spins around
          cowboyOpponent.drawAndShoot();
          cowboyPlayer.die(); // Loser gets shot in the back

          // Focus camera first on the dead player on the ground (cowboyPlayer)
          targetCamPos.set(cowboyPlayer.mesh.position.x + 1.8, 1.2, 1.6);
          targetCamLookAt.set(cowboyPlayer.mesh.position.x, 0.9, 0);

          // Then pan to the winner after 1.4 seconds
          setTimeout(() => {
            targetCamPos.set(cowboyOpponent.mesh.position.x - 1.8, 1.2, 1.6);
            targetCamLookAt.set(cowboyOpponent.mesh.position.x, 0.9, 0);
          }, 1400);
        }
      } else {
        // Double foul or timeout
        playDryFireSound();
      }

      // Sync local/opponent scoreboard
      const local = players.find(p => p.id === localId);
      const opponent = players.find(p => p.id !== localId);

      document.getElementById('hud-score-local').innerText = local?.score || 0;
      document.getElementById('hud-score-opponent').innerText = opponent?.score || 0;

      // Prepare resolution UI panel
      setTimeout(() => {
        document.getElementById('countdown-text').innerText = '';
        
        const resTitle = document.getElementById('result-title');
        const resReason = document.getElementById('result-reason');
        
        // Stats rows
        document.getElementById('stat-name-1').innerText = local?.nickname.toUpperCase() || 'YOU';
        document.getElementById('stat-score-1').innerText = local?.score || 0;
        
        document.getElementById('stat-name-2').innerText = opponent?.nickname.toUpperCase() || 'OPPONENT';
        document.getElementById('stat-score-2').innerText = opponent?.score || 0;

        if (matchWinnerId) {
          if (matchWinnerId === localId) {
            resTitle.innerText = 'MATCH VICTORY!';
            resTitle.className = 'title-large victory';
          } else {
            resTitle.innerText = 'MATCH WASTED...';
            resTitle.className = 'title-large wasted';
          }
          resReason.innerText = `Final Winner: ${matchWinnerId === localId ? local.nickname : opponent.nickname}.\n${reason}`;
          document.getElementById('btn-rematch').innerText = 'PLAY REMATCH';
        } else {
          resTitle.innerText = winnerId === localId ? 'ROUND WON' : (winnerId ? 'ROUND LOST' : 'ROUND TIE');
          resTitle.className = winnerId === localId ? 'title-large victory' : (winnerId ? 'title-large wasted' : 'title-large');
          resReason.innerText = reason;
          document.getElementById('btn-rematch').innerText = 'READY FOR NEXT ROUND';
        }

        showScreen(screens.result);
      }, 3200); 
    },

    onOpponentDisconnected: () => {
      // Disconnect overlay notification
      alert('Opponent disconnected from the match. Returning to lobby...');
      showScreen(screens.lobby);
      screens.hud.classList.add('hidden');
    }
  };

  network = new NetworkManager(callbacks);
  network.connect();
}

function updateLobbySlots(players) {
  // Cache players list inside network manager for HUD binding
  if (network) network.playersCached = players;

  const slot1 = document.getElementById('slot-player-1');
  const slot2 = document.getElementById('slot-player-2');

  const name1 = slot1.querySelector('.player-name');
  const dot1 = slot1.querySelector('.status-dot');
  
  const name2 = slot2.querySelector('.player-name');
  const dot2 = slot2.querySelector('.status-dot');

  // Fill Slot 1
  if (players[0]) {
    name1.innerText = `${players[0].nickname} (HOST) ${players[0].ready ? ' [READY]' : ''}`;
    dot1.className = 'status-dot connected';
  } else {
    name1.innerText = 'Host: Waiting...';
    dot1.className = 'status-dot disconnected';
  }

  // Fill Slot 2
  if (players[1]) {
    name2.innerText = `${players[1].nickname} ${players[1].ready ? ' [READY]' : ''}`;
    dot2.className = 'status-dot connected';
  } else {
    name2.innerText = 'Guest: Waiting...';
    dot2.className = 'status-dot disconnected';
  }
}


// --- Dom Event Listeners & Screen Flows ---

function setupUIHandlers() {
  
  // Enter Town -> starts cutscene and unlocks Audio
  document.getElementById('btn-enter-town').addEventListener('click', () => {
    initAudio();
    document.getElementById('landing-screen').classList.add('hidden');
    startMatchIntro(() => {
      showScreen(screens.menu);
    });
  });
  
  // VS AI -> Shows Difficulty selection
  document.getElementById('btn-vs-ai').addEventListener('click', () => {
    initAudio();
    showScreen(screens.difficulty);
  });

  // Difficulty selections
  document.querySelectorAll('.btn-difficulty').forEach(btn => {
    btn.addEventListener('click', (e) => {
      botDifficulty = e.target.getAttribute('data-diff');
      showScreen(null);
      startSinglePlayerMatch();
    });
  });

  document.getElementById('btn-back-from-diff').addEventListener('click', () => {
    showScreen(screens.menu);
  });

  // Host Online Match
  document.getElementById('btn-host-match').addEventListener('click', () => {
    initAudio();
    const nickname = document.getElementById('nickname-input').value.trim() || 'Host Cowboy';
    setupMultiplayerCallbacks();
    network.createRoom(nickname);
  });

  // Join online match panel
  document.getElementById('btn-join-match').addEventListener('click', () => {
    initAudio();
    showScreen(screens.tokenInput);
  });

  document.getElementById('btn-back-from-token').addEventListener('click', () => {
    showScreen(screens.menu);
  });

  // Submit Room Token for joining
  document.getElementById('btn-submit-join').addEventListener('click', () => {
    const token = document.getElementById('room-token-input').value.trim().toUpperCase();
    const nickname = document.getElementById('nickname-input').value.trim() || 'Guest Cowboy';
    
    if (!token) {
      document.getElementById('join-error-message').innerText = 'Please enter a valid token.';
      return;
    }

    setupMultiplayerCallbacks();
    network.joinRoom(token, nickname);
    showScreen(screens.lobby);
  });

  // Lobby Ready checkbox button
  const lobbyReadyBtn = document.getElementById('btn-lobby-ready');
  let isLobbyReady = false;

  lobbyReadyBtn.addEventListener('click', () => {
    isLobbyReady = !isLobbyReady;
    
    if (isLobbyReady) {
      lobbyReadyBtn.innerText = 'UNREADY';
      lobbyReadyBtn.classList.remove('btn-primary');
      lobbyReadyBtn.classList.add('btn-info');
    } else {
      lobbyReadyBtn.innerText = 'READY TO DUEL';
      lobbyReadyBtn.classList.remove('btn-info');
      lobbyReadyBtn.classList.add('btn-primary');
    }

    if (network) {
      network.setReady(isLobbyReady);
    }
  });

  // Leave Lobby
  document.getElementById('btn-lobby-quit').addEventListener('click', () => {
    if (network) {
      network.disconnect();
      network = null;
    }
    isLobbyReady = false;
    showScreen(screens.menu);
  });

  // Copy Room Token
  document.getElementById('btn-copy-token').addEventListener('click', () => {
    const token = document.getElementById('display-room-token').innerText;
    navigator.clipboard.writeText(token).then(() => {
      alert('Room token copied to clipboard!');
    }).catch(err => {
      console.error('Could not copy room token: ', err);
    });
  });

  // How to Duel
  document.getElementById('btn-show-instructions').addEventListener('click', () => {
    showScreen(screens.instructions);
  });

  document.getElementById('btn-close-instructions').addEventListener('click', () => {
    showScreen(screens.menu);
  });

  // Music toggle button
  document.getElementById('btn-toggle-music').addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    isMusicOn = !isMusicOn;
    updateMusicUI();
    
    if (ytPlayer && typeof ytPlayer.playVideo === 'function') {
      if (isMusicOn) {
        ytPlayer.playVideo();
      } else {
        ytPlayer.pauseVideo();
      }
    }
  });

  // Skip cutscene button
  const skipBtn = document.getElementById('btn-skip-cutscene');
  if (skipBtn) {
    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeCutscene) {
        activeCutscene.end();
      }
    });
  }

  // Rematch / Next Round button (Result screen)
  document.getElementById('btn-rematch').addEventListener('click', () => {
    if (gameMode === 'singleplayer') {
      const isGameOver = spScores.player >= 2 || spScores.bot >= 2;
      if (isGameOver) {
        // Return to menu
        gameState = 'MENU';
        spScores.player = 0;
        spScores.bot = 0;
        showScreen(screens.menu);
        screens.hud.classList.add('hidden');
      } else {
        // Next round
        spRound++;
        initLocalRound();
      }
    } else {
      // Multiplayer next round ready triggers
      showScreen(screens.lobby);
      screens.hud.classList.add('hidden');
      
      // Reset Lobby button state
      isLobbyReady = false;
      lobbyReadyBtn.innerText = 'READY TO DUEL';
      lobbyReadyBtn.classList.remove('btn-info');
      lobbyReadyBtn.classList.add('btn-primary');
    }
  });

  // Exit result screen
  document.getElementById('btn-result-quit').addEventListener('click', () => {
    if (gameMode === 'multiplayer' && network) {
      network.disconnect();
      network = null;
    }
    gameState = 'MENU';
    showScreen(screens.menu);
    screens.hud.classList.add('hidden');
  });
}
