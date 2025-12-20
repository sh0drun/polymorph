import { COLORS, CANVAS_SIZE, POLYGON_RADIUS, STAGES, BLESSINGS } from '../config.js';
import { drawStars } from './effects.js';

const BLESSING_TYPE_COLORS = {
    comfort: COLORS.target,
    power: COLORS.primary,
    weird: COLORS.secondary
};

export function drawStartScreen(ctx, state) {
    const { centerX, centerY, time, saveData, isMuted } = state;

    // Animated background polygon
    const demoSides = 3 + Math.floor((Math.sin(time * 0.01) + 1) * 3.5);
    const vertices = [];
    for (let i = 0; i < demoSides; i++) {
        const angle = -Math.PI / 2 + time * 0.005 + (i * 2 * Math.PI / demoSides);
        vertices.push({
            x: centerX + POLYGON_RADIUS * 0.8 * Math.cos(angle),
            y: centerY + POLYGON_RADIUS * 0.8 * Math.sin(angle)
        });
    }

    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);
    vertices.forEach(v => ctx.lineTo(v.x, v.y));
    ctx.closePath();
    ctx.strokeStyle = COLORS.secondary;
    ctx.lineWidth = 2;
    ctx.shadowColor = COLORS.primary;
    ctx.shadowBlur = 30;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Title
    ctx.textAlign = 'center';
    ctx.font = '900 48px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('POLYMORPH', centerX, 180);

    ctx.font = '400 14px Crimson Text, serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText('A geometric roguelite', centerX, 215);

    // Fragments display
    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = COLORS.secondary;
    ctx.fillText(`◇ ${saveData.fragments} VOID FRAGMENTS`, centerX, 250);

    // Instructions
    ctx.font = '400 12px Orbitron, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('Click to push the ball toward the glowing target', centerX, centerY + 60);
    ctx.fillText('Hit targets to gain essence and reduce corruption', centerX, centerY + 85);
    ctx.fillText('Evolve from Triangle to Decagon to transcend', centerX, centerY + 110);

    // Begin button
    const btnWidth = 200;
    const btnHeight = 50;
    const btnX = centerX - btnWidth / 2;
    const btnY = centerY + 150;

    const pulse = Math.sin(time * 0.08) * 0.2 + 0.8;
    ctx.fillStyle = `rgba(107, 255, 180, ${0.1 * pulse})`;
    ctx.strokeStyle = COLORS.target;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 18px Orbitron, sans-serif';
    ctx.fillStyle = COLORS.target;
    ctx.fillText('BEGIN', centerX, btnY + 32);

    // Mute button
    const muteX = CANVAS_SIZE - 40;
    const muteY = 40;
    ctx.font = '24px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(isMuted ? '🔇' : '🔊', muteX, muteY);

    // Unlock Shop button
    const shopBtnY = btnY + 65;
    ctx.fillStyle = 'rgba(196, 79, 255, 0.1)';
    ctx.strokeStyle = COLORS.secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btnX, shopBtnY, btnWidth, btnHeight, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 16px Orbitron, sans-serif';
    ctx.fillStyle = COLORS.secondary;
    ctx.fillText('UNLOCK SHOP', centerX, shopBtnY + 32);

    return {
        btnBounds: { x: btnX, y: btnY, w: btnWidth, h: btnHeight },
        shopBounds: { x: btnX, y: shopBtnY, w: btnWidth, h: btnHeight },
        muteBounds: { x: muteX - 15, y: muteY - 20, w: 30, h: 30 }
    };
}

export function drawUnlockScreen(ctx, state) {
    const { centerX, time, fragments, isBlessingUnlocked } = state;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    drawStars(ctx, time);

    ctx.textAlign = 'center';
    ctx.font = '700 24px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('BLESSINGS', centerX, 40);

    // Fragments display
    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = COLORS.secondary;
    ctx.fillText(`◇ ${fragments} VOID FRAGMENTS`, centerX, 65);

    // Group blessings by type
    const typeOrder = ['comfort', 'power', 'weird'];
    const typeLabels = { comfort: 'COMFORT', power: 'POWER', weird: 'WEIRD' };

    const cardWidth = 210;
    const cardHeight = 80;
    const cols = 3;
    const gap = 10;
    const totalWidth = cols * cardWidth + (cols - 1) * gap;
    const startX = (CANVAS_SIZE - totalWidth) / 2;
    let currentY = 95;

    const cardBounds = [];

    typeOrder.forEach(type => {
        const typeBlessings = BLESSINGS.filter(b => b.type === type);
        const color = BLESSING_TYPE_COLORS[type];

        // Type header
        ctx.textAlign = 'left';
        ctx.font = '700 11px Orbitron, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(typeLabels[type], startX, currentY);
        currentY += 15;

        typeBlessings.forEach((blessing, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * (cardWidth + gap);
            const y = currentY + row * (cardHeight + gap);

            const isFree = blessing.cost === undefined;
            const isUnlocked = isBlessingUnlocked(blessing.id);
            const canAfford = isFree || fragments >= blessing.cost;

            // Card background
            if (isFree || isUnlocked) {
                ctx.fillStyle = 'rgba(107, 255, 180, 0.08)';
                ctx.strokeStyle = COLORS.target;
            } else if (canAfford) {
                ctx.fillStyle = 'rgba(255,255,255,0.05)';
                ctx.strokeStyle = color;
            } else {
                ctx.fillStyle = 'rgba(255,255,255,0.02)';
                ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            }

            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(x, y, cardWidth, cardHeight, 6);
            ctx.fill();
            ctx.stroke();

            // Icon
            ctx.font = '20px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillStyle = (isFree || isUnlocked || canAfford) ? '#fff' : 'rgba(255,255,255,0.4)';
            ctx.fillText(blessing.icon, x + 10, y + 25);

            // Name
            ctx.font = '700 9px Orbitron, sans-serif';
            ctx.fillText(blessing.name.toUpperCase(), x + 38, y + 22);

            // Description
            ctx.font = '400 9px Crimson Text, serif';
            ctx.fillStyle = (isFree || isUnlocked) ? 'rgba(255,255,255,0.6)' : (canAfford ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.3)');

            // Simple word wrap
            const words = blessing.desc.split(' ');
            let line = '';
            let lineY = y + 40;
            words.forEach(word => {
                const test = line + word + ' ';
                if (ctx.measureText(test).width > cardWidth - 20) {
                    ctx.fillText(line.trim(), x + 10, lineY);
                    line = word + ' ';
                    lineY += 12;
                } else {
                    line = test;
                }
            });
            ctx.fillText(line.trim(), x + 10, lineY);

            // Status badge (top right)
            ctx.textAlign = 'right';
            ctx.font = '700 9px Orbitron, sans-serif';
            if (isFree) {
                ctx.fillStyle = COLORS.target;
                ctx.fillText('FREE', x + cardWidth - 8, y + 15);
            } else if (isUnlocked) {
                ctx.fillStyle = COLORS.target;
                ctx.fillText('✓', x + cardWidth - 8, y + 15);
            } else {
                ctx.fillStyle = canAfford ? COLORS.secondary : 'rgba(255,255,255,0.3)';
                ctx.fillText(`◇${blessing.cost}`, x + cardWidth - 8, y + 15);

                // Store bounds for purchasable cards
                cardBounds.push({
                    x, y, w: cardWidth, h: cardHeight,
                    blessing, canAfford
                });
            }
        });

        // Move Y for next type section
        const rows = Math.ceil(typeBlessings.length / cols);
        currentY += rows * (cardHeight + gap) + 15;
    });

    // Back button
    const backX = 30;
    const backY = 30;
    ctx.font = '700 12px Orbitron, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('← BACK', backX, backY);

    return {
        backBounds: { x: backX - 10, y: backY - 20, w: 80, h: 30 },
        cardBounds
    };
}

export function drawEndScreen(ctx, state) {
    const { centerX, centerY, victory, fragmentsEarned, essence, maxCombo, clutchSaves } = state;

    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.textAlign = 'center';
    ctx.font = '900 36px Orbitron, sans-serif';
    ctx.fillStyle = victory ? COLORS.target : COLORS.danger;
    ctx.fillText(victory ? 'TRANSCENDENCE' : 'DISSOLVED', centerX, centerY - 80);

    ctx.font = '400 14px Crimson Text, serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(
        victory ? 'You have become the Circle. The Void releases you.' : 'The Void consumed you.',
        centerX, centerY - 45
    );

    // Fragments earned
    ctx.font = '700 18px Orbitron, sans-serif';
    ctx.fillStyle = COLORS.secondary;
    ctx.fillText(`◇ +${fragmentsEarned} FRAGMENTS`, centerX, centerY);

    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`ESSENCE: ${essence}`, centerX, centerY + 40);
    ctx.fillText(`MAX COMBO: ${maxCombo}×`, centerX, centerY + 65);
    ctx.fillText(`CLUTCH SAVES: ${clutchSaves}`, centerX, centerY + 90);

    // Main Menu button
    const btnWidth = 180;
    const btnHeight = 45;
    const btnX = centerX - btnWidth / 2;
    const btnY = centerY + 125;

    const color = victory ? COLORS.target : COLORS.primary;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText('MAIN MENU', centerX, btnY + 28);

    return {
        btnBounds: { x: btnX, y: btnY, w: btnWidth, h: btnHeight }
    };
}

export function drawBlessingChoice(ctx, state) {
    const {
        centerX, time, currentStage, blessingChoices,
        blessingAnimStart, blessingSelectIndex, blessingSelectTime
    } = state;

    ctx.fillStyle = 'rgba(3,3,10,0.95)';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    const animTime = time - blessingAnimStart;
    const isSelecting = blessingSelectIndex >= 0;
    const selectAnimTime = isSelecting ? time - blessingSelectTime : 0;

    // Check if selection animation is complete
    if (isSelecting && selectAnimTime > 35) {
        return { shouldApply: true };
    }

    // Header fade (out if selecting)
    const headerAlpha = isSelecting
        ? Math.max(0, 1 - selectAnimTime / 20)
        : Math.min(1, animTime / 30);

    ctx.textAlign = 'center';
    ctx.font = '400 12px Orbitron, sans-serif';
    ctx.fillStyle = `rgba(255,255,255,${0.4 * headerAlpha})`;
    ctx.fillText('EVOLUTION COMPLETE', centerX, 120);

    ctx.font = '700 24px Orbitron, sans-serif';
    ctx.fillStyle = `rgba(255,255,255,${headerAlpha})`;
    ctx.fillText(`YOU ARE NOW ${STAGES[currentStage].formName.toUpperCase()}`, centerX, 160);

    ctx.font = '400 14px Orbitron, sans-serif';
    ctx.fillStyle = `rgba(255,255,255,${0.6 * headerAlpha})`;
    ctx.fillText('Choose a blessing (press 1, 2, or 3)', centerX, 200);

    const cardWidth = 180;
    const cardHeight = 220;
    const cardGap = 20;
    const totalWidth = cardWidth * 3 + cardGap * 2;
    const startX = (CANVAS_SIZE - totalWidth) / 2;
    const baseY = 240;

    blessingChoices.forEach((blessing, i) => {
        const isSelected = i === blessingSelectIndex;

        // Entry animation (staggered slide up)
        const cardDelay = i * 10;
        const cardAnimTime = Math.max(0, animTime - 20 - cardDelay);
        const cardProgress = Math.min(1, cardAnimTime / 25);
        const entryEase = 1 - Math.pow(1 - cardProgress, 3);

        // Selection animation
        let selectProgress = 0;
        let cardAlpha = entryEase;
        let scale = 1;
        let slideOffset = (1 - entryEase) * 80;
        let extraGlow = 0;

        if (isSelecting) {
            selectProgress = Math.min(1, selectAnimTime / 25);
            const selectEase = 1 - Math.pow(1 - selectProgress, 3);

            if (isSelected) {
                scale = 1 + selectEase * 0.25;
                extraGlow = selectEase * 50;
                if (selectAnimTime > 25) {
                    cardAlpha = 1 - (selectAnimTime - 25) / 10;
                }
            } else {
                const fadeSpeed = Math.min(1, selectAnimTime / 10);
                cardAlpha = entryEase * (1 - fadeSpeed);
                slideOffset += selectEase * 100;
            }
        }

        const x = startX + i * (cardWidth + cardGap);
        const y = baseY + slideOffset;
        const color = BLESSING_TYPE_COLORS[blessing.type];

        ctx.globalAlpha = cardAlpha;

        if (scale !== 1) {
            ctx.save();
            const cx = x + cardWidth / 2;
            const cy = y + cardHeight / 2;
            ctx.translate(cx, cy);
            ctx.scale(scale, scale);
            ctx.translate(-cx, -cy);
        }

        if (extraGlow > 0) {
            ctx.shadowColor = color;
            ctx.shadowBlur = extraGlow;
        }

        const bgBrightness = isSelected && isSelecting ? 0.08 + selectProgress * 0.15 : 0.03;
        ctx.fillStyle = `rgba(255,255,255,${bgBrightness})`;
        ctx.strokeStyle = color;
        ctx.lineWidth = isSelected && isSelecting ? 4 : 2;
        ctx.beginPath();
        ctx.roundRect(x, y, cardWidth, cardHeight, 10);
        ctx.fill();
        ctx.stroke();

        if (isSelected && isSelecting && selectProgress > 0) {
            const glowAlpha = selectProgress * 0.3;
            const innerGlow = ctx.createRadialGradient(
                x + cardWidth/2, y + cardHeight/2, 0,
                x + cardWidth/2, y + cardHeight/2, cardWidth * 0.8
            );
            innerGlow.addColorStop(0, `rgba(255,255,255,${glowAlpha})`);
            innerGlow.addColorStop(1, 'transparent');
            ctx.fillStyle = innerGlow;
            ctx.fill();
        }

        ctx.shadowBlur = 0;

        ctx.font = '32px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(blessing.icon, x + cardWidth / 2, y + 50);

        ctx.font = '700 11px Orbitron, sans-serif';
        ctx.fillText(blessing.name.toUpperCase(), x + cardWidth / 2, y + 85);

        ctx.font = '400 11px Crimson Text, serif';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';

        const words = blessing.desc.split(' ');
        let line = '';
        let lineY = y + 115;
        words.forEach(word => {
            const test = line + word + ' ';
            if (ctx.measureText(test).width > cardWidth - 20) {
                ctx.fillText(line, x + cardWidth / 2, lineY);
                line = word + ' ';
                lineY += 16;
            } else {
                line = test;
            }
        });
        ctx.fillText(line, x + cardWidth / 2, lineY);

        ctx.font = '700 14px Orbitron, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(`[${i + 1}]`, x + cardWidth / 2, y + 200);

        if (scale !== 1) {
            ctx.restore();
        }

        ctx.globalAlpha = 1;
    });

    return { shouldApply: false };
}
