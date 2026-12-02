
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("best");
const overlay = document.getElementById("overlay");
const gameTitle = document.getElementById("gameTitle");
const gameMessage = document.getElementById("gameMessage");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");

const W = canvas.width;
const H = canvas.height;

const lanes = [137, 220, 303];

let playerLane = 1;
let traffic = [];
let score = 0;
let speed = 4;
let roadLines = 0;
let spawnTimer = 0;

let running = false;
let paused = false;
let animationId = null;
let lastTime = 0;

let bestScore = 0;

try {
    bestScore = Number(localStorage.getItem("racingBest")) || 0;
} catch (e) {}

bestElement.textContent = bestScore;

// Draw car
function drawCar(x, y, color) {

    ctx.save();
    ctx.translate(x, y);

    // Wheels
    ctx.fillStyle = "#080808";
    ctx.fillRect(-22, -28, 8, 19);
    ctx.fillRect(14, -28, 8, 19);
    ctx.fillRect(-22, 12, 8, 19);
    ctx.fillRect(14, 12, 8, 19);

    // Car body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-17, -36, 34, 72, 9);
    ctx.fill();

    // Front glass
    ctx.fillStyle = "#bae6fd";
    ctx.beginPath();
    ctx.roundRect(-12, -24, 24, 18, 5);
    ctx.fill();

    // Rear glass
    ctx.fillStyle = "#334155";
    ctx.fillRect(-11, 3, 22, 15);

    // Headlights
    ctx.fillStyle = "#fff7b0";
    ctx.fillRect(-13, -34, 8, 4);
    ctx.fillRect(5, -34, 8, 4);

    // Back lights
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-13, 29, 8, 4);
    ctx.fillRect(5, 29, 8, 4);

    ctx.restore();
}

// Draw road
function drawRoad() {

    ctx.fillStyle = "#287344";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#333c46";
    ctx.fillRect(75, 0, 290, H);

    // Road borders
    ctx.fillStyle = "white";
    ctx.fillRect(75, 0, 5, H);
    ctx.fillRect(361, 0, 5, H);

    // Lane markings
    ctx.strokeStyle = "white";
    ctx.lineWidth = 5;
    ctx.setLineDash([36, 30]);
    ctx.lineDashOffset = -roadLines;

    ctx.beginPath();
    ctx.moveTo(172, 0);
    ctx.lineTo(172, H);

    ctx.moveTo(268, 0);
    ctx.lineTo(268, H);

    ctx.stroke();
    ctx.setLineDash([]);

    // Roadside markers
    for (let y = 0; y < H; y += 90) {
        ctx.fillStyle = "#d1d5db";
        ctx.fillRect(32, y + roadLines % 90, 13, 30);
        ctx.fillRect(395, y + roadLines % 90, 13, 30);
    }
}

// Draw everything
function drawGame() {

    drawRoad();

    traffic.forEach(car => {
        drawCar(
            lanes[car.lane],
            car.y,
            car.color
        );
    });

    // Player car
    drawCar(lanes[playerLane], 520, "#22c55e");
}

// Move player
function movePlayer(direction) {

    if (!running || paused) return;

    playerLane += direction;

    if (playerLane < 0) playerLane = 0;
    if (playerLane > 2) playerLane = 2;
}

// Generate traffic
function generateTraffic() {

    const lane = Math.floor(Math.random() * 3);

    const occupied = traffic.some(car =>
        car.lane === lane && car.y < 145
    );

    if (!occupied) {
        const colors = [
            "#ef4444",
            "#f59e0b",
            "#a855f7",
            "#06b6d4",
            "#e5e7eb"
        ];

        const color =
            colors[Math.floor(Math.random() * colors.length)];

        traffic.push({
            lane: lane,
            y: -60,
            color: color
        });
    }
}

// Collision detection
function checkCollision() {

    for (const car of traffic) {

        if (
            car.lane === playerLane &&
            Math.abs(car.y - 520) < 59
        ) {
            return true;
        }
    }

    return false;
}

// Game over
function gameOver() {

    running = false;
    cancelAnimationFrame(animationId);

    if (score > bestScore) {
        bestScore = score;
        bestElement.textContent = bestScore;

        try {
            localStorage.setItem("racingBest", bestScore);
        } catch (e) {}
    }

    gameTitle.textContent = "GAME OVER 💥";
    gameMessage.textContent = "Your Score: " + score;
    startBtn.textContent = "PLAY AGAIN";

    overlay.style.display = "flex";
}

// Main game loop
function gameLoop(time) {

    if (!running || paused) return;

    const delta = Math.min((time - lastTime) / 16.67, 2);
    lastTime = time;

    speed = 4 + Math.min(score / 100, 7);

    roadLines = (roadLines + speed * delta) % 90;

    spawnTimer += delta;

    if (spawnTimer > Math.max(32, 76 - score / 15)) {
        spawnTimer = 0;
        generateTraffic();
    }

    // Move traffic
    traffic.forEach(car => {
        car.y += speed * delta;
    });

    // Remove cars that have passed
    traffic = traffic.filter(car => {

        if (car.y > H + 60) {
            score += 10;
            return false;
        }

        return true;
    });

    scoreElement.textContent = score;

    drawGame();

    if (checkCollision()) {
        gameOver();
        return;
    }

    animationId = requestAnimationFrame(gameLoop);
}

// Start game
function startGame() {

    cancelAnimationFrame(animationId);

    playerLane = 1;
    traffic = [];
    score = 0;
    speed = 4;
    roadLines = 0;
    spawnTimer = 0;

    paused = false;
    running = true;

    scoreElement.textContent = 0;

    pauseBtn.textContent = "⏸ Pause";
    overlay.style.display = "none";

    lastTime = performance.now();

    animationId = requestAnimationFrame(gameLoop);
}

// Pause and resume
function togglePause() {

    if (!running) return;

    paused = !paused;

    if (paused) {

        cancelAnimationFrame(animationId);
        pauseBtn.textContent = "▶ Resume";

    } else {

        lastTime = performance.now();
        pauseBtn.textContent = "⏸ Pause";

        animationId = requestAnimationFrame(gameLoop);
    }
}

// Keyboard controls
document.addEventListener("keydown", function(event) {

    if (
        ["ArrowLeft", "ArrowRight", " "].includes(event.key)
    ) {
        event.preventDefault();
    }

    if (event.key === "ArrowLeft" || event.key === "a") {
        movePlayer(-1);
    }

    if (event.key === "ArrowRight" || event.key === "d") {
        movePlayer(1);
    }

    if (event.key === " " && running) {
        togglePause();
    }
});

// Button controls
document.getElementById("leftBtn").addEventListener("click", () => {
    movePlayer(-1);
});

document.getElementById("rightBtn").addEventListener("click", () => {
    movePlayer(1);
});

startBtn.addEventListener("click", startGame);

document.getElementById("restartBtn").addEventListener("click", startGame);

pauseBtn.addEventListener("click", togglePause);

// Initial screen
drawGame();
