import { BALL, COLORS } from '../config.js';

export function createBall(x, y) {
    return {
        x,
        y,
        vx: (Math.random() - 0.5) * 3 + 1.5,
        vy: (Math.random() - 0.5) * 3 + 1.5,
        radius: BALL.radius,
        trail: []
    };
}

export function updateBall(ball, centerX, centerY, stageSpeedMultiplier = 1, deltaTime = 1) {
    // Apply friction (use pow for frame-independent decay)
    const frictionFactor = Math.pow(BALL.friction, deltaTime);
    ball.vx *= frictionFactor;
    ball.vy *= frictionFactor;

    // Gravity toward center (scale by deltaTime)
    const toCenterX = centerX - ball.x;
    const toCenterY = centerY - ball.y;
    const dist = Math.sqrt(toCenterX * toCenterX + toCenterY * toCenterY);

    if (dist > 50) {
        ball.vx += (toCenterX / dist) * BALL.gravity * deltaTime;
        ball.vy += (toCenterY / dist) * BALL.gravity * deltaTime;
    }

    // Maintain minimum speed (scaled by stage)
    const minSpeed = BALL.baseSpeed * stageSpeedMultiplier;
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    if (speed < minSpeed) {
        const factor = minSpeed / Math.max(speed, 0.1);
        const lerp = 1 - Math.pow(0.98, deltaTime);
        ball.vx *= 1 + (factor - 1) * lerp;
        ball.vy *= 1 + (factor - 1) * lerp;
    }

    // Move (scale by deltaTime)
    ball.x += ball.vx * deltaTime;
    ball.y += ball.vy * deltaTime;

    // Update trail
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > BALL.trailLength) {
        ball.trail.shift();
    }
}

export function drawBall(ctx, ball) {
    // Draw trail
    for (let i = 0; i < ball.trail.length; i++) {
        const t = ball.trail[i];
        const progress = i / ball.trail.length;
        ctx.beginPath();
        ctx.arc(t.x, t.y, progress * ball.radius * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(107, 139, 255, ${progress * 0.3})`;
        ctx.fill();
    }

    // Draw ball with glow
    ctx.shadowColor = COLORS.primary;
    ctx.shadowBlur = 20;

    const gradient = ctx.createRadialGradient(
        ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, 0,
        ball.x, ball.y, ball.radius
    );
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.4, COLORS.primary);
    gradient.addColorStop(1, COLORS.secondary);

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Highlight
    ctx.beginPath();
    ctx.arc(ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, ball.radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();

    ctx.shadowBlur = 0;
}
