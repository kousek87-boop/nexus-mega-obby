
import * as THREE from "three";

// NEXUS MEGA OBBY
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 80, 250);

const camera = new THREE.PerspectiveCamera(
    70, window.innerWidth / window.innerHeight, 0.1, 1000
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(30, 50, 20);
sunlight.castShadow = true;
scene.add(sunlight);

// Materials
const materials = [
    0xff3030, 0xff9d00, 0xffff00, 0x30ff50,
    0x00cfff, 0x3040ff, 0x9b30ff, 0xff30c0
].map(c => new THREE.MeshStandardMaterial({color:c, roughness:0.65}));

const lavaMaterial = new THREE.MeshStandardMaterial({
    color: 0xff2200,
    emissive: 0xff3300,
    emissiveIntensity: 1.2
});

const whiteMaterial = new THREE.MeshStandardMaterial({color:0xffffff});

// World
const platforms = [];
const hazards = [];
const coinsList = [];
const checkpoints = [];

function box(w,h,d,material,x,y,z) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d), material
    );
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
}

// Lava below the course
const lava = box(2200, 1, 60, lavaMaterial, 1000, -5, 0);

function platform(x,y,z,w=3.7,d=7,color=0x38ccff) {
    const mesh = box(
        w, 0.7, d,
        new THREE.MeshStandardMaterial({
            color,
            roughness:0.5
        }),
        x,y,z
    );

    platforms.push({
        x, y: y + 0.35, z, w, d, mesh
    });

    return mesh;
}

// Player
const player = new THREE.Group();

const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.9,1.2,0.65),
    new THREE.MeshStandardMaterial({color:0x00aaff})
);
body.position.y = 1.1;
body.castShadow = true;
player.add(body);

const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.8,0.75,0.75),
    new THREE.MeshStandardMaterial({color:0xffcc99})
);
head.position.y = 2.05;
player.add(head);

scene.add(player);

const playerSize = {x:0.9,z:0.65};
let velocityY = 0;
let grounded = false;
let gameStarted = false;
let won = false;

let stage = 1;
let coins = Number(localStorage.getItem("nexusCoins") || 0);
let checkpointX = 0;
let checkpointY = 0.35;
let checkpointStage = 1;

const speed = 10;
const jumpPower = 11.5;

// Create all 100 stages
for (let s=0; s<100; s++) {

    const start = s * 20;
    const difficulty = s / 99;

    const width = 3.7 - difficulty * 1.15;
    const color = materials[s % materials.length];

    // Four jumping platforms in each stage
    for (let j=0; j<4; j++) {

        const x = start + 2 + j * 5;
        const y = Math.floor(s / 10) * 0.35;

        platform(
            x, y, 0,
            width, 6,
            materials[(s+j) % materials.length].color
        );

        // Coins
        if ((s+j) % 2 === 0) {
            const coin = new THREE.Mesh(
                new THREE.TorusGeometry(0.42,0.12,8,20),
                new THREE.MeshStandardMaterial({
                    color:0xffd700,
                    emissive:0xaa6600
                })
            );

            coin.position.set(x,y+1.5,0);
            coin.userData.collected = false;
            scene.add(coin);
            coinsList.push(coin);
        }

        // Red obstacles
        if ((s+j) % 3 === 1) {
            const obstacle = box(
                1.2, 1.3, 1.2,
                lavaMaterial,
                x, y+1, 0
            );

            hazards.push({
                mesh:obstacle,
                x,
                y:y+1,
                z:0,
                moving:(s+j)%2===0,
                phase:Math.random()*Math.PI*2
            });
        }
    }

    // Stage marker
    if (s % 5 === 0) {
        const marker = new THREE.Mesh(
            new THREE.CylinderGeometry(0.15,0.15,3,12),
            new THREE.MeshStandardMaterial({color:0x00ff66})
        );

        marker.position.set(start+1,2,0);
        scene.add(marker);

        checkpoints.push({
            x:start+1,
            y:Math.floor(s/10)*0.35+0.35,
            stage:s+1,
            mesh:marker,
            reached:false
        });
    }
}

// Starting platform
platform(-2,0,0,8,8,0xffffff);

// Finish platform
platform(2002,3,0,12,10,0xffd700);

const finish = box(
    1,4,1,
    new THREE.MeshStandardMaterial({
        color:0xffd700,
        emissive:0xffaa00
    }),
    2002,5,0
);

// Player starting position
player.position.set(0,0.36,0);

// Controls
const keys = {};
const buttons = {
    left:"ArrowLeft",
    right:"ArrowRight",
    forward:"ArrowUp",
    backward:"ArrowDown",
    jump:" "
};

window.addEventListener("keydown",e=>{
    keys[e.key.toLowerCase()] = true;
    if (e.code==="Space") keys.space=true;
});

window.addEventListener("keyup",e=>{
    keys[e.key.toLowerCase()] = false;
    if (e.code==="Space") keys.space=false;
});

for (const [id,key] of Object.entries(buttons)) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown",e=>{
        e.preventDefault();
        keys[key.toLowerCase()] = true;
    });

    button.addEventListener("pointerup",()=>{
        keys[key.toLowerCase()] = false;
    });

    button.addEventListener("pointerleave",()=>{
        keys[key.toLowerCase()] = false;
    });

    button.addEventListener("pointercancel",()=>{
        keys[key.toLowerCase()] = false;
    });
}

// Respawn
function respawn() {
    player.position.set(checkpointX,checkpointY,0);
    velocityY=0;
    grounded=false;
}

// Collision
function updatePlayer(dt) {

    if (!gameStarted || won) return;

    const oldY = player.position.y;

    let dx=0;
    let dz=0;

    if(keys.a || keys.arrowleft) dx-=1;
    if(keys.d || keys.arrowright) dx+=1;
    if(keys.w || keys.arrowup) dz-=1;
    if(keys.s || keys.arrowdown) dz+=1;

    const length=Math.hypot(dx,dz);
    if(length>0) {
        dx/=length;
        dz/=length;
    }

    player.position.x += dx*speed*dt;
    player.position.z += dz*speed*dt;

    player.position.z=THREE.MathUtils.clamp(
        player.position.z,-3.4,3.4
    );

    if ((keys.space || keys[" "]) && grounded) {
        velocityY=jumpPower;
        grounded=false;
    }

    velocityY-=25*dt;
    player.position.y+=velocityY*dt;
    grounded=false;

    // Platform landing
    for(const p of platforms) {

        const insideX =
            Math.abs(player.position.x-p.x) <
            p.w/2 + playerSize.x/2;

        const insideZ =
            Math.abs(player.position.z-p.z) <
            p.d/2 + playerSize.z/2;

        const bottom=player.position.y;

        if(
            insideX && insideZ &&
            velocityY<=0 &&
            oldY>=p.y-0.08 &&
            bottom<=p.y
        ) {
            player.position.y=p.y;
            velocityY=0;
            grounded=true;
        }
    }

    // Hazard collisions
    for(const h of hazards) {
        const m=h.mesh;

        if(
            Math.abs(player.position.x-m.position.x)<1 &&
            Math.abs(player.position.y+1-m.position.y)<1.1 &&
            Math.abs(player.position.z-m.position.z)<1
        ) {
            respawn();
            return;
        }
    }

    // Fall into lava
    if(player.position.y < -3) {
        respawn();
        return;
    }

    // Checkpoints
    for(const cp of checkpoints) {

        if(
            !cp.reached &&
            Math.abs(player.position.x-cp.x)<2 &&
            Math.abs(player.position.y-cp.y)<3
        ) {
            cp.reached=true;
            checkpointX=cp.x;
            checkpointY=cp.y;
            checkpointStage=cp.stage;

            document.getElementById("message").textContent =
                "CHECKPOINT SAVED!";

            localStorage.setItem("nexusStage",checkpointStage);
        }
    }

    // Stage progress
    stage=Math.min(
        100,
        Math.max(1,Math.floor(player.position.x/20)+1)
    );

    document.getElementById("stage").textContent=stage;

    // Collect coins
    for(const coin of coinsList) {

        if(coin.userData.collected) continue;

        coin.rotation.y+=dt*2;

        if(player.position.distanceTo(coin.position)<1.5) {
            coin.userData.collected=true;
            coin.visible=false;
            coins++;
            document.getElementById("coins").textContent=coins;
            localStorage.setItem("nexusCoins",coins);
        }
    }

    // Finish
    if(player.position.x>2000 && player.position.y>1) {
        won=true;
        document.getElementById("winScreen").style.display="flex";
        localStorage.removeItem("nexusStage");
    }
}

// Moving obstacles
function updateHazards(time) {
    for(const h of hazards) {
        if(h.moving) {
            h.mesh.position.z=Math.sin(time*2+h.phase)*2;
        }
    }
}

// Camera
function updateCamera() {
    camera.position.set(
        player.position.x-9,
        player.position.y+9,
        player.position.z+14
    );

    camera.lookAt(
        player.position.x+4,
        player.position.y+1,
        player.position.z
    );
}

// Start game
document.getElementById("startButton").onclick=()=>{
    gameStarted=true;
    document.getElementById("menu").style.display="none";
    document.getElementById("hud").style.display="flex";
    document.getElementById("controls").style.display="flex";

    document.getElementById("coins").textContent=coins;

    updateCamera();
};

// Animation
const clock = new THREE.Clock();

function animate(time) {
    requestAnimationFrame(animate);

    const dt=Math.min(clock.getDelta(),0.04);

    if(gameStarted) {
        updatePlayer(dt);
        updateHazards(time/1000);
        updateCamera();
    }

    renderer.render(scene,camera);
}

animate();

// Resize
window.addEventListener("resize",()=>{
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth,window.innerHeight);
});
