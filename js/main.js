import { CANVAS_SIZE, COLORS, POLYGON_RADIUS, BALL, CORRUPTION, STAGES } from './config.js';
import { createBall, updateBall, drawBall } from './entities/ball.js';
import { checkBallCollision } from './physics.js';
import { getTarget, spawnTarget, updateTarget, onTargetHit } from './systems/target.js';
import { getCorruption, resetCorruption, addCorruption, reduceCorruption, updatePassiveCorruption } from './systems/corruption.js';
import { getEssence, resetEssence, addEssence, calculateHitReward, updateCombo, breakCombo } from './systems/essence.js';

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
let gameOver = false;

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
    const { value: corruption } = getCorruption();
    const corruptionEffect = corruption / 100;

    for (let i = 0; i < vertices.length; i++) {
        const v1 = vertices[i];
        const v2 = vertices[(i + 1) % vertices.length];
        const isTarget = i === target.segment;

        // Wobble at high corruption
        let drawV1 = { ...v1 };
        let drawV2 = { ...v2 };
        if (corruptionEffect > 0.3) {
            const wobble = Math.sin(time * 0.1 + i) * corruptionEffect * 4;
            drawV1.x += wobble;
            drawV1.y += wobble;
        }

        ctx.beginPath();
        ctx.moveTo(drawV1.x, drawV1.y);
        ctx.lineTo(drawV2.x, drawV2.y);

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

            const mx = (drawV1.x + drawV2.x) / 2;
            const my = (drawV1.y + drawV2.y) / 2;
            ctx.beginPath();
            ctx.arc(mx, my, 8 * pulse, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        } else {
            const segmentColor = corruptionEffect > 0.5 ? COLORS.corruption : COLORS.secondary;
            ctx.strokeStyle = segmentColor;
            ctx.lineWidth = 2;
            ctx.shadowColor = corruptionEffect > 0.5 ? COLORS.corruption : COLORS.primary;
            ctx.shadowBlur = 15;
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
    }

    vertices.forEach((v, i) => {
        const pulse = Math.sin(time * 0.04 + i * 0.5) * 0.25 + 1;
        ctx.beginPath();
        ctx.arc(v.x, v.y, 3 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = corruptionEffect > 0.6 ? '#ff6666' : '#fff';
        ctx.fill();
    });
}

function drawHUD() {
    const { essence, combo } = getEssence();
    const { value: corruption } = getCorruption();
    const target = getTarget();

    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.textAlign = 'left';

    // Essence
    ctx.fillStyle = '#fff';
    ctx.fillText(`ESSENCE: ${essence}`, 20, 30);

    // Combo
    if (combo > 1) {
        ctx.fillStyle = COLORS.target;
        ctx.fillText(`×${combo} COMBO`, 20, 50);
    }

    // Stage
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '400 10px Orbitron, sans-serif';
    ctx.fillText(`STAGE ${currentStage + 1} - ${STAGES[currentStage].name}`, 20, 70);

    // Corruption bar (right side)
    ctx.textAlign = 'right';
    ctx.fillStyle = corruption > 50 ? COLORS.danger : COLORS.corruption;
    ctx.font = '700 12px Orbitron, sans-serif';
    ctx.fillText(`${Math.round(corruption)}%`, CANVAS_SIZE - 20, 30);

    const barWidth = 100;
    const barHeight = 6;
    const barX = CANVAS_SIZE - 20 - barWidth;
    const barY = 38;

    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    ctx.fillStyle = corruption > 80 ? COLORS.danger : corruption > 50 ? COLORS.warning : COLORS.corruption;
    ctx.fillRect(barX, barY, (corruption / 100) * barWidth, barHeight);

    // Target timer bar (bottom)
    const timerWidth = 200;
    const timerX = (CANVAS_SIZE - timerWidth) / 2;
    const timerY = CANVAS_SIZE - 30;
    const progress = target.timer / target.duration;

    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(timerX, timerY, timerWidth, 4);

    let timerColor = COLORS.target;
    if (progress < 0.2) timerColor = COLORS.danger;
    else if (progress < 0.4) timerColor = COLORS.warning;

    ctx.fillStyle = timerColor;
    ctx.fillRect(timerX, timerY, timerWidth * progress, 4);
}

function handleInput(clientX, clientY) {
    if (pushCooldown > 0 || gameOver) return;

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

function checkBallEscape() {
    const dx = ball.x - centerX;
    const dy = ball.y - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > POLYGON_RADIUS + 35) {
        addCorruption(CORRUPTION.ballEscape);
        breakCombo();
        console.log('Ball escaped! +12% corruption');

        // Reset ball
        ball.x = centerX;
        ball.y = centerY;
        ball.vx = (Math.random() - 0.5) * 2 + 1;
        ball.vy = (Math.random() - 0.5) * 2 + 1;
        ball.trail = [];
    }
}

function update() {
    if (gameOver) return;

    time++;
    if (pushCooldown > 0) pushCooldown--;

    // Passive corruption
    const dead = updatePassiveCorruption(currentStage);
    if (dead) {
        gameOver = true;
        console.log('GAME OVER - Corruption reached 100%');
        return;
    }

    updateBall(ball, centerX, centerY);
    checkBallEscape();
    updateCombo();

    const vertices = getPolygonVertices();
    const target = getTarget();
    const collision = checkBallCollision(ball, vertices, centerX, centerY, target.segment);

    if (collision.hit) {
        if (collision.segment === target.segment) {
            const { gained, healAmount, combo, lastSecond } = calculateHitReward(
                currentStage, target.timer, target.duration
            );
            addEssence(gained);
            const { clutchSave } = reduceCorruption(healAmount);

            console.log(`+${gained} essence (×${combo})${lastSecond ? ' LAST SECOND!' : ''}${clutchSave ? ' CLUTCH SAVE!' : ''}`);
            spawnTarget(sides, currentStage);
        }
    }

    const targetResult = updateTarget();
    if (targetResult.expired) {
        addCorruption(CORRUPTION.targetMiss);
        breakCombo();
        console.log('Target missed! +18% corruption');
        spawnTarget(sides, currentStage);
    }
}

function draw() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawPolygon();
    drawBall(ctx, ball);
    drawHUD();

    if (gameOver) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = '900 32px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.danger;
        ctx.fillText('DISSOLVED', centerX, centerY);

        ctx.font = '400 14px Orbitron, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(`Final Essence: ${getEssence().essence}`, centerX, centerY + 40);
        ctx.fillText('Refresh to retry', centerX, centerY + 70);
    }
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
resetCorruption();
resetEssence();
spawnTarget(sides, currentStage);
console.log('POLYMORPH - hit targets, avoid corruption!');
gameLoop();
