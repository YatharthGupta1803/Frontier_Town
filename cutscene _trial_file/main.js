/**
 * main.js
 * Boots the scene, runs the requestAnimationFrame loop, and gates
 * gameplay input (spacebar duel) until the cinematic intro completes.
 */

const director = new CinematicDirector({
  scene,
  camera,
  cowboyPlayer,
  cowboyOpponent,
  saloon
});

/* ------------------------- Gameplay state ------------------------- */
let inputsLocked = true;     // locked until CinematicDirector calls onComplete
let roundActive = false;     // true once bell-drop "GO" window opens
let roundStartTime = 0;
let resultShown = false;

const hud = document.getElementById('hud');
const resultBanner = document.getElementById('result-banner');
const skipBtn = document.getElementById('skip-intro');

/** Starts the post-intro countdown -> random "draw" window -> resolve. */
function startRoundCountdown() {
  inputsLocked = true;
  roundActive = false;
  resultShown = false;
  resultBanner.style.opacity = '0';
  hud.classList.add('active');
  hud.querySelector('.prompt').textContent = 'Steady... wait for it...';

  setCowboyState(cowboyPlayer, 'idle');
  setCowboyState(cowboyOpponent, 'idle');

  // Suspenseful tick beats before the draw window opens.
  let ticks = 0;
  const tickInterval = setInterval(() => {
    playTickSound();
    ticks++;
    if (ticks >= 3) clearInterval(tickInterval);
  }, 600);

  const delay = 1800 + Math.random() * 1800; // 1.8s - 3.6s suspense window
  setTimeout(() => {
    roundActive = true;
    roundStartTime = performance.now();
    inputsLocked = false;
    hud.querySelector('.prompt').textContent = 'DRAW! Press SPACE!';
    setCowboyState(cowboyOpponent, 'draw');
  }, delay);
}

function resolveRound(playerReactionMs) {
  if (resultShown) return;
  resultShown = true;
  roundActive = false;
  inputsLocked = true;

  playGunshotSound();
  setCowboyState(cowboyPlayer, 'draw');

  const opponentReactionMs = 280 + Math.random() * 220; // bot "reflexes"
  const playerWins = playerReactionMs < opponentReactionMs;

  if (playerWins) {
    setCowboyState(cowboyOpponent, 'die');
    resultBanner.textContent = `YOU WIN — ${playerReactionMs}ms`;
  } else {
    setCowboyState(cowboyPlayer, 'die');
    resultBanner.textContent = `YOU LOSE — too slow`;
  }
  resultBanner.style.opacity = '1';
  hud.querySelector('.prompt').textContent = 'Press SPACE to duel again';

  setTimeout(() => { inputsLocked = false; }, 1200);
}

window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return;
  e.preventDefault();
  if (inputsLocked) return;

  if (roundActive) {
    const reactionMs = Math.round(performance.now() - roundStartTime);
    resolveRound(reactionMs);
  } else if (resultShown) {
    startRoundCountdown();
  }
});

skipBtn.addEventListener('click', () => director.skip());

/* ----------------------------- Render loop ----------------------------- */
let lastTime = performance.now();

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const deltaTime = Math.min((now - lastTime) / 1000, 0.1); // clamp for tab-switch spikes
  lastTime = now;

  director.update(deltaTime);

  renderer.render(scene, camera);
}

animate();

/* ----------------------------- Kickoff ----------------------------- */
director.startIntro(() => {
  inputsLocked = false;
  hud.classList.add('active');
  startRoundCountdown();
});
