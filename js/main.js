import { CANVAS_SIZE, COLORS, POLYGON_RADIUS, BALL } from './config.js';
import { createBall, updateBall, drawBall } from './entities/ball.js';
import { checkBallCollision } from './physics.js';
import { getTarget, spawnTarget, updateTarget, onTargetHit } from './systems/target.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

const centerX = CANVAS_SIZE / 2;
const centerY = CANVAS_SIZE / 2;

let sides = 3;
let currentStage = 0;
let ball = createBall(centerX, centerY);
let pushCooldown = 0;
let time = 0;

function getPolygonVertices() {
    const vertices = [];
    const angleOffset = -Math.PI / 2;

    for (let i = 0; i < sides; i++) {
        const angle = angleOffset + (i * 2 * Math.PI / sides);
        vertices.push({
            x: centerX + POLYGON_RADIUS * Math.cos(angle),
            y: centerY + POLYGON_RADIUS * Math.sin(angle)
        });
    }
    return vertices;
}

function drawPolygon() {
    const vertices = getPolygonVertices();
    const target = getTarget();

    for (let i = 0; i < vertices.length; i++) {
        const v1 = vertices[i];
        const v2 = vertices[(i + 1) % vertices.length];
        const isTarget = i === target.segment;

        ctx.beginPath();
        ctx.moveTo(v1.x, v1.y);
        ctx.lineTo(v2.x, v2.y);

        if (isTarget) {
            const pulse = Math.sin(time * 0.1) * 0.3 + 0.7;
            const urgency = 1 - (target.timer / target.duration);
            let color = COLORS.target;
            if (urgency > 0.8) color = COLORS.danger;
            else if (urgency > 0.6) color = COLORS.warning;

            ctx.strokeStyle = color;
            ctx.lineWidth = 6 + Math.sin(time * 0.15) * 2;
            ctx.shadowColor = color;
            ctx.shadowBlur = 40 * pulse;
            ctx.stroke();

            // Draw target indicator dot
            const mx = (v1.x + v2.x) / 2;
            const my = (v1.y + v2.y) / 2;
            ctx.beginPath();
            ctx.arc(mx, my, 8 * pulse, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        } else {
            ctx.strokeStyle = COLORS.secondary;
            ctx.lineWidth = 2;
            ctx.shadowColor = COLORS.primary;
            ctx.shadowBlur = 15;
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
    }

    vertices.forEach(v => {
        ctx.beginPath();
        ctx.arc(v.x, v.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
    });
}

function handleInput(clientX, clientY) {
    if (pushCooldown > 0) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    const dx = x - ball.x;
    const dy = y - ball.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0) {
        ball.vx += (dx / dist) * BALL.pushStrength;
        ball.vy += (dy / dist) * BALL.pushStrength;

        const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        if (speed > BALL.maxSpeed) {
            ball.vx = (ball.vx / speed) * BALL.maxSpeed;
            ball.vy = (ball.vy / speed) * BALL.maxSpeed;
        }
    }

    pushCooldown = BALL.pushCooldown;
}

function update() {
    time++;
    if (pushCooldown > 0) pushCooldown--;

    updateBall(ball, centerX, centerY);

    const vertices = getPolygonVertices();
    const target = getTarget();
    const collision = checkBallCollision(ball, vertices, centerX, centerY, target.segment);

    if (collision.hit) {
        if (collision.segment === target.segment) {
            const result = onTargetHit();
            console.log(`TARGET HIT!${result.lastSecond ? ' LAST SECOND!' : ''}`);
            spawnTarget(sides, currentStage);
        }
    }

    const targetResult = updateTarget();
    if (targetResult.expired) {
        console.log('Target missed!');
        spawnTarget(sides, currentStage);
    }
}

function draw() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawPolygon();
    drawBall(ctx, ball);
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

canvas.addEventListener('click', e => handleInput(e.clientX, e.clientY));
canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    handleInput(e.touches[0].clientX, e.touches[0].clientY);
});

// Start game
spawnTarget(sides, currentStage);
console.log('POLYMORPH - hit the glowing target!');
gameLoop();
