import * as THREE from 'three';

export class Cowboy {
  constructor(theme = 'player1') {
    this.mesh = new THREE.Group();
    this.theme = theme;
    
    // Animation states
    this.state = 'idle'; // 'idle' | 'walking' | 'shooting' | 'dead'
    this.animTime = 0;
    
    // Define Color Palette based on Theme
    this.colors = {
      body: 0x1a110b,       // Very dark brown/black
      eyes: 0xffdb3b,       // Bright yellow glowing eyes
      hatBand: 0x2c1a11,    // Dark brown band
    };

    if (theme === 'player1') {
      this.colors.hat = 0xd9217d;     // Pinkish red
      this.colors.poncho = 0xff5e36;  // Vibrant orange
    } else {
      this.colors.hat = 0x2a9d8f;     // Desert Teal
      this.colors.poncho = 0xe9c46a;  // Sand Yellow
    }

    this.buildModel();
  }

  buildModel() {
    const shadowCaster = true;

    // Materials
    this.materials = {
      body: new THREE.MeshStandardMaterial({ color: this.colors.body, roughness: 0.8 }),
      hat: new THREE.MeshStandardMaterial({ color: this.colors.hat, roughness: 0.8 }),
      poncho: new THREE.MeshStandardMaterial({ color: this.colors.poncho, roughness: 0.7 }),
      eyes: new THREE.MeshStandardMaterial({ 
        color: this.colors.eyes, 
        emissive: this.colors.eyes,
        emissiveIntensity: 2.0
      }),
      hatBand: new THREE.MeshStandardMaterial({ color: this.colors.hatBand }),
      metal: new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.8, roughness: 0.2 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
    };

    // 1. Torso
    const torsoGeo = new THREE.BoxGeometry(0.5, 0.7, 0.3);
    this.torso = new THREE.Mesh(torsoGeo, this.materials.body);
    this.torso.position.y = 0.85;
    this.torso.castShadow = shadowCaster;
    this.torso.receiveShadow = true;
    this.mesh.add(this.torso);

    // 2. Poncho overlay (slightly larger than torso)
    const ponchoGeo = new THREE.BoxGeometry(0.56, 0.5, 0.36);
    const poncho = new THREE.Mesh(ponchoGeo, this.materials.poncho);
    poncho.position.y = 0.1;
    poncho.castShadow = shadowCaster;
    this.torso.add(poncho);

    // 3. Head
    const headGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    this.head = new THREE.Mesh(headGeo, this.materials.body);
    this.head.position.y = 0.55;
    this.head.castShadow = shadowCaster;
    this.torso.add(this.head);

    // Glowing Eyes
    const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.04);
    const leftEye = new THREE.Mesh(eyeGeo, this.materials.eyes);
    leftEye.position.set(-0.1, 0.05, 0.2);
    
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.1;
    
    this.head.add(leftEye);
    this.head.add(rightEye);

    // 4. Hat (Brim + Crown + Band)
    const brimGeo = new THREE.BoxGeometry(0.8, 0.04, 0.8);
    const brim = new THREE.Mesh(brimGeo, this.materials.hat);
    brim.position.y = 0.22;
    brim.castShadow = shadowCaster;
    this.head.add(brim);

    const crownGeo = new THREE.BoxGeometry(0.44, 0.24, 0.44);
    const crown = new THREE.Mesh(crownGeo, this.materials.hat);
    crown.position.y = 0.14;
    crown.castShadow = shadowCaster;
    brim.add(crown);

    const bandGeo = new THREE.BoxGeometry(0.46, 0.05, 0.46);
    const band = new THREE.Mesh(bandGeo, this.materials.hatBand);
    band.position.y = -0.1;
    crown.add(band);

    // 5. Legs (Left & Right - structured with pivots at hip)
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(-0.16, -0.35, 0);
    this.torso.add(this.leftLegPivot);

    const legGeo = new THREE.BoxGeometry(0.16, 0.5, 0.16);
    const leftLeg = new THREE.Mesh(legGeo, this.materials.body);
    leftLeg.position.y = -0.25;
    leftLeg.castShadow = shadowCaster;
    leftLeg.receiveShadow = true;
    this.leftLegPivot.add(leftLeg);

    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(0.16, -0.35, 0);
    this.torso.add(this.rightLegPivot);

    const rightLeg = new THREE.Mesh(legGeo, this.materials.body);
    rightLeg.position.y = -0.25;
    rightLeg.castShadow = shadowCaster;
    rightLeg.receiveShadow = true;
    this.rightLegPivot.add(rightLeg);

    // 6. Arms (Left & Right - pivots at shoulders)
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.33, 0.25, 0);
    this.torso.add(this.leftArmPivot);

    const armGeo = new THREE.BoxGeometry(0.14, 0.5, 0.14);
    const leftArm = new THREE.Mesh(armGeo, this.materials.body);
    leftArm.position.y = -0.2;
    leftArm.castShadow = shadowCaster;
    this.leftArmPivot.add(leftArm);

    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.33, 0.25, 0);
    this.torso.add(this.rightArmPivot);

    const rightArm = new THREE.Mesh(armGeo, this.materials.body);
    rightArm.position.y = -0.2;
    rightArm.castShadow = shadowCaster;
    this.rightArmPivot.add(rightArm);

    // 7. Voxel Gun (Revolver attached to right arm)
    this.gun = new THREE.Group();
    this.gun.position.set(0, -0.4, 0.05); // place at hand position
    this.gun.rotation.x = -Math.PI / 2; // point forward
    this.rightArmPivot.add(this.gun);

    // Gun body
    const barrelGeo = new THREE.BoxGeometry(0.04, 0.04, 0.18);
    const barrel = new THREE.Mesh(barrelGeo, this.materials.metal);
    barrel.position.set(0, 0.03, 0.05);
    barrel.castShadow = shadowCaster;
    this.gun.add(barrel);

    const cylinderGeo = new THREE.BoxGeometry(0.06, 0.06, 0.08);
    const cylinder = new THREE.Mesh(cylinderGeo, this.materials.metal);
    cylinder.position.set(0, 0.02, -0.05);
    this.gun.add(cylinder);

    const gripGeo = new THREE.BoxGeometry(0.04, 0.08, 0.04);
    const grip = new THREE.Mesh(gripGeo, this.materials.wood);
    grip.position.set(0, -0.05, -0.08);
    grip.rotation.x = -Math.PI / 6;
    this.gun.add(grip);

    // 8. Muzzle Flash (Hidden by default)
    const flashGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0 });
    this.muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleFlash.position.set(0, 0.03, 0.18);
    this.gun.add(this.muzzleFlash);

    // Muzzle Flash point light
    this.flashLight = new THREE.PointLight(0xffbe3b, 0, 3);
    this.flashLight.position.set(0, 0.03, 0.22);
    this.gun.add(this.flashLight);

    // Initial rotations
    this.reset();
  }

  // Animate the model based on its state
  update(deltaTime) {
    this.animTime += deltaTime;

    switch (this.state) {
      case 'idle':
        // Gentle breathing animation
        this.torso.position.y = 0.85 + Math.sin(this.animTime * 2.5) * 0.015;
        this.leftArmPivot.rotation.x = Math.sin(this.animTime * 1.5) * 0.04;
        this.rightArmPivot.rotation.x = -Math.sin(this.animTime * 1.5) * 0.04;
        this.leftLegPivot.rotation.x = 0;
        this.rightLegPivot.rotation.x = 0;
        break;

      case 'walking':
        // Synchronized walk cycle
        const walkSpeed = 7.0;
        const walkAngle = 0.45;
        
        this.torso.position.y = 0.85 + Math.abs(Math.sin(this.animTime * walkSpeed * 2)) * 0.05;
        this.leftLegPivot.rotation.x = Math.sin(this.animTime * walkSpeed) * walkAngle;
        this.rightLegPivot.rotation.x = -Math.sin(this.animTime * walkSpeed) * walkAngle;
        
        // Sway arms in opposite rhythm
        this.leftArmPivot.rotation.x = -Math.sin(this.animTime * walkSpeed) * (walkAngle * 0.7);
        this.rightArmPivot.rotation.x = Math.sin(this.animTime * walkSpeed) * (walkAngle * 0.7);
        break;

      case 'shooting':
        // Keep shooting arm snapped forward
        break;

      case 'dead':
        // Keep falling/dead posture
        break;
    }
  }

  // Set state
  setState(newState) {
    if (this.state === newState) return;
    this.state = newState;
    this.animTime = 0;

    if (newState === 'walking') {
      this.gun.rotation.x = 0; // point gun down while walking
    } else if (newState === 'idle') {
      this.resetArmsAndLegs();
    }
  }

  resetArmsAndLegs() {
    this.leftLegPivot.rotation.set(0, 0, 0);
    this.rightLegPivot.rotation.set(0, 0, 0);
    this.leftArmPivot.rotation.set(0, 0, 0);
    this.rightArmPivot.rotation.set(0, 0, 0);
    this.gun.rotation.set(-Math.PI / 2, 0, 0); // rest holster angle
  }

  // Spin 180 degrees instantly
  spin() {
    this.mesh.rotation.y += Math.PI;
  }

  // Gun draw & shot trigger animation
  drawAndShoot() {
    this.setState('shooting');
    
    // Quick snap arm up
    const duration = 0.12; // 120ms draw animation
    let elapsed = 0;
    
    const drawInterval = setInterval(() => {
      elapsed += 0.016;
      const progress = Math.min(1, elapsed / duration);
      
      // Rotate right arm up (-Math.PI/2 means pointing forward, we want arm to point straight out)
      this.rightArmPivot.rotation.x = -Math.PI / 2 + (progress * 0.3);
      this.gun.rotation.x = -Math.PI / 2; // lock forward
      
      if (progress >= 1) {
        clearInterval(drawInterval);
        this.triggerFlash();
      }
    }, 16);
  }

  triggerFlash() {
    // Show muzzle flash mesh & turn on point light
    this.muzzleFlash.material.opacity = 1;
    this.flashLight.intensity = 5;

    // Fade out flash quickly (muzzle burst)
    setTimeout(() => {
      let fadeProgress = 1;
      const fadeInterval = setInterval(() => {
        fadeProgress -= 0.2;
        if (fadeProgress <= 0) {
          clearInterval(fadeInterval);
          this.muzzleFlash.material.opacity = 0;
          this.flashLight.intensity = 0;
        } else {
          this.muzzleFlash.material.opacity = fadeProgress;
          this.flashLight.intensity = 5 * fadeProgress;
        }
      }, 16);
    }, 50);
  }

  // Trigger gun jam / premature shot animation
  triggerJam() {
    this.setState('shooting');
    // Rotate right arm halfway, then shake (indicating jam)
    this.rightArmPivot.rotation.x = -Math.PI / 4;
    
    let shakeCount = 0;
    const shakeInterval = setInterval(() => {
      this.rightArmPivot.rotation.z = (shakeCount % 2 === 0 ? 0.05 : -0.05);
      shakeCount++;
      if (shakeCount > 10) {
        clearInterval(shakeInterval);
        this.rightArmPivot.rotation.z = 0;
      }
    }, 30);
  }

  // Fall down dead
  die() {
    this.setState('dead');
    
    const duration = 0.5; // 500ms drop
    let elapsed = 0;
    
    const initialY = this.mesh.position.y;
    const fallDir = Math.random() > 0.5 ? 1 : -1; // Fall left or right

    const fallInterval = setInterval(() => {
      elapsed += 0.016;
      const progress = Math.min(1, elapsed / duration);
      
      // Ease out fall
      const t = progress;
      const easeVal = t * t; // quad ease in
      
      // Tilt entire cowboy body sideways
      this.mesh.rotation.z = easeVal * (Math.PI / 2) * fallDir;
      // Drop Y height
      this.mesh.position.y = initialY - (easeVal * 0.75);
      
      if (progress >= 1) {
        clearInterval(fallInterval);
      }
    }, 16);
  }

  // Full reset to initial parameters
  reset() {
    this.state = 'idle';
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.position.set(0, 0, 0);
    this.torso.position.set(0, 0.85, 0);
    this.head.rotation.set(0, 0, 0);
    this.resetArmsAndLegs();
    this.muzzleFlash.material.opacity = 0;
    this.flashLight.intensity = 0;
  }
}
