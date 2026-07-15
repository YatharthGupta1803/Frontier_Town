export class IntroCutscene {
  constructor(options) {
    this.onComplete = options.onComplete;
    this.playChurchBell = options.playChurchBell;
    this.playWhipCrackSound = options.playWhipCrackSound;
    this.cowboyPlayer = options.cowboyPlayer;
    this.cowboyOpponent = options.cowboyOpponent;
    
    this.elapsedTime = 0;
    this.isActive = false;
    this.bellTolled1 = false;
    this.bellTolled2 = false;
    this.whipCrackPlayed = false;
  }

  start() {
    this.isActive = true;
    this.elapsedTime = 0;
    this.bellTolled1 = false;
    this.bellTolled2 = false;
    this.whipCrackPlayed = false;
    
    // Show cinematic UI overlay
    const overlay = document.getElementById('cinematic-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
    }
    const title = document.getElementById('cinematic-title');
    if (title) {
      title.innerText = 'FRONTIER TOWN';
      title.style.opacity = '1';
    }
    const subtitle = document.getElementById('cinematic-subtitle');
    if (subtitle) {
      subtitle.innerText = 'HIGH NOON';
      subtitle.style.opacity = '1';
    }
  }

  update(deltaTime, targetCamPos, targetCamLookAt) {
    if (!this.isActive) return;
    this.elapsedTime += deltaTime;

    const time = this.elapsedTime;

    // Timeline actions:
    if (time < 4.0) {
      // 0s - 4s: Slow orbit of the environment
      const angle = time * 0.15;
      targetCamPos.set(
        Math.sin(angle) * 15 - 5,
        4.0,
        Math.cos(angle) * 15
      );
      targetCamLookAt.set(0, 1.5, 0);
    } 
    else if (time < 8.0) {
      // 4s - 8s: Close-ups of the duelists
      const subTime = time - 4.0;
      
      // Fade out title text
      const title = document.getElementById('cinematic-title');
      const subtitle = document.getElementById('cinematic-subtitle');
      if (title) title.style.opacity = Math.max(0, 1 - subTime).toString();
      if (subtitle) subtitle.style.opacity = Math.max(0, 1 - subTime).toString();

      if (subTime < 2.0) {
        // Player 1 close-up (looking from the side/front of Player 1)
        targetCamPos.set(
          this.cowboyPlayer.mesh.position.x - 1.2,
          1.1,
          0.8
        );
        targetCamLookAt.set(this.cowboyPlayer.mesh.position.x, 1.0, 0);
      } else {
        // Opponent close-up
        targetCamPos.set(
          this.cowboyOpponent.mesh.position.x + 1.2,
          1.1,
          -0.8
        );
        targetCamLookAt.set(this.cowboyOpponent.mesh.position.x, 1.0, 0);
      }
    } 
    else if (time < 13.0) {
      // 8s - 13s: Bird's eye overview & Bell tolls
      targetCamPos.set(0, 8.0, 12.0);
      targetCamLookAt.set(0, 0.5, 0);

      // Trigger bell tolls
      if (time >= 8.5 && !this.bellTolled1) {
        this.bellTolled1 = true;
        if (this.playChurchBell) this.playChurchBell();
      }
      if (time >= 11.0 && !this.bellTolled2) {
        this.bellTolled2 = true;
        if (this.playChurchBell) this.playChurchBell();
      }
    } 
    else if (time < 16.0) {
      // 13s - 16s: Face-off alignment (low side angle)
      targetCamPos.set(0, 1.4, 7.5);
      targetCamLookAt.set(0, 1.2, 0);

      if (time >= 13.5 && !this.whipCrackPlayed) {
        this.whipCrackPlayed = true;
        if (this.playWhipCrackSound) this.playWhipCrackSound();
      }
    } 
    else {
      // End cutscene
      this.end();
    }
  }

  end() {
    if (!this.isActive) return;
    this.isActive = false;
    
    // Hide cinematic UI
    const overlay = document.getElementById('cinematic-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
    }
    
    if (this.onComplete) {
      this.onComplete();
    }
  }
}
