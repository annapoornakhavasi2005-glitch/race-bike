
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const speedText = document.getElementById("speed");
const livesText = document.getElementById("lives");

let W, H;
let running = false;
let score = 0;
let lives = 3;
let speed = 0;
let playerX = 0;
let roadOffset = 0;
let spawnTimer = 0;
let lastTime = 0;
let obstacles = [];
let trees = [];

const keys = {
    left: false,
    right: false,
    up: false,
    down: false
};

function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
}

window.addEventListener("resize", resize);
resize();

function resetGame() {
    score = 0;
    lives = 3;
    speed = 0;
    playerX = 0;
    roadOffset = 0;
    spawnTimer = 0;
    obstacles = [];
    trees = [];
    lastTime = 0;

    for (let i = 0; i < 20; i++) {
        trees.push({
            y: Math.random() * H,
            side: Math.random() < 0.5 ? -1 : 1,
            size: 0.5 + Math.random()
        });
    }
}

function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
    sky.addColorStop(0, "#168bd1");
    sky.addColorStop(1, "#b6e8ff");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Sun
    ctx.fillStyle = "#fff1a3";
    ctx.beginPath();
    ctx.arc(W * 0.8, H * 0.16, 42, 0, Math.PI * 2);
    ctx.fill();

    // Mountains
    ctx.fillStyle = "#647b86";
    ctx.beginPath();
    ctx.moveTo(0, H * 0.48);
    ctx.lineTo(W * 0.15, H * 0.18);
    ctx.lineTo(W * 0.32, H * 0.48);
    ctx.lineTo(W * 0.52, H * 0.2);
    ctx.lineTo(W * 0.78, H * 0.48);
    ctx.lineTo(W, H * 0.22);
    ctx.lineTo(W, H * 0.55);
    ctx.lineTo(0, H * 0.55);
    ctx.fill();

    // Grass
    ctx.fillStyle = "#258a39";
    ctx.fillRect(0, H * 0.45, W, H * 0.55);
}

function roadWidthAt(t) {
    return W * (0.06 + t * 0.39);
}

function roadCenterAt(t) {
    return W / 2 + Math.sin(roadOffset * 0.0003 + t * 2) * t * W * 0.04;
}

function drawRoad() {
    const horizon = H * 0.43;

    // Road base
    ctx.fillStyle = "#454545";
    ctx.beginPath();
    ctx.moveTo(W / 2 - W * 0.06, horizon);
    ctx.lineTo(W / 2 + W * 0.06, horizon);
    ctx.lineTo(W * 1.1, H);
    ctx.lineTo(-W * 0.1, H);
    ctx.closePath();
    ctx.fill();

    // Road stripes and side markings
    const segments = 35;

    for (let i = 0; i < segments; i++) {
        const t1 = i / segments;
        const t2 = (i + 1) / segments;

        const y1 = horizon + t1 * (H - horizon);
        const y2 = horizon + t2 * (H - horizon);

        const c1 = roadCenterAt(t1);
        const c2 = roadCenterAt(t2);

        const w1 = roadWidthAt(t1);
        const w2 = roadWidthAt(t2);

        if (Math.floor(i + roadOffset / 30) % 2 === 0) {
            ctx.fillStyle = "#f5f5f5";
            ctx.beginPath();
            ctx.moveTo(c1 - w1, y1);
            ctx.lineTo(c1 - w1 + 4 + t1 * 12, y1);
            ctx.lineTo(c2 - w2 + 4 + t2 * 12, y2);
            ctx.lineTo(c2 - w2, y2);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(c1 + w1 - 4 - t1 * 12, y1);
            ctx.lineTo(c1 + w1, y1);
            ctx.lineTo(c2 + w2, y2);
            ctx.lineTo(c2 + w2 - 4 - t2 * 12, y2);
            ctx.fill();
        }

        // Centre lane markings
        if (Math.floor(i + roadOffset / 45) % 2 === 0) {
            ctx.fillStyle = "#ffffff";
            const dash = 2 + t1 * 8;

            for (let lane = 1; lane <= 2; lane++) {
                const x1 = c1 - w1 + (w1 * 2 * lane / 3);
                const x2 = c2 - w2 + (w2 * 2 * lane / 3);

                ctx.beginPath();
                ctx.moveTo(x1 - dash / 2, y1);
                ctx.lineTo(x1 + dash / 2, y1);
                ctx.lineTo(x2 + dash, y2);
                ctx.lineTo(x2 - dash, y2);
                ctx.fill();
            }
        }
    }
}

function drawTree(x, y, size) {
    ctx.fillStyle = "#573719";
    ctx.fillRect(x - size * 0.12, y, size * 0.24, size * 0.8);

    ctx.fillStyle = "#075b24";
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.8);
    ctx.lineTo(x - size, y + size * 0.2);
    ctx.lineTo(x + size, y + size * 0.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#11883a";
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.2);
    ctx.lineTo(x - size * 0.8, y + size * 0.4);
    ctx.lineTo(x + size * 0.8, y + size * 0.4);
    ctx.closePath();
    ctx.fill();
}

function drawTrees(dt) {
    trees.forEach(tree => {
        tree.y += speed * dt * 0.55;

        if (tree.y > H + 100) {
            tree.y = H * 0.43;
            tree.side = Math.random() < 0.5 ? -1 : 1;
            tree.size = 0.5 + Math.random();
        }

        const t = Math.max(0, (tree.y - H * 0.43) / (H * 0.57));
        const x = W / 2 + tree.side *
            (W * 0.09 + t * W * 0.44);
        const size = 12 + t * 48 * tree.size;

        drawTree(x, tree.y, size);
    });
}

function drawBike(x, y, scale, color = "#e60026") {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Wheels
    ctx.fillStyle = "#101010";

    ctx.beginPath();
    ctx.ellipse(-17, 30, 8, 23, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(17, 30, 8, 23, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bike body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-18, 13);
    ctx.lineTo(-13, -13);
    ctx.lineTo(0, -28);
    ctx.lineTo(15, -13);
    ctx.lineTo(20, 13);
    ctx.lineTo(0, 27);
    ctx.closePath();
    ctx.fill();

    // Seat
    ctx.fillStyle = "#161616";
    ctx.fillRect(-12, -9, 24, 9);

    // Headlight
    ctx.fillStyle = "#ffffa0";
    ctx.beginPath();
    ctx.arc(0, -24, 5, 0, Math.PI * 2);
    ctx.fill();

    // Rider helmet
    ctx.fillStyle = "#151515";
    ctx.beginPath();
    ctx.arc(0, -40, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-7, -43, 14, 5);

    // Handlebars
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-17, -12);
    ctx.lineTo(17, -12);
    ctx.stroke();

    ctx.restore();
}

function spawnObstacle() {
    const lane = Math.floor(Math.random() * 3) - 1;
    obstacles.push({
        lane: lane,
        t: 0,
        color: ["#ff9d00", "#1678ff", "#eeeeee"][
            Math.floor(Math.random() * 3)
        ]
    });
}

function drawObstacle(obj, dt) {
    obj.t += dt * (0.00012 + speed * 0.000001);

    if (obj.t > 1.15) return;

    const t = Math.min(obj.t, 1);
    const x = roadCenterAt(t) + obj.lane * roadWidthAt(t) * 0.62;
    const y = H * 0.43 + t * H * 0.57;
    const scale = 0.3 + t * 1.4;

    drawBike(x, y, scale * 0.75, obj.color);
}

function updateObstacles(dt) {
    obstacles.forEach(obj => {
        obj.t += dt * (0.00012 + speed * 0.000001);
    });

    obstacles = obstacles.filter(obj => {
        if (obj.t >= 0.91 && obj.t <= 1.08 &&
            Math.abs(playerX - obj.lane * 0.62) < 0.27) {

            lives--;
            livesText.textContent = lives;
            obj.t = 2;

            if (lives <= 0) endGame();
            return false;
        }

        if (obj.t > 1.15) {
            score += 10;
            return false;
        }

        return true;
    });

    spawnTimer += dt;

    if (spawnTimer > Math.max(500, 1400 - speed * 2)) {
        spawnObstacle();
        spawnTimer = 0;
    }
}

function updatePlayer(dt) {
    if (keys.up) speed += 0.08 * dt;
    else speed -= 0.025 * dt;

    if (keys.down) speed -= 0.12 * dt;

    speed = Math.max(0, Math.min(220, speed));

    if (keys.left) playerX -= 0.0025 * dt;
    if (keys.right) playerX += 0.0025 * dt;

    playerX = Math.max(-0.8, Math.min(0.8, playerX));

    roadOffset += speed * dt * 0.06;

    score += speed * dt * 0.002;

    scoreText.textContent = Math.floor(score);
    speedText.textContent = Math.floor(speed);
}

function endGame() {
    running = false;
    document.getElementById("finalScore").textContent =
        Math.floor(score);
    document.getElementById("gameOver").classList.remove("hidden");
}

function gameLoop(timestamp) {
    if (!running) return;

    if (!lastTime) lastTime = timestamp;

    const dt = Math.min(timestamp - lastTime, 40);
    lastTime = timestamp;

    updatePlayer(dt);
    drawBackground();
    drawRoad();
    drawTrees(dt);
    updateObstacles(dt);

    obstacles.forEach(obj => drawObstacle(obj, dt));

    const bikeX = roadCenterAt(1) + playerX * roadWidthAt(1);
    drawBike(bikeX, H * 0.82, 1.5);

    if (running) requestAnimationFrame(gameLoop);
}

function startGame() {
    resetGame();
    running = true;

    document.getElementById("startScreen").classList.add("hidden");
    document.getElementById("gameOver").classList.add("hidden");

    requestAnimationFrame(gameLoop);
}

// Keyboard controls
document.addEventListener("keydown", e => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
         " "].includes(e.key)) e.preventDefault();

    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a")
        keys.left = true;

    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d")
        keys.right = true;

    if (e.key === "ArrowUp" || e.key.toLowerCase() === "w")
        keys.up = true;

    if (e.key === "ArrowDown" || e.key.toLowerCase() === "s")
        keys.down = true;
});

document.addEventListener("keyup", e => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a")
        keys.left = false;

    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d")
        keys.right = false;

    if (e.key === "ArrowUp" || e.key.toLowerCase() === "w")
        keys.up = false;

    if (e.key === "ArrowDown" || e.key.toLowerCase() === "s")
        keys.down = false;
});

// Mobile controls
function bindButton(id, key) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[key] = true;
        button.setPointerCapture(e.pointerId);
    });

    const release = e => {
        e.preventDefault();
        keys[key] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", () => {
        keys[key] = false;
    });
}

bindButton("leftBtn", "left");
bindButton("rightBtn", "right");
bindButton("accelerateBtn", "up");
bindButton("brakeBtn", "down");

document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("restartBtn").addEventListener("click", startGame);

resetGame();
drawBackground();
drawRoad();
