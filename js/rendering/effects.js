let screenShake = { x: 0, y: 0, intensity: 0 };
let flash = { color: null, opacity: 0 };
let stars = [];
let floatingTexts = [];
let comboPulse = 0;

// Initialize stars
export function initStars(width, height, count = 70) {
    stars = [];
    for (let i = 0; i < count; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 1.5 + 0.3,
            baseOpacity: Math.random() * 0.3 + 0.1,
            twinkleSpeed: Math.random() * 0.03 + 0.01,
            twinklePhase: Math.random() * Math.PI * 2
        });
    }
}

export function drawStars(ctx, time) {
    stars.forEach(star => {
        const twinkle = Math.sin(time * star.twinkleSpeed + star.twinklePhase) * 0.5 + 0.5;
        const opacity = star.baseOpacity * (0.5 + twinkle * 0.5);
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.fill();
    });
}

export function drawVignette(ctx, width, height, centerX, centerY, corruptionLevel = 0) {
    const vignette = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, width * 0.55);
    vignette.addColorStop(0, 'transparent');

    const r = corruptionLevel > 0.5 ? 50 : 0;
    const intensity = 0.4 + corruptionLevel * 0.3;
    vignette.addColorStop(1, `rgba(${r}, 0, 0, ${intensity})`);

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
}

// Corruption danger pulse - pulsing red edges when corruption > 80%
export function drawCorruptionPulse(ctx, width, height, corruptionLevel, time) {
    if (corruptionLevel < 0.8) return;

    const urgency = (corruptionLevel - 0.8) / 0.2; // 0-1 as corruption goes 80-100%
    const pulse = Math.sin(time * 0.15) * 0.5 + 0.5;
    const alpha = urgency * 0.3 * pulse;

    // Draw pulsing red border
    const gradient = ctx.createRadialGradient(width/2, height/2, width * 0.35, width/2, height/2, width * 0.55);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(1, `rgba(255, 50, 50, ${alpha})`);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
}

// Combo pulse animation
export function triggerComboPulse() {
    comboPulse = 1;
}

export function getComboPulse() {
    return comboPulse;
}

export function updateComboPulse(deltaTime = 1) {
    if (comboPulse > 0) {
        comboPulse *= Math.pow(0.85, deltaTime);
        if (comboPulse < 0.01) comboPulse = 0;
    }
}

export function drawCenterGlow(ctx, centerX, centerY, radius, corruptionLevel = 0, bassLevel = 0) {
    // Bass makes glow pulse larger and brighter
    const pulseRadius = radius * (1 + bassLevel * 0.3);
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, pulseRadius);

    const r = corruptionLevel > 0.5 ? 80 : 107;
    const g = corruptionLevel > 0.5 ? 0 : 139;
    const b = corruptionLevel > 0.5 ? 40 : 255;
    const intensity = 0.04 + corruptionLevel * 0.04 + bassLevel * 0.08;

    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${intensity})`);
    gradient.addColorStop(1, 'transparent');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
    ctx.fill();
}

// Floating text system
export function addFloatingText(x, y, text, color = '#fff', size = 14) {
    floatingTexts.push({
        x, y,
        text,
        color,
        size,
        life: 1,
        vy: -1.5
    });
}

export function updateFloatingTexts(deltaTime = 1) {
    floatingTexts = floatingTexts.filter(ft => {
        ft.y += ft.vy * deltaTime;
        ft.vy *= Math.pow(0.98, deltaTime);
        ft.life -= 0.02 * deltaTime;
        return ft.life > 0;
    });
}

export function drawFloatingTexts(ctx) {
    floatingTexts.forEach(ft => {
        ctx.font = `700 ${ft.size}px Orbitron, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color.replace(')', `, ${ft.life})`).replace('rgb', 'rgba');
        if (!ft.color.includes('rgb')) {
            // Hex color
            const r = parseInt(ft.color.slice(1, 3), 16);
            const g = parseInt(ft.color.slice(3, 5), 16);
            const b = parseInt(ft.color.slice(5, 7), 16);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${ft.life})`;
        }
        ctx.fillText(ft.text, ft.x, ft.y);
    });
}

export function getScreenShake() {
    return screenShake;
}

export function triggerScreenShake(intensity) {
    screenShake.intensity = Math.max(screenShake.intensity, intensity);
}

export function updateScreenShake(deltaTime = 1) {
    if (screenShake.intensity > 0.1) {
        screenShake.x = (Math.random() - 0.5) * screenShake.intensity * 1.5;
        screenShake.y = (Math.random() - 0.5) * screenShake.intensity * 1.5;
        screenShake.intensity *= Math.pow(0.88, deltaTime);
    } else {
        screenShake.x = 0;
        screenShake.y = 0;
        screenShake.intensity = 0;
    }
}

export function getFlash() {
    return flash;
}

export function triggerFlash(color) {
    flash.color = color;
    flash.opacity = 0.3;
}

export function updateFlash(deltaTime = 1) {
    if (flash.opacity > 0) {
        flash.opacity *= Math.pow(0.85, deltaTime);
        if (flash.opacity < 0.01) flash.opacity = 0;
    }
}

export function drawFlash(ctx, width, height, centerX, centerY) {
    if (flash.opacity > 0 && flash.color) {
        const r = parseInt(flash.color.slice(1, 3), 16);
        const g = parseInt(flash.color.slice(3, 5), 16);
        const b = parseInt(flash.color.slice(5, 7), 16);

        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, width * 0.5);
        gradient.addColorStop(0, `rgba(${r},${g},${b},${flash.opacity})`);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }
}

export function resetEffects() {
    screenShake = { x: 0, y: 0, intensity: 0 };
    flash = { color: null, opacity: 0 };
}
