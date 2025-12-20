import { COLORS, CANVAS_SIZE } from '../config.js';
import { getComboPulse } from './effects.js';

export function drawPolygon(ctx, vertices, target, corruptionValue, time) {
    const corruptionEffect = corruptionValue / 100;

    for (let i = 0; i < vertices.length; i++) {
        const v1 = vertices[i];
        const v2 = vertices[(i + 1) % vertices.length];
        const isTarget = i === target.segment;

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

export function drawHUD(ctx, state) {
    const {
        essence, stageEssence, combo, corruption, target, stage,
        currentStage, blessings, corruptionFloor, centerX, isMuted
    } = state;

    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#fff';
    ctx.fillText(`ESSENCE: ${essence}`, 20, 30);

    if (combo > 1) {
        const pulse = getComboPulse();
        const scale = 1 + pulse * 0.3;
        const fontSize = Math.round(14 * scale);
        ctx.font = `700 ${fontSize}px Orbitron, sans-serif`;
        ctx.fillStyle = COLORS.target;
        ctx.fillText(`×${combo} COMBO`, 20, 50 + pulse * 2);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '400 10px Orbitron, sans-serif';
    ctx.fillText(`STAGE ${currentStage + 1} - ${stage.name}`, 20, 70);

    // Evolution progress bar
    const evoProgress = Math.min(1, stageEssence / stage.targetEssence);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(20, 78, 100, 4);
    ctx.fillStyle = COLORS.primary;
    ctx.fillRect(20, 78, 100 * evoProgress, 4);

    // Active blessings
    if (blessings.length > 0) {
        ctx.font = '16px sans-serif';
        blessings.forEach((b, i) => {
            ctx.fillText(b.icon, 20 + i * 24, 110);
        });
    }

    // Corruption
    ctx.textAlign = 'right';
    ctx.fillStyle = corruption > 50 ? COLORS.danger : COLORS.corruption;
    ctx.font = '700 12px Orbitron, sans-serif';
    ctx.fillText(`${Math.round(corruption)}%`, CANVAS_SIZE - 20, 30);

    const barWidth = 100;
    const barX = CANVAS_SIZE - 20 - barWidth;

    // Corruption bar background
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(barX, 38, barWidth, 6);

    // Corruption floor indicator
    if (corruptionFloor > 0) {
        ctx.fillStyle = 'rgba(255, 50, 50, 0.3)';
        ctx.fillRect(barX, 38, (corruptionFloor / 100) * barWidth, 6);
    }

    // Current corruption level
    ctx.fillStyle = corruption > 80 ? COLORS.danger : corruption > 50 ? COLORS.warning : COLORS.corruption;
    ctx.fillRect(barX, 38, (corruption / 100) * barWidth, 6);

    // Form name
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '400 10px Orbitron, sans-serif';
    ctx.fillText(stage.formName, CANVAS_SIZE - 20, 60);

    // Multi-target indicator
    if (target.requiredHits > 1) {
        ctx.textAlign = 'center';
        ctx.font = '700 12px Orbitron, sans-serif';
        ctx.fillStyle = COLORS.secondary;
        ctx.fillText(`TARGETS: ${target.currentHits}/${target.requiredHits}`, centerX, CANVAS_SIZE - 50);
    }

    // Target timer
    const timerWidth = 200;
    const timerX = (CANVAS_SIZE - timerWidth) / 2;
    const progress = target.timer / target.duration;

    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(timerX, CANVAS_SIZE - 30, timerWidth, 4);

    let timerColor = COLORS.target;
    if (progress < 0.2) timerColor = COLORS.danger;
    else if (progress < 0.4) timerColor = COLORS.warning;

    ctx.fillStyle = timerColor;
    ctx.fillRect(timerX, CANVAS_SIZE - 30, timerWidth * progress, 4);

    // Mute button
    const muteX = CANVAS_SIZE - 40;
    const muteY = CANVAS_SIZE - 40;
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(isMuted ? '🔇' : '🔊', muteX, muteY);

    return { muteBounds: { x: muteX - 15, y: muteY - 20, w: 30, h: 30 } };
}
