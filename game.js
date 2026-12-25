
// =====================================
// NEXUS MEGA OBBY - GAME ENGINE
// =====================================

if (!window.THREE) {
  alert("Three.js could not load. Check your internet connection.");
  throw new Error("Three.js missing");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x79cfff);
scene.fog = new THREE.Fog(0x79cfff, 60, 190);

const camera = new THREE.PerspectiveCamera(
  70, innerWidth / innerHeight, 0.1, 400
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x6475b8, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(25, 40, 15);
sun.castShadow = true;
scene.add(sun);

const clock = new THREE.Clock();
const keys = {};

let started = false;
let sprint = false;
let yaw = 0;
let pitch = -0.15;
let stage = 1;
let coins = 0;
let jumps = 0;
let velocity = new THREE.Vector3();
let checkpoint = new THREE.Vector3(0, 1.1, 0);
let mobile = { forward: false, back: false, left: false, right: false };

const platforms = [];
const hazards = [];
const collectibles = [];
const movingPlatforms = [];
const checkpoints = [];

const colors = [
  0x00d9ff, 0x8a38ff, 0xff39c8,
  0x29e66b, 0xffa629, 0x286dff
];

function material(color, emissive = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.5,
    emissive,
    emissiveIntensity: 0.5
  });
}

function createBlock(x, y, z, w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    material(color)
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function createPlatform(x, y, z, w, d, color, number) {
  const p = createBlock(x, y, z, w, 0.7, d, color);
  p.userData.stage = number;
  platforms.push(p);
  return p;
}

// =====================================
// CREATE 100 PARKOUR STAGES
// =====================================

createPlatform(0, 0, 0, 10, 10, 0x167cff, 0);

let px = 0;
let py = 0;
let pz = -8;

for (let i = 1; i <= 100; i++) {

  pz -= 2.7 + (i % 6 === 0 ? 1 : 0);
  px += Math.sin(i * 1.37) * 1.4;
  py += i % 8 === 0 ? 0.5 : 0.12;

  py = Math.max(-1, Math.min(12, py));

  const width = i % 10 === 0 ? 4.5 : 2.8;
  const depth = i % 7 === 0 ? 3.5 : 2.7;

  const p = createPlatform(
    px, py, pz, width, depth,
    colors[i % colors.length], i
  );

  // Moving platforms
  if (i % 6 === 0 && i !== 100) {
    p.userData.moving = true;
    p.userData.startX = px;
    p.userData.moveOffset = i;
    movingPlatforms.push(p);
  }

  // Red laser obstacles
  if (i % 9 === 0) {
    const laser = createBlock(
      px, py + 1.2, pz,
      width * 0.7, 0.25, 0.3, 0xff2020
    );

    hazards.push(laser);
  }

  // Checkpoints
  if (i % 10 === 0) {
    const flag = createBlock(
      px, py + 1.2, pz,
      0.6, 1.8, 0.3, 0xffd500
    );

    checkpoints.push({
      stage: i,
      position: new THREE.Vector3(px, py + 1.5, pz),
      flag
    });
  }

  // Collectible coins
  if (i % 3 === 0) {
    const coin = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.13, 12, 24),
      material(0xffd700, 0xaa7700)
    );

    coin.position.set(px, py + 1.5, pz);
    coin.rotation.x = Math.PI / 2;
    scene.add(coin);

    collectibles.push(coin);
  }
}

// Finish platform
const finish = createPlatform(
  px, py, pz - 6, 10, 10, 0xffd500, 100
);

// Decorative clouds
for (let i = 0; i < 35; i++) {
  const cloud = createBlock(
    (Math.random() - 0.5) * 100,
    Math.random() * 10 - 5,
    -Math.random() * 300,
    5 + Math.random() * 8,
    1, 5 + Math.random() * 8,
    0xffffff
  );

  cloud.material.transparent = true;
  cloud.material.opacity = 0.3;
}

// =====================================
// PLAYER CHARACTER
// =====================================

const player = new THREE.Group();

function playerPart(x, y, z, w, h, d, color) {
  const part = createBlock(x, y, z, w, h, d, color);
  player.add(part);
  return part;
}

playerPart(0, 1.25, 0, 0.9, 1.1, 0.5, 0x202a49);
playerPart(0, 2.05, 0, 0.65, 0.65, 0.65, 0xf0bd91);
playerPart(0, 2.39, 0, 0.68, 0.2, 0.68, 0x5c2e17);

const leftLeg = playerPart(-0.25, 0.45, 0, 0.32, 0.8, 0.35, 0x151b31);
const rightLeg = playerPart(0.25, 0.45, 0, 0.32, 0.8, 0.35, 0x151b31);

playerPart(-0.62, 1.25, 0, 0.28, 0.8, 0.3, 0xf0bd91);
playerPart(0.62, 1.25, 0, 0.28, 0.8, 0.3, 0xf0bd91);

scene.add(player);
player.position.set(0, 0.4, 0);

// =====================================
// GAME CONTROLS
// =====================================

function startGame() {
  started = true;
  document.getElementById("start").style.display = "none";
  renderer.domElement.requestPointerLock?.();
}

document.getElementById("start").onclick = startGame;

renderer.domElement.addEventListener("click", () => {
  if (started && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock?.();
  }
});

document.addEventListener("mousemove", e => {
  if (document.pointerLockElement === renderer.domElement) {
    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.0018;
    pitch = Math.max(-0.8, Math.min(0.3, pitch));
  }
});

document.addEventListener("keydown", e => {
  keys[e.code] = true;

  if (e.code === "Space") {
    e.preventDefault();
    jump();
  }

  if (e.code === "KeyR") resetPlayer();
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") sprint = true;
});

document.addEventListener("keyup", e => {
  keys[e.code] = false;

  if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
    sprint = false;
  }
});

function jump() {
  if (started && jumps < 2) {
    velocity.y = jumps === 0 ? 9 : 7.5;
    jumps++;
  }
}

function resetPlayer() {
  player.position.copy(checkpoint);
  velocity.set(0, 0, 0);
  jumps = 0;
}

document.getElementById("resetBtn").onclick = resetPlayer;
document.getElementById("sprintBtn").onclick = () => sprint = !sprint;

document.getElementById("helpBtn").onclick = () => {
  alert(
    "WASD: Move\nMouse: Camera\nSpace: Double Jump\nShift: Sprint\nR: Reset"
  );
};

// Mobile controls
function mobileButton(id, direction) {
  const button = document.getElementById(id);

  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    mobile[direction] = true;
  });

  ["pointerup", "pointerleave", "pointercancel"].forEach(event => {
    button.addEventListener(event, () => {
      mobile[direction] = false;
    });
  });
}

mobileButton("forwardBtn", "forward");
mobileButton("backBtn", "back");
mobileButton("leftBtn", "left");
mobileButton("rightBtn", "right");

document.getElementById("jumpBtn").onclick = jump;
document.getElementById("mobileSprint").onclick = () => sprint = !sprint;

// =====================================
// GAME UPDATE
// =====================================

function updateGame(dt) {

  // Animate moving platforms
  for (const p of movingPlatforms) {
    const offset = p.userData.moveOffset;
    p.position.x = p.userData.startX +
      Math.sin(performance.now() * 0.001 + offset) * 1.5;
  }

  // Animate coins
  for (const coin of collectibles) {
    if (!coin.userData.collected) {
      coin.rotation.z += dt * 2;
      coin.position.y += Math.sin(performance.now() * 0.003) * 0.001;
    }
  }

  if (!started) return;

  const forward = new THREE.Vector3(
    -Math.sin(yaw), 0, -Math.cos(yaw)
  );

  const right = new THREE.Vector3(
    Math.cos(yaw), 0, -Math.sin(yaw)
  );

  const move = new THREE.Vector3();

  if (keys.KeyW || keys.ArrowUp || mobile.forward) move.add(forward);
  if (keys.KeyS || keys.ArrowDown || mobile.back) move.sub(forward);
  if (keys.KeyD || keys.ArrowRight || mobile.right) move.add(right);
  if (keys.KeyA || keys.ArrowLeft || mobile.left) move.sub(right);

  if (move.lengthSq() > 0) move.normalize();

  const speed = sprint ? 12 : 7.5;

  velocity.x = move.x * speed;
  velocity.z = move.z * speed;
  velocity.y -= 23 * dt;

  player.position.x += velocity.x * dt;
  player.position.z += velocity.z * dt;

  const previousY = player.position.y;
  player.position.y += velocity.y * dt;

  let grounded = false;

  for (const p of platforms) {

    const dx = Math.abs(player.position.x - p.position.x);
    const dz = Math.abs(player.position.z - p.position.z);

    const halfW = p.geometry.parameters.width / 2;
    const halfD = p.geometry.parameters.depth / 2;

    if (
      dx < halfW + 0.3 &&
      dz < halfD + 0.3 &&
      velocity.y <= 0 &&
      previousY >= p.position.y + 0.5 &&
      player.position.y <= p.position.y + 1.1
    ) {

      player.position.y = p.position.y + 1.02;
      velocity.y = 0;
      grounded = true;
      jumps = 0;

      if (p.userData.moving) {
        player.position.x +=
          (p.position.x - (p.userData.startX +
          Math.sin(performance.now() * 0.001 +
          p.userData.moveOffset) * 1.5)) * 0;
      }

      if (p.userData.stage > stage) {
        stage = p.userData.stage;
        updateHUD();
      }

      for (const cp of checkpoints) {
        if (stage >= cp.stage) {
          checkpoint.copy(cp.position);
        }
      }

      if (p === finish && stage >= 100) {
        winGame();
      }
    }
  }

  // Laser collision
  for (const laser of hazards) {
    if (player.position.distanceTo(laser.position) < 1.3) {
      resetPlayer();
    }
  }

  // Coin collection
  for (const coin of collectibles) {
    if (
      !coin.userData.collected &&
      player.position.distanceTo(coin.position) < 1.6
    ) {
      coin.userData.collected = true;
      coin.visible = false;
      coins++;
      document.getElementById("coins").textContent = coins;
    }
  }

  if (player.position.y < -15) {
    resetPlayer();
  }

  // Camera
  player.rotation.y = yaw;

  const target = new THREE.Vector3(
    player.position.x + Math.sin(yaw) * 8,
    player.position.y + 4.5,
    player.position.z + Math.cos(yaw) * 8
  );

  camera.position.lerp(target, 0.13);

  camera.lookAt(
    player.position.x,
    player.position.y + 1.1,
    player.position.z
  );
}

// =====================================
// HUD
// =====================================

function updateHUD() {
  document.getElementById("stage").textContent =
    `STAGE ${stage} / 100`;

  document.getElementById("stageNumber").textContent = stage;
  document.getElementById("percent").textContent = stage + "%";
  document.getElementById("fill").style.width = stage + "%";
}

function winGame() {
  started = false;

  const message = document.getElementById("message");
  message.style.display = "block";
  message.innerHTML =
    "🏆 YOU COMPLETED NEXUS MEGA OBBY!<br>" +
    "100 / 100 STAGES!<br>" +
    "🪙 Coins: " + coins;
}

// =====================================
// MAIN GAME LOOP
// =====================================

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.04);

  updateGame(dt);

  renderer.render(scene, camera);
}

animate();

// Resize screen
window.addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
});
