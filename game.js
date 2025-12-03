const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game Constants
const GRAVITY = 0.6;
const GROUND_Y = 450; // Floor level
const NET_X = 400;
const NET_HEIGHT = 150;
const NET_WIDTH = 10;
const PLAYER_RADIUS = 40;
const BALL_RADIUS = 30;
const MOVE_SPEED = 6;
const JUMP_FORCE = -14;

// Game State
let gameState = 'START'; // START, PLAYING, END
let playerScore = 0;
let aiScore = 0;
let winner = '';

// Assets
const ballImage = new Image();
ballImage.src = 'assets/ball.png';

// Input
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    Space: false
};

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        if (gameState === 'START') startGame();
        if (gameState === 'END') resetGame();
    }
    if (e.code === 'ArrowLeft') keys.ArrowLeft = true;
    if (e.code === 'ArrowRight') keys.ArrowRight = true;
    if (e.code === 'ArrowUp') keys.ArrowUp = true;
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft') keys.ArrowLeft = false;
    if (e.code === 'ArrowRight') keys.ArrowRight = false;
    if (e.code === 'ArrowUp') keys.ArrowUp = false;
});

class Slime {
    constructor(x, isPlayer) {
        this.x = x;
        this.y = GROUND_Y;
        this.vx = 0;
        this.vy = 0;
        this.radius = PLAYER_RADIUS;
        this.isPlayer = isPlayer;
        this.color = isPlayer ? '#4385f5' : '#e74c3c';
    }

    update() {
        // Apply Gravity
        this.vy += GRAVITY;
        this.y += this.vy;

        // Ground Collision
        if (this.y > GROUND_Y) {
            this.y = GROUND_Y;
            this.vy = 0;
        }

        // Movement
        if (this.isPlayer) {
            if (keys.ArrowLeft) this.x -= MOVE_SPEED;
            if (keys.ArrowRight) this.x += MOVE_SPEED;
            if (keys.ArrowUp && this.y === GROUND_Y) this.vy = JUMP_FORCE;
        } else {
            // Simple AI
            if (ball.x > NET_X + 50 && ball.x > this.x - 10) {
                this.x += MOVE_SPEED * 0.8;
            } else if (ball.x > NET_X + 50 && ball.x < this.x - 10) {
                this.x -= MOVE_SPEED * 0.8;
            }

            // AI Jump
            if (ball.x > NET_X && ball.x < this.x + 50 && ball.y < this.y - 50 && this.y === GROUND_Y) {
                if (Math.random() < 0.05) this.vy = JUMP_FORCE;
            }
        }

        // Boundaries
        if (this.isPlayer) {
            if (this.x < this.radius) this.x = this.radius;
            if (this.x > NET_X - this.radius - NET_WIDTH / 2) this.x = NET_X - this.radius - NET_WIDTH / 2;
        } else {
            if (this.x < NET_X + this.radius + NET_WIDTH / 2) this.x = NET_X + this.radius + NET_WIDTH / 2;
            if (this.x > canvas.width - this.radius) this.x = canvas.width - this.radius;
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, Math.PI, 0);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.closePath();

        // Eye
        ctx.beginPath();
        const eyeOffset = this.isPlayer ? 15 : -15;
        ctx.arc(this.x + eyeOffset, this.y - 20, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(this.x + eyeOffset + (this.isPlayer ? 2 : -2), this.y - 20, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Ball {
    constructor() {
        this.reset(true); // Start on player side
    }

    reset(playerServe) {
        this.x = playerServe ? 200 : 600;
        this.y = 200;
        this.vx = 0;
        this.vy = 0;
        this.radius = BALL_RADIUS;
    }

    update() {
        this.vy += GRAVITY * 0.5; // Slightly floatier ball
        this.x += this.vx;
        this.y += this.vy;

        // Bounce off walls
        if (this.x < this.radius) {
            this.x = this.radius;
            this.vx *= -0.8;
        }
        if (this.x > canvas.width - this.radius) {
            this.x = canvas.width - this.radius;
            this.vx *= -0.8;
        }

        // Bounce off ceiling
        if (this.y < this.radius) {
            this.y = this.radius;
            this.vy *= -0.8;
        }

        // Net Collision
        // Check if hitting the top of the net
        if (this.x > NET_X - NET_WIDTH / 2 - this.radius &&
            this.x < NET_X + NET_WIDTH / 2 + this.radius &&
            this.y > GROUND_Y - NET_HEIGHT - this.radius) {

            // Hitting side of net
            if (this.y > GROUND_Y - NET_HEIGHT) {
                if (this.x < NET_X) {
                    this.x = NET_X - NET_WIDTH / 2 - this.radius;
                    this.vx *= -0.8;
                } else {
                    this.x = NET_X + NET_WIDTH / 2 + this.radius;
                    this.vx *= -0.8;
                }
            } else {
                // Hitting top of net
                this.y = GROUND_Y - NET_HEIGHT - this.radius;
                this.vy *= -0.8;
                // Add some horizontal chaos on net hit
                this.vx += (this.x - NET_X) * 0.1;
            }
        }

        // Ground Collision (Scoring)
        if (this.y > GROUND_Y - this.radius) {
            if (this.x < NET_X) {
                // Ball touched player side -> AI scores
                aiScore++;
                checkWin();
                this.reset(true); // Player serves
            } else {
                // Ball touched AI side -> Player scores
                playerScore++;
                checkWin();
                this.reset(false); // AI serves
            }
            updateScoreBoard();
        }
    }

    draw() {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.clip(); // Clip to circle
        if (ballImage.complete) {
            ctx.drawImage(ballImage, this.x - this.radius, this.y - this.radius, this.radius * 2, this.radius * 2);
        } else {
            ctx.fillStyle = 'white';
            ctx.fill();
        }
        ctx.restore();
    }
}

// Global Objects
const player = new Slime(200, true);
const ai = new Slime(600, false);
const ball = new Ball();

// Particle System
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 10;
        this.vy = (Math.random() - 0.5) * 10;
        this.life = 1.0;
        this.color = color;
        this.size = Math.random() * 4 + 2;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.2; // Gravity
        this.life -= 0.02;
    }

    draw() {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
}

let particles = [];

function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

function update() {
    if (gameState !== 'PLAYING') return;

    player.update();
    ai.update();
    ball.update();

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }

    checkCollision(player, ball);
    checkCollision(ai, ball);
}

function draw() {
    // Clear Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Net
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(NET_X - NET_WIDTH / 2, GROUND_Y - NET_HEIGHT, NET_WIDTH, NET_HEIGHT);

    // Draw Particles
    particles.forEach(p => p.draw());

    // Draw Entities
    player.draw();
    ai.draw();
    ball.draw();
}

// ... (keep existing code)

function checkCollision(slime, ball) {
    const dx = ball.x - slime.x;
    const dy = ball.y - slime.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < slime.radius + ball.radius && ball.y < slime.y) {
        // Collision detected
        spawnParticles(ball.x, ball.y + ball.radius, '#ffffff', 15); // Hit effect

        // Calculate angle
        const angle = Math.atan2(dy, dx);

        // Push ball out
        const overlap = (slime.radius + ball.radius) - dist;
        ball.x += Math.cos(angle) * overlap;
        ball.y += Math.sin(angle) * overlap;

        // Reflect velocity
        const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        // Add some speed on hit
        const newSpeed = Math.min(speed + 2, 15);

        ball.vx = Math.cos(angle) * newSpeed + slime.vx * 0.5;
        ball.vy = Math.sin(angle) * newSpeed + slime.vy * 0.5;

        // Ensure ball goes up
        if (ball.vy > -5) ball.vy = -8;
    }
}

// ... (keep existing code)

// Ground Collision (Scoring)
if (this.y > GROUND_Y - this.radius) {
    spawnParticles(this.x, this.y, '#ffca28', 30); // Score effect
    if (this.x < NET_X) {
        // Ball touched player side -> AI scores
        aiScore++;
        checkWin();
        this.reset(true); // Player serves
    } else {
        // Ball touched AI side -> Player scores
        playerScore++;
        checkWin();
        this.reset(false); // AI serves
    }
    updateScoreBoard();
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

function startGame() {
    gameState = 'PLAYING';
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');
    resizeCanvas();
}

function resetGame() {
    playerScore = 0;
    aiScore = 0;
    updateScoreBoard();
    player.x = 200;
    ai.x = 600;
    ball.reset(true);
    startGame();
}

function checkWin() {
    if (playerScore >= 5) {
        endGame('Player Wins!');
    } else if (aiScore >= 5) {
        endGame('AI Wins!');
    }
}

function endGame(message) {
    gameState = 'END';
    document.getElementById('winner-text').innerText = message;
    document.getElementById('game-over-screen').classList.remove('hidden');
}

function updateScoreBoard() {
    document.getElementById('player-score').innerText = playerScore;
    document.getElementById('ai-score').innerText = aiScore;
}

function resizeCanvas() {
    const container = document.getElementById('game-container');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas(); // Initial resize
loop(); // Start loop
