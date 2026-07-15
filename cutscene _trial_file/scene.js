/**
 * scene.js
 * Builds the voxel-style Wild West scene: warm sunset fog, golden-hour
 * lighting, a simple saloon silhouette, ground, and two cowboy meshes
 * that support states: 'walking', 'idle', 'draw', 'die'.
 */

const SUNSET_COLOR = 0xd95738;

const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(SUNSET_COLOR);
scene.fog = new THREE.Fog(SUNSET_COLOR, 8, 38);

const camera = new THREE.PerspectiveCamera(
  55,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 2.4, 8);
camera.lookAt(0, 1, 0);

/* ----------------------------- Lighting ----------------------------- */
const ambientLight = new THREE.AmbientLight(0xffd9a0, 0.55);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffb066, 1.1);
sunLight.position.set(-6, 8, -4); // low, golden-hour angle
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xff7a59, 0.35);
fillLight.position.set(5, 3, 6);
scene.add(fillLight);

/* ------------------------------ Ground ------------------------------ */
const groundGeo = new THREE.PlaneGeometry(60, 60, 1, 1);
const groundMat = new THREE.MeshStandardMaterial({ color: 0xb98a5b, flatShading: true });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

/* ------------------------- Voxel helper ------------------------- */
function voxelBox(w, h, d, color) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({ color, flatShading: true });
  return new THREE.Mesh(geo, mat);
}

/* ------------------------------ Saloon ------------------------------ */
const saloon = new THREE.Group();

const saloonBody = voxelBox(4, 3, 3, 0x8a5a3c);
saloonBody.position.set(0, 1.5, -8);
saloon.add(saloonBody);

const saloonRoof = voxelBox(4.6, 0.4, 3.6, 0x5c3a26);
saloonRoof.position.set(0, 3.2, -8);
saloon.add(saloonRoof);

const saloonSign = voxelBox(2.6, 0.6, 0.15, 0xf2c14e);
saloonSign.position.set(0, 2.5, -6.4);
saloon.add(saloonSign);

const porchPosts = [-1.8, 1.8];
porchPosts.forEach(x => {
  const post = voxelBox(0.2, 2.2, 0.2, 0x3a2a1c);
  post.position.set(x, 1.1, -6.6);
  saloon.add(post);
});

scene.add(saloon);

/* --------------------------- Cowboy factory --------------------------- */
function buildCowboyMesh(hatColor, shirtColor) {
  const group = new THREE.Group();

  const legs = voxelBox(0.5, 0.7, 0.35, 0x2e2a26);
  legs.position.y = 0.35;
  group.add(legs);

  const torso = voxelBox(0.55, 0.75, 0.4, shirtColor);
  torso.position.y = 1.05;
  group.add(torso);

  const head = voxelBox(0.4, 0.4, 0.4, 0xd8a373);
  head.position.y = 1.62;
  group.add(head);

  const hatBrim = voxelBox(0.7, 0.08, 0.7, hatColor);
  hatBrim.position.y = 1.86;
  group.add(hatBrim);

  const hatTop = voxelBox(0.32, 0.28, 0.32, hatColor);
  hatTop.position.y = 2.0;
  group.add(hatTop);

  // Right arm — separated so we can animate the "draw".
  const armR = voxelBox(0.18, 0.55, 0.18, shirtColor);
  armR.position.set(0.36, 1.05, 0);
  armR.geometry.translate(0, -0.27, 0); // pivot at shoulder
  armR.position.y = 1.32;
  group.add(armR);

  const armL = voxelBox(0.18, 0.55, 0.18, shirtColor);
  armL.position.set(-0.36, 1.32, 0);
  group.add(armL);

  group.userData.parts = { legs, torso, head, hatBrim, hatTop, armR, armL };
  group.userData.state = 'idle';
  return group;
}

const cowboyPlayer = buildCowboyMesh(0x3a2a1c, 0x3b5d50);
cowboyPlayer.position.set(-0.8, 0, 0);
cowboyPlayer.rotation.y = Math.PI * 0.06;
scene.add(cowboyPlayer);

const cowboyOpponent = buildCowboyMesh(0x1c1c1c, 0x6b2c2c);
cowboyOpponent.position.set(0.8, 0, 0);
cowboyOpponent.rotation.y = -Math.PI * 0.94; // facing player
scene.add(cowboyOpponent);

/** Minimal state machine matching the spec's described states. */
function setCowboyState(cowboy, state) {
  cowboy.userData.state = state;
  const { armR } = cowboy.userData.parts;
  switch (state) {
    case 'idle':
      armR.rotation.x = 0;
      cowboy.position.y = 0;
      cowboy.rotation.z = 0;
      break;
    case 'walking':
      // handled per-frame by a bob animation in main.js
      break;
    case 'draw':
      armR.rotation.x = -1.1; // arm swings up toward holster
      break;
    case 'die':
      cowboy.rotation.z = Math.PI / 2.1;
      cowboy.position.y = -0.1;
      break;
  }
}

/* ------------------------------ Resize ------------------------------ */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
