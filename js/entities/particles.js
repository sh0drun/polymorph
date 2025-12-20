let particles = [];
let ripples = [];

export function getParticles() {
    return { particles, ripples };
}

export function resetParticles() {
    particles = [];
    ripples = [];
}

export function createParticles(x, y, count, color) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i / count) + Math.random() * 0.3;
        const speed = 2 + Math.random() * 3;
        particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: 0.02 + Math.random() * 0.015,
            size: 2 + Math.random() * 2,
            color
        });
    }
}

export function createRipple(x, y, color) {
    ripples.push({ x, y, radius: 8, opacity: 0.5, color });
}

export function createBurstParticles(x, y, count, color) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i / count);
        particles.push({
            x, y,
            vx: Math.cos(angle) * (3 + Math.random() * 5),
            vy: Math.sin(angle) * (3 + Math.random() * 5),
            life: 1,
            decay: 0.015,
            size: 3,
            color
        });
    }
}

export function updateParticles(deltaTime = 1) {
    particles = particles.filter(p => {
        p.x += p.vx * deltaTime;
        p.y += p.vy * deltaTime;
        const friction = Math.pow(0.96, deltaTime);
        p.vx *= friction;
        p.vy *= friction;
        p.life -= p.decay * deltaTime;
        return p.life > 0;
    });

    ripples = ripples.filter(r => {
        r.radius += 4 * deltaTime;
        r.opacity *= Math.pow(0.92, deltaTime);
        return r.opacity > 0.01;
    });
}

export function drawParticles(ctx) {
    particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(p.color, p.life);
        ctx.fill();
    });

    ripples.forEach(r => {
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(r.color, r.opacity);
        ctx.lineWidth = 2;
        ctx.stroke();
    });
}

function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}
