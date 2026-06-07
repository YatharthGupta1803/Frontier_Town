import * as THREE from 'three';

export class Environment {
  constructor() {
    this.group = new THREE.Group();
    this.buildings = [];
    this.cacti = [];
    this.dustParticles = null;
    
    this.buildScene();
  }

  buildScene() {
    const shadowCaster = true;

    // Materials
    this.materials = {
      ground: new THREE.MeshStandardMaterial({ color: 0xc48c5c, roughness: 0.9 }), // Dusty brown
      woodDark: new THREE.MeshStandardMaterial({ color: 0x422d25, roughness: 0.8 }), // Building frames
      woodLight: new THREE.MeshStandardMaterial({ color: 0x8a6355, roughness: 0.7 }), // Walls
      roof: new THREE.MeshStandardMaterial({ color: 0x6e2a22, roughness: 0.85 }), // Crimson roof tiles
      cactus: new THREE.MeshStandardMaterial({ color: 0x3d5a35, roughness: 0.9 }),
      signBackground: new THREE.MeshStandardMaterial({ color: 0x241108 }),
      windowGlass: new THREE.MeshStandardMaterial({ 
        color: 0xffdb58, 
        emissive: 0xffdb58,
        emissiveIntensity: 0.4
      }),
      mountain: new THREE.MeshStandardMaterial({ color: 0x4f2c27, roughness: 0.95, flatShading: true })
    };

    // 1. Ground (Dusty street)
    const groundGeo = new THREE.BoxGeometry(100, 2, 40);
    const ground = new THREE.Mesh(groundGeo, this.materials.ground);
    ground.position.y = -1; // Top aligns with Y = 0
    ground.receiveShadow = true;
    this.group.add(ground);

    // Wooden sidewalk platforms along the street edges
    const sidewalkLeftGeo = new THREE.BoxGeometry(100, 0.2, 5);
    const sidewalkLeft = new THREE.Mesh(sidewalkLeftGeo, this.materials.woodDark);
    sidewalkLeft.position.set(0, 0.1, -7.5);
    sidewalkLeft.receiveShadow = true;
    sidewalkLeft.castShadow = true;
    this.group.add(sidewalkLeft);

    const sidewalkRight = sidewalkLeft.clone();
    sidewalkRight.position.z = 7.5;
    this.group.add(sidewalkRight);

    // 2. Sunset sun in the distance
    const sunGeo = new THREE.SphereGeometry(6, 16, 16);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffde73 });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.position.set(-45, 12, -28);
    this.group.add(sun);

    // 3. Mountains in the far background (Low poly blocks)
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(30, 20, 20), this.materials.mountain);
    m1.position.set(-35, 6, -30);
    m1.rotation.y = Math.PI / 4;
    this.group.add(m1);

    const m2 = new THREE.Mesh(new THREE.BoxGeometry(45, 25, 20), this.materials.mountain);
    m2.position.set(-15, 8, -32);
    m2.rotation.y = Math.PI / 6;
    this.group.add(m2);

    const m3 = new THREE.Mesh(new THREE.BoxGeometry(35, 18, 20), this.materials.mountain);
    m3.position.set(15, 5, -30);
    m3.rotation.y = -Math.PI / 5;
    this.group.add(m3);

    // 4. Procedural Buildings lining both sides of the street
    // Left Buildings (Z < 0, facing +Z)
    this.createSaloon(-12, -10.5, 0); // X = -12, Z = -10.5, Rot = 0
    this.createHotel(8, -11, 0);       // X = 8, Z = -11, Rot = 0
    this.createGeneralStore(-32, -10.5, 0); // X = -32

    // Right Buildings (Z > 0, facing -Z)
    this.createGeneralStore(-10, 10.5, Math.PI); 
    this.createSaloon(10, 10.5, Math.PI);
    this.createHotel(-28, 11, Math.PI);

    // 5. Cacti scattering
    this.createCactus(-18, -4);
    this.createCactus(0, -4.5);
    this.createCactus(22, 4);
    this.createCactus(-2, 4.5);

    // 6. Dust particle system
    this.buildDustParticles();
  }

  // Helper: Saloon Building
  createSaloon(x, z, rotY) {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    bGroup.rotation.y = rotY;

    // Main frame
    const base = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 8), this.materials.woodLight);
    base.position.y = 4;
    base.castShadow = true;
    base.receiveShadow = true;
    bGroup.add(base);

    // Front porch overhang
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(15, 0.4, 3.5), this.materials.roof);
    porchRoof.position.set(0, 4.2, 4.5);
    porchRoof.castShadow = true;
    bGroup.add(porchRoof);

    // Pillars supporting porch
    const pillarGeo = new THREE.BoxGeometry(0.3, 4.2, 0.3);
    const p1 = new THREE.Mesh(pillarGeo, this.materials.woodDark);
    p1.position.set(-6.8, 2.1, 5.8);
    p1.castShadow = true;
    bGroup.add(p1);

    const p2 = p1.clone();
    p2.position.x = 6.8;
    bGroup.add(p2);

    const p3 = p1.clone();
    p3.position.x = 0;
    bGroup.add(p3);

    // Saloon Sign Board
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(8, 2, 0.3), this.materials.signBackground);
    signBoard.position.set(0, 6.5, 4.1);
    signBoard.castShadow = true;
    bGroup.add(signBoard);

    // Text replacement: Add a decorative wood border around the sign
    const signBorder = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.4, 0.15), this.materials.roof);
    signBorder.position.set(0, 6.5, 3.98);
    bGroup.add(signBorder);

    // Windows
    const windowGeo = new THREE.BoxGeometry(1.2, 1.8, 0.25);
    const w1 = new THREE.Mesh(windowGeo, this.materials.windowGlass);
    w1.position.set(-3.5, 4.5, 4.01);
    bGroup.add(w1);

    const w2 = w1.clone();
    w2.position.x = 3.5;
    bGroup.add(w2);

    this.group.add(bGroup);
    this.buildings.push(bGroup);
  }

  // Helper: Hotel Building (2-story, balcony)
  createHotel(x, z, rotY) {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    bGroup.rotation.y = rotY;

    // Main frame (tall)
    const base = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 9), this.materials.woodDark);
    base.position.y = 6;
    base.castShadow = true;
    base.receiveShadow = true;
    bGroup.add(base);

    // First floor wall panel (different wood color)
    const panels = new THREE.Mesh(new THREE.BoxGeometry(15.4, 11.4, 9.4), this.materials.woodLight);
    panels.position.y = 6;
    panels.castShadow = true;
    bGroup.add(panels);

    // Balcony structure
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.4, 4), this.materials.woodDark);
    balcony.position.set(0, 6, 5);
    balcony.castShadow = true;
    bGroup.add(balcony);

    // Balcony pillars
    const bp1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6, 0.3), this.materials.woodDark);
    bp1.position.set(-7.8, 3, 6.7);
    bp1.castShadow = true;
    bGroup.add(bp1);

    const bp2 = bp1.clone();
    bp2.position.x = 7.8;
    bGroup.add(bp2);

    // Hotel Sign
    const hotelSign = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 0.3), this.materials.signBackground);
    hotelSign.position.set(-2, 10, 5);
    hotelSign.rotation.y = 0.05; // Slightly angled forward
    hotelSign.castShadow = true;
    bGroup.add(hotelSign);

    const signBoardInner = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.6, 0.1), this.materials.roof);
    signBoardInner.position.set(0, 0, 0.15);
    hotelSign.add(signBoardInner);

    // Balcony railing
    const railGeo = new THREE.BoxGeometry(16.5, 1.2, 0.15);
    const railing = new THREE.Mesh(railGeo, this.materials.woodDark);
    railing.position.set(0, 6.7, 6.9);
    railing.castShadow = true;
    bGroup.add(railing);

    // Windows
    const windowGeo = new THREE.BoxGeometry(1.4, 2, 0.25);
    
    // Top row windows
    const tw1 = new THREE.Mesh(windowGeo, this.materials.windowGlass);
    tw1.position.set(-4, 9, 4.71);
    bGroup.add(tw1);

    const tw2 = tw1.clone();
    tw2.position.x = 4;
    bGroup.add(tw2);

    // Bottom row windows
    const bw1 = tw1.clone();
    bw1.position.y = 3;
    bGroup.add(bw1);

    const bw2 = tw2.clone();
    bw2.position.y = 3;
    bGroup.add(bw2);

    this.group.add(bGroup);
    this.buildings.push(bGroup);
  }

  // Helper: General Store (smaller shop)
  createGeneralStore(x, z, rotY) {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    bGroup.rotation.y = rotY;

    // Main frame
    const base = new THREE.Mesh(new THREE.BoxGeometry(11, 7, 7), this.materials.woodLight);
    base.position.y = 3.5;
    base.castShadow = true;
    base.receiveShadow = true;
    bGroup.add(base);

    // Sloped roof overhang
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 8.2), this.materials.roof);
    roof.position.set(0, 7.1, 0.5);
    roof.rotation.x = 0.12; // sloped forward
    roof.castShadow = true;
    bGroup.add(roof);

    // Side barrel cylinders for voxel detail
    const barrelGeo = new THREE.CylinderGeometry(0.5, 0.5, 1.2, 8);
    const barrel = new THREE.Mesh(barrelGeo, this.materials.woodDark);
    barrel.position.set(-4.5, 0.6, 4.2);
    barrel.castShadow = true;
    bGroup.add(barrel);

    const barrel2 = barrel.clone();
    barrel2.position.set(-3.2, 0.6, 4.4);
    barrel2.rotation.x = Math.PI / 2;
    bGroup.add(barrel2);

    // Window
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 0.25), this.materials.windowGlass);
    w1.position.set(2.5, 3.5, 3.51);
    bGroup.add(w1);

    this.group.add(bGroup);
    this.buildings.push(bGroup);
  }

  // Helper: Cactus generator
  createCactus(x, z) {
    const cactusGroup = new THREE.Group();
    cactusGroup.position.set(x, 0, z);

    // Main stem
    const stemGeo = new THREE.BoxGeometry(0.25, 2.0, 0.25);
    const stem = new THREE.Mesh(stemGeo, this.materials.cactus);
    stem.position.y = 1.0;
    stem.castShadow = true;
    cactusGroup.add(stem);

    // Left arm
    const armLeftHorizontal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.2), this.materials.cactus);
    armLeftHorizontal.position.set(-0.35, 1.2, 0);
    armLeftHorizontal.castShadow = true;
    cactusGroup.add(armLeftHorizontal);

    const armLeftVertical = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), this.materials.cactus);
    armLeftVertical.position.set(-0.55, 1.55, 0);
    armLeftVertical.castShadow = true;
    cactusGroup.add(armLeftVertical);

    // Right arm (higher up)
    const armRightHorizontal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.2), this.materials.cactus);
    armRightHorizontal.position.set(0.35, 0.8, 0);
    armRightHorizontal.castShadow = true;
    cactusGroup.add(armRightHorizontal);

    const armRightVertical = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.2), this.materials.cactus);
    armRightVertical.position.set(0.55, 1.1, 0);
    armRightVertical.castShadow = true;
    cactusGroup.add(armRightVertical);

    this.group.add(cactusGroup);
    this.cacti.push(cactusGroup);
  }

  // Helper: Dust particles drifting across the screen
  buildDustParticles() {
    const particleCount = 100;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = [];

    for (let i = 0; i < particleCount; i++) {
      // Spawn particles randomly in a volume around the street
      positions[i * 3] = (Math.random() - 0.5) * 80;     // X: -40 to 40
      positions[i * 3 + 1] = Math.random() * 8;          // Y: 0 to 8
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16;  // Z: -8 to 8

      // Slow drift along street (negative X direction)
      velocities.push({
        x: -2.0 - Math.random() * 3.0,
        y: (Math.random() - 0.5) * 0.2,
        z: (Math.random() - 0.5) * 0.4
      });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Custom particle texture (blocky dust voxel squares)
    const material = new THREE.PointsMaterial({
      color: 0xffaa44,
      size: 0.15,
      transparent: true,
      opacity: 0.55,
      blending: THREE.NormalBlending
    });

    this.dustParticles = new THREE.Points(geometry, material);
    this.dustParticles.userData = { velocities, positions };
    this.group.add(this.dustParticles);
  }

  // Update animated elements (dust drifting)
  update(deltaTime) {
    if (!this.dustParticles) return;

    const positions = this.dustParticles.geometry.attributes.position.array;
    const velocities = this.dustParticles.userData.velocities;
    const particleCount = velocities.length;

    for (let i = 0; i < particleCount; i++) {
      // Apply velocity
      positions[i * 3] += velocities[i].x * deltaTime;
      positions[i * 3 + 1] += velocities[i].y * deltaTime;
      positions[i * 3 + 2] += velocities[i].z * deltaTime;

      // Wrap-around bounds checks
      if (positions[i * 3] < -40) {
        positions[i * 3] = 40; // wrap back to positive X start
        positions[i * 3 + 1] = Math.random() * 8;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 16;
      }
    }

    // Flag update
    this.dustParticles.geometry.attributes.position.needsUpdate = true;
  }
}
