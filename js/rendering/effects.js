let screenShake = { x: 0, y: 0, intensity: 0 };
let flash = { color: null, opacity: 0 };

export function getScreenShake() {
    return screenShake;
}

export function triggerScreenShake(intensity) {
    screenShake.intensity = Math.max(screenShake.intensity, intensity);
}

export function updateScreenShake() {
    if (screenShake.intensity > 0.1) {
        screenShake.x = (Math.random() - 0.5) * screenShake.intensity * 1.5;
        screenShake.y = (Math.random() - 0.5) * screenShake.intensity * 1.5;
        screenShake.intensity *= 0.88;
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

export function updateFlash() {
    if (flash.opacity > 0) {
        flash.opacity *= 0.85;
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
