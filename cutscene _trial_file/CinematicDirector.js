/**
 * CinematicDirector.js
 *
 * Self-contained cutscene controller. Exposes `startIntro(onComplete)`.
 * Does NOT block the render thread — `update(deltaTime)` is called every
 * frame from the existing requestAnimationFrame loop in main.js, and all
 * camera motion uses lerp-based tweening rather than blocking waits.
 *
 * Time script (18s total):
 *   0.0 - 4.0   Atmosphere: letterbox in, title card, slow low orbit, wind
 *   4.0 - 8.0   Duelists: low holster close-up -> opponent face close-up,
 *               heat shimmer, spurs/leather jingle
 *   8.0 - 14.0  Toll of the Bell: bird's-eye view, bell at 8.5s & 11.5s,
 *               text fades out
 *   14.0 - 18.0 Face-off: lerp to side-profile duel camera, letterbox out,
 *               music fades in, whip crack, onComplete fires, inputs unlock
 */

class CinematicDirector {
  /**
   * @param {object} deps - injected scene/camera/audio dependencies
   */
  constructor(deps) {
    this.scene = deps.scene;
    this.camera = deps.camera;
    this.cowboyPlayer = deps.cowboyPlayer;
    this.cowboyOpponent = deps.cowboyOpponent;
    this.saloon = deps.saloon;

    this.topBar = document.querySelector('.cinematic-bar.top');
    this.bottomBar = document.querySelector('.cinematic-bar.bottom');
    this.textEl = document.getElementById('cinematic-text');
    this.shimmerEl = document.getElementById('heat-shimmer');

    this.active = false;
    this.elapsed = 0;
    this.onComplete = null;

    // Camera tween target/speed, consumed each frame in update().
    this.targetCamPos = this.camera.position.clone();
    this.targetCamLookAt = new THREE.Vector3(0, 1, 0);
    this.camLerpSpeed = 1.0;

    // Internal flags so one-shot events (SFX, text changes) fire exactly once.
    this._fired = new Set();

    this._orbitAngle = 0;
  }

  /** Public entry point. Disables inputs implicitly via the `active` flag. */
  startIntro(onComplete) {
    this.active = true;
    this.elapsed = 0;
    this._fired.clear();
    this.onComplete = onComplete;

    // Initial camera: low angle, framing the saloon.
    this.camera.position.set(0, 1.0, 9);
    this.targetCamPos.set(0, 1.0, 9);
    this.targetCamLookAt.set(0, 1.6, -8);

    startWindLoop();
    this._setBars(0);
    this._setText('FRONTIER TOWN — HIGH NOON', 0);
    this.shimmerEl.style.opacity = '0';

    setCowboyState(this.cowboyPlayer, 'idle');
    setCowboyState(this.cowboyOpponent, 'idle');
  }

  /** Optional: let the player skip straight to gameplay. */
  skip() {
    if (!this.active) return;
    stopWindLoop(0.2);
    this._setBars(0);
    this.textEl.style.opacity = '0';
    this.shimmerEl.style.opacity = '0';
    this._finish();
  }

  /** Called every frame from main.js's animate() loop. */
  update(deltaTime) {
    if (!this.active) return;
    this.elapsed += deltaTime;
    const t = this.elapsed;

    if (t < 4.0) {
      this._phaseAtmosphere(t, deltaTime);
    } else if (t < 8.0) {
      this._phaseDuelists(t - 4.0, deltaTime);
    } else if (t < 14.0) {
      this._phaseBell(t - 8.0, deltaTime);
    } else if (t < 18.0) {
      this._phaseFaceOff(t - 14.0, deltaTime);
    } else {
      this._finish();
      return;
    }

    // Smooth camera interpolation — never a hard cut, even between phases.
    this.camera.position.lerp(this.targetCamPos, deltaTime * this.camLerpSpeed);
    const lookTarget = this._currentLookAt || this.targetCamLookAt;
    this._smoothedLookAt = this._smoothedLookAt || lookTarget.clone();
    this._smoothedLookAt.lerp(lookTarget, deltaTime * this.camLerpSpeed);
    this.camera.lookAt(this._smoothedLookAt);
  }

  /* --------------------------- Phase 1 (0-4s) --------------------------- */
  /* Atmosphere: letterbox in, title card, slow low orbit, ambient wind.   */
  _phaseAtmosphere(t, dt) {
    // Letterbox bars slide in over the first 0.8s.
    const barProgress = Math.min(t / 0.8, 1);
    this._setBars(this._easeOutCubic(barProgress) * 11); // up to 11% height

    // Title fades in 0.5s -> 1.3s, holds, fades out right before phase ends.
    if (t < 1.3) {
      this.textEl.style.opacity = String(this._easeOutCubic(Math.min((t - 0.3) / 1.0, 1)));
    } else if (t > 3.3) {
      this.textEl.style.opacity = String(1 - this._easeOutCubic(Math.min((t - 3.3) / 0.7, 1)));
    } else {
      this.textEl.style.opacity = '1';
    }

    // Slow low-angle orbit around the saloon.
    this._orbitAngle += dt * 0.12; // slow!
    const radius = 9;
    const x = Math.sin(this._orbitAngle) * radius;
    const z = Math.cos(this._orbitAngle) * radius - 4; // bias toward saloon
    this.targetCamPos.set(x, 1.0, z);
    this._currentLookAt = new THREE.Vector3(0, 1.8, -8);
    this.camLerpSpeed = 0.8;

    this.cowboyPlayer.userData.parts.legs; // no-op idle hold
  }

  /* --------------------------- Phase 2 (4-8s) --------------------------- */
  /* Duelists: low holster close-up -> opponent face close-up, shimmer.    */
  _phaseDuelists(t, dt) {
    if (!this._fired.has('spurs')) {
      this._fired.add('spurs');
      playSpursJingle();
    }

    // Heat shimmer fades in across the whole phase.
    const shimmerOpacity = this._easeOutCubic(Math.min(t / 1.0, 1)) * 0.6;
    this.shimmerEl.style.opacity = String(shimmerOpacity);
    // Subtle animated blur pulsing to fake shimmer distortion.
    const pulse = 0.4 + Math.sin(t * 3.0) * 0.4;
    this.shimmerEl.style.filter = `blur(${pulse.toFixed(2)}px)`;

    if (t < 2.0) {
      // Low close-up on player's holster.
      const holsterWorldPos = this.cowboyPlayer.position.clone().add(new THREE.Vector3(0.3, 0.6, 0));
      this.targetCamPos.set(holsterWorldPos.x + 0.6, 0.55, holsterWorldPos.z + 1.4);
      this._currentLookAt = holsterWorldPos;
      this.camLerpSpeed = 1.4;
    } else {
      // Smooth transition to opponent's face.
      const faceWorldPos = this.cowboyOpponent.position.clone().add(new THREE.Vector3(0, 1.62, 0));
      this.targetCamPos.set(faceWorldPos.x - 0.3, 1.62, faceWorldPos.z + 1.3);
      this._currentLookAt = faceWorldPos;
      this.camLerpSpeed = 1.1;
    }
  }

  /* --------------------------- Phase 3 (8-14s) -------------------------- */
  /* Toll of the Bell: bird's-eye, bell at 8.5s & 11.5s, text fades out.    */
  _phaseBell(t, dt) {
    // Fade out shimmer as we rise above the desert haze.
    const currentShimmer = parseFloat(this.shimmerEl.style.opacity || '0');
    this.shimmerEl.style.opacity = String(Math.max(0, currentShimmer - dt * 0.5));

    // High bird's-eye view looking down at both cowboys, back-to-back.
    const midpoint = this.cowboyPlayer.position.clone()
      .add(this.cowboyOpponent.position)
      .multiplyScalar(0.5);
    this.targetCamPos.set(midpoint.x, 9.5, midpoint.z + 0.5);
    this._currentLookAt = new THREE.Vector3(midpoint.x, 0, midpoint.z);
    this.camLerpSpeed = 0.6;

    // Bell tolls at 0.5s and 3.5s into this phase (8.5s / 11.5s absolute).
    if (t >= 0.5 && !this._fired.has('bell1')) {
      this._fired.add('bell1');
      playChurchBell();
    }
    if (t >= 3.5 && !this._fired.has('bell2')) {
      this._fired.add('bell2');
      playChurchBell();
    }

    // Any remaining overlay text fades out fully early in this phase.
    if (t < 1.0) {
      const remaining = parseFloat(this.textEl.style.opacity || '0');
      this.textEl.style.opacity = String(Math.max(0, remaining - dt * 1.5));
    } else {
      this.textEl.style.opacity = '0';
    }
  }

  /* --------------------------- Phase 4 (14-18s) ------------------------- */
  /* Face-off: lerp to side profile, letterbox out, music in, whip crack.  */
  _phaseFaceOff(t, dt) {
    // Side-profile duel camera — the framing gameplay will resume from.
    const midpoint = this.cowboyPlayer.position.clone()
      .add(this.cowboyOpponent.position)
      .multiplyScalar(0.5);
    this.targetCamPos.set(midpoint.x + 3.2, 1.5, midpoint.z + 3.2);
    this._currentLookAt = new THREE.Vector3(midpoint.x, 1.1, midpoint.z);
    this.camLerpSpeed = 1.3;

    // Letterbox bars slide out over the final 1.2s.
    if (t > 2.8) {
      const outProgress = Math.min((t - 2.8) / 1.2, 1);
      this._setBars((1 - this._easeOutCubic(outProgress)) * 11);
    }

    // Music fade-in + whip crack near the very end.
    if (t >= 3.2 && !this._fired.has('music')) {
      this._fired.add('music');
      ytPlayer.playVideo(1.2);
    }
    if (t >= 3.6 && !this._fired.has('whip')) {
      this._fired.add('whip');
      playWhipCrackSound();
    }
  }

  /* ------------------------------ Cleanup ------------------------------ */
  _finish() {
    this.active = false;
    this._setBars(0);
    this.textEl.style.opacity = '0';
    this.shimmerEl.style.opacity = '0';
    stopWindLoop(0.6);
    if (typeof this.onComplete === 'function') this.onComplete();
  }

  /* ----------------------------- Utilities ------------------------------ */
  _setBars(percentHeight) {
    this.topBar.style.height = `${percentHeight}%`;
    this.bottomBar.style.height = `${percentHeight}%`;
  }

  _setText(content, opacity) {
    this.textEl.textContent = content;
    this.textEl.style.opacity = String(opacity);
  }

  _easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }
}
