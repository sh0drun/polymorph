import { CANVAS_SIZE, COLORS, POLYGON_RADIUS, BALL, CORRUPTION, STAGES, BLESSINGS } from './config.js';
import { createBall, updateBall, drawBall } from './entities/ball.js';
import { createParticles, createRipple, createBurstParticles, updateParticles, drawParticles, resetParticles } from './entities/particles.js';
import { checkBallCollision } from './physics.js';
import { getTarget, spawnTarget, updateTarget, registerTargetHit } from './systems/target.js';
import { getCorruption, resetCorruption, addCorruption, reduceCorruption, updatePassiveCorruption, getCorruptionFloor } from './systems/corruption.js';
import { getEssence, resetEssence, resetStageEssence, addEssence, calculateHitReward, updateCombo, breakCombo } from './systems/essence.js';
import { getActiveBlessings, resetBlessings, hasBlessing, addBlessing, getRandomBlessingChoices, setUnlockedBlessings, unlockBlessing } from './systems/blessings.js';
import { getScreenShake, triggerScreenShake, updateScreenShake, triggerFlash, updateFlash, drawFlash, resetEffects, initStars, drawStars, drawVignette, drawCenterGlow, addFloatingText, updateFloatingTexts, drawFloatingTexts, drawCorruptionPulse, triggerComboPulse, getComboPulse, updateComboPulse } from './rendering/effects.js';
import { initAudio, playSound, setMuted, isMuted, getAudioContext } from './audio.js';
import { initMusic, startMusic, stopMusic, updateMusic, pulseMusic, setMusicMuted, getBassLevel } from './music.js';
import { loadSave, getSaveData, endRunSave, getMuted, setMuted as saveMuted, getFragments, isBlessingUnlocked, unlockBlessing as saveUnlockBlessing } from './systems/save.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

const centerX = CANVAS_SIZE / 2;
const centerY = CANVAS_SIZE / 2;

let sides = 3;
let currentStage = 0;
let balls = [];
let pushCooldown = 0;
let time = 0;
let gameState = 'start'; // start, unlock, playing, blessing, victory, defeat
let unlockScrollY = 0;
let blessingChoices = [];
let blessingAnimStart = 0; // Animation timer for blessing screen
let blessingSelectIndex = -1; // Which blessing was selected (-1 = none)
let blessingSelectTime = 0; // When selection happened
let fragmentsEarnedThisRun = 0;

// Blessing-related state
let polygonRotation = 0;
let momentumMultiplier = 1;
let echoCounter = 0;

function resetGame() {
    sides = 3;
    currentStage = 0;
    balls = [createBall(centerX, centerY)];
    pushCooldown = 0;
    time = 0;
    polygonRotation = 0;
    momentumMultiplier = 1;
    echoCounter = 0;
    blessingChoices = [];
    fragmentsEarnedThisRun = 0;

    resetCorruption();
    resetEssence();
    resetBlessings();
    resetParticles();
    resetEffects();
    spawnTarget(sides, currentStage);
}

function startGame() {
    initAudio();
    initMusic(getAudioContext());
    if (!isMuted()) {
        startMusic();
    }
    playSound('start');
    resetGame();
    gameState = 'playing';
}

function getPolygonRadius() {
    // Shrinking polygon: 5% smaller each stage
    const shrinkFactor = 1 - (currentStage * 0.05);
    return POLYGON_RADIUS * shrinkFactor;
}

function getPolygonVertices() {
    const vertices = [];
    const angleOffset = -Math.PI / 2 + polygonRotation;
    const radius = getPolygonRadius();

    for (let i = 0; i < sides; i++) {
        const angle = angleOffset + (i * 2 * Math.PI / sides);
        vertices.push({
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle)
        });
    }
    return vertices;
}

function getTargetMidpoint() {
    const target = getTarget();
    if (target.segment < 0) return null;
    const vertices = getPolygonVertices();
    const v1 = vertices[target.segment];
    const v2 = vertices[(target.segment + 1) % vertices.length];
    return { x: (v1.x + v2.x) / 2, y: (v1.y + v2.y) / 2 };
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
    const { essence, stageEssence, combo } = getEssence();
    const { value: corruption } = getCorruption();
    const target = getTarget();
    const stage = STAGES[currentStage];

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
    const blessings = getActiveBlessings();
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

    // Corruption floor indicator (red zone you can't heal past)
    const floor = getCorruptionFloor(currentStage);
    if (floor > 0) {
        ctx.fillStyle = 'rgba(255, 50, 50, 0.3)';
        ctx.fillRect(barX, 38, (floor / 100) * barWidth, 6);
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
    ctx.fillText(isMuted() ? '🔇' : '🔊', muteX, muteY);
    drawHUD.muteBounds = { x: muteX - 15, y: muteY - 20, w: 30, h: 30 };
}

function drawBlessingChoice() {
    ctx.fillStyle = 'rgba(3,3,10,0.95)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const animTime = time - blessingAnimStart;
    const isSelecting = blessingSelectIndex >= 0;
    const selectAnimTime = isSelecting ? time - blessingSelectTime : 0;

    // Check if selection animation is complete
    if (isSelecting && selectAnimTime > 35) {
        applySelectedBlessing();
        return;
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
                // Selected card: scale up big, glow bright
                scale = 1 + selectEase * 0.25;
                extraGlow = selectEase * 50;
                // Fade out near end
                if (selectAnimTime > 25) {
                    cardAlpha = 1 - (selectAnimTime - 25) / 10;
                }
            } else {
                // Non-selected cards: fade out fast and slide down
                const fadeSpeed = Math.min(1, selectAnimTime / 10);
                cardAlpha = entryEase * (1 - fadeSpeed);
                slideOffset += selectEase * 100;
            }
        }

        const baseX = startX + i * (cardWidth + cardGap);
        const x = baseX;
        const y = baseY + slideOffset;

        const typeColors = {
            comfort: COLORS.target,
            power: COLORS.primary,
            weird: COLORS.secondary
        };
        const color = typeColors[blessing.type];

        ctx.globalAlpha = cardAlpha;

        // Apply scale transform for selected card
        if (scale !== 1) {
            ctx.save();
            const cx = x + cardWidth / 2;
            const cy = y + cardHeight / 2;
            ctx.translate(cx, cy);
            ctx.scale(scale, scale);
            ctx.translate(-cx, -cy);
        }

        // Extra glow for selected card
        if (extraGlow > 0) {
            ctx.shadowColor = color;
            ctx.shadowBlur = extraGlow;
        }

        // Card background - flash bright on selection
        const bgBrightness = isSelected && isSelecting
            ? 0.08 + selectProgress * 0.15
            : 0.03;
        ctx.fillStyle = `rgba(255,255,255,${bgBrightness})`;
        ctx.strokeStyle = color;
        ctx.lineWidth = isSelected && isSelecting ? 4 : 2;
        ctx.beginPath();
        ctx.roundRect(x, y, cardWidth, cardHeight, 10);
        ctx.fill();
        ctx.stroke();

        // Add inner glow for selected card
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

        // Word wrap description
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
}

function drawStartScreen() {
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
    const save = getSaveData();
    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = COLORS.secondary;
    ctx.fillText(`◇ ${save.fragments} VOID FRAGMENTS`, centerX, 250);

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
    ctx.fillText(isMuted() ? '🔇' : '🔊', muteX, muteY);
    drawStartScreen.muteBounds = { x: muteX - 15, y: muteY - 20, w: 30, h: 30 };

    // Store button bounds for click detection
    drawStartScreen.btnBounds = { x: btnX, y: btnY, w: btnWidth, h: btnHeight };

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

    drawStartScreen.shopBounds = { x: btnX, y: shopBtnY, w: btnWidth, h: btnHeight };
}

function drawUnlockScreen() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStars(ctx, time);

    ctx.textAlign = 'center';
    ctx.font = '700 24px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('BLESSINGS', centerX, 40);

    // Fragments display
    const fragments = getFragments();
    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = COLORS.secondary;
    ctx.fillText(`◇ ${fragments} VOID FRAGMENTS`, centerX, 65);

    // Group blessings by type
    const typeOrder = ['comfort', 'power', 'weird'];
    const typeLabels = { comfort: 'COMFORT', power: 'POWER', weird: 'WEIRD' };
    const typeColors = {
        comfort: COLORS.target,
        power: COLORS.primary,
        weird: COLORS.secondary
    };

    const cardWidth = 210;
    const cardHeight = 80;
    const cols = 3;
    const gap = 10;
    const totalWidth = cols * cardWidth + (cols - 1) * gap;
    const startX = (CANVAS_SIZE - totalWidth) / 2;
    let currentY = 95;

    drawUnlockScreen.cardBounds = [];

    typeOrder.forEach(type => {
        const typeBlessings = BLESSINGS.filter(b => b.type === type);
        const color = typeColors[type];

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
                drawUnlockScreen.cardBounds.push({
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
    drawUnlockScreen.backBounds = { x: backX - 10, y: backY - 20, w: 80, h: 30 };
}

function drawEndScreen(victory) {
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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
    ctx.fillText(`◇ +${fragmentsEarnedThisRun} FRAGMENTS`, centerX, centerY);

    const { essence, maxCombo } = getEssence();
    const { clutchSaves } = getCorruption();

    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`ESSENCE: ${essence}`, centerX, centerY + 40);
    ctx.fillText(`MAX COMBO: ${maxCombo}×`, centerX, centerY + 65);
    ctx.fillText(`CLUTCH SAVES: ${clutchSaves}`, centerX, centerY + 90);

    // Play Again button
    const btnWidth = 180;
    const btnHeight = 45;
    const btnX = centerX - btnWidth / 2;
    const btnY = centerY + 125;

    const color = victory ? COLORS.target : COLORS.primary;
    ctx.fillStyle = `rgba(255,255,255,0.05)`;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnWidth, btnHeight, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 14px Orbitron, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText('MAIN MENU', centerX, btnY + 28);

    // Store button bounds
    drawEndScreen.btnBounds = { x: btnX, y: btnY, w: btnWidth, h: btnHeight };
}

function handleDefeat() {
    gameState = 'defeat';
    stopMusic();
    playSound('defeat');
    const { essence, maxCombo } = getEssence();
    const { clutchSaves } = getCorruption();
    fragmentsEarnedThisRun = endRunSave(essence, currentStage, clutchSaves, maxCombo, false);
}

function evolve() {
    if (currentStage >= STAGES.length - 1) {
        gameState = 'victory';
        stopMusic();
        createBurstParticles(centerX, centerY, 50, COLORS.target);
        triggerScreenShake(15);
        triggerFlash(COLORS.target);
        playSound('victory');
        const { essence, maxCombo } = getEssence();
        const { clutchSaves } = getCorruption();
        fragmentsEarnedThisRun = endRunSave(essence, currentStage, clutchSaves, maxCombo, true);
        console.log('VICTORY!');
        return;
    }

    currentStage++;
    sides = STAGES[currentStage].sides;
    resetStageEssence();
    reduceCorruption(CORRUPTION.evolutionHeal);

    // Evolution effects
    createBurstParticles(centerX, centerY, 35, COLORS.target);
    triggerScreenShake(10);
    triggerFlash(COLORS.target);
    playSound('evolve');

    blessingChoices = getRandomBlessingChoices(3);
    if (blessingChoices.length > 0) {
        gameState = 'blessing';
        blessingAnimStart = time;
    }

    spawnTarget(sides, currentStage);
    console.log(`EVOLVED to ${STAGES[currentStage].formName}!`);
}

function selectBlessing(index) {
    if (index < 0 || index >= blessingChoices.length) return;
    if (blessingSelectIndex >= 0) return; // Already selecting

    blessingSelectIndex = index;
    blessingSelectTime = time;
    playSound('select');
}

function applySelectedBlessing() {
    if (blessingSelectIndex < 0) return;

    const blessing = blessingChoices[blessingSelectIndex];
    addBlessing(blessing);
    console.log(`Selected: ${blessing.name}`);

    // Twin Essence: add second ball
    if (blessing.name === 'Twin Essence' && balls.length === 1) {
        balls.push(createBall(centerX + 20, centerY));
    }

    blessingChoices = [];
    blessingSelectIndex = -1;
    gameState = 'playing';
}

function isInBounds(x, y, bounds) {
    return bounds && x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h;
}

function toggleMute() {
    const newMuted = !isMuted();
    setMuted(newMuted);
    setMusicMuted(newMuted);
    saveMuted(newMuted);
    // Start music if unmuting during gameplay
    if (!newMuted && gameState === 'playing') {
        startMusic();
    }
}

function handleInput(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    // Start screen
    if (gameState === 'start') {
        if (isInBounds(x, y, drawStartScreen.muteBounds)) {
            toggleMute();
            return;
        }
        if (isInBounds(x, y, drawStartScreen.btnBounds)) {
            startGame();
            return;
        }
        if (isInBounds(x, y, drawStartScreen.shopBounds)) {
            gameState = 'unlock';
            return;
        }
        return;
    }

    // Unlock screen
    if (gameState === 'unlock') {
        if (isInBounds(x, y, drawUnlockScreen.backBounds)) {
            gameState = 'start';
            return;
        }
        // Check blessing card clicks
        if (drawUnlockScreen.cardBounds) {
            for (const card of drawUnlockScreen.cardBounds) {
                if (isInBounds(x, y, card) && card.canAfford) {
                    if (saveUnlockBlessing(card.blessing.id, card.blessing.cost)) {
                        unlockBlessing(card.blessing.id);
                        playSound('select');
                    }
                    return;
                }
            }
        }
        return;
    }

    // End screen - return to main menu
    if (gameState === 'victory' || gameState === 'defeat') {
        if (isInBounds(x, y, drawEndScreen.btnBounds)) {
            gameState = 'start';
        }
        return;
    }

    // Handle blessing selection by click
    if (gameState === 'blessing') {
        const cardWidth = 180;
        const cardGap = 20;
        const totalWidth = cardWidth * 3 + cardGap * 2;
        const startX = (CANVAS_SIZE - totalWidth) / 2;
        const cardY = 240;
        const cardHeight = 220;

        for (let i = 0; i < blessingChoices.length; i++) {
            const cardX = startX + i * (cardWidth + cardGap);
            if (x >= cardX && x <= cardX + cardWidth && y >= cardY && y <= cardY + cardHeight) {
                selectBlessing(i);
                return;
            }
        }
        return;
    }

    // Check mute button during gameplay
    if (isInBounds(x, y, drawHUD.muteBounds)) {
        toggleMute();
        return;
    }

    if (pushCooldown > 0 || gameState !== 'playing') return;

    balls.forEach(ball => {
        let dx = x - ball.x;
        let dy = y - ball.y;

        // Reversal blessing: push away from cursor
        if (hasBlessing('Reversal')) {
            dx = -dx;
            dy = -dy;
        }

        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            ball.vx += (dx / dist) * BALL.pushStrength;
            ball.vy += (dy / dist) * BALL.pushStrength;

            const maxSpeed = BALL.maxSpeed * (hasBlessing('Momentum') ? momentumMultiplier : 1);
            const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
            if (speed > maxSpeed) {
                ball.vx = (ball.vx / speed) * maxSpeed;
                ball.vy = (ball.vy / speed) * maxSpeed;
            }
        }
    });

    playSound('push');
    pushCooldown = BALL.pushCooldown;
}

function handleKeyPress(e) {
    if (gameState === 'blessing') {
        if (e.key === '1') selectBlessing(0);
        else if (e.key === '2') selectBlessing(1);
        else if (e.key === '3') selectBlessing(2);
    }
}

function checkBallEscape() {
    balls.forEach((ball, idx) => {
        const dx = ball.x - centerX;
        const dy = ball.y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > getPolygonRadius() + 35) {
            const escapeAmount = hasBlessing('Twin Essence') ? 20 : CORRUPTION.ballEscape;
            const result = addCorruption(escapeAmount, true); // isMiss = true for penalty escalation
            breakCombo();
            playSound('escape');

            if (result.secondWind) {
                playSound('clutch');
                console.log('SECOND WIND!');
            }

            // Reset ball
            ball.x = centerX + idx * 20;
            ball.y = centerY;
            ball.vx = (Math.random() - 0.5) * 2 + 1;
            ball.vy = (Math.random() - 0.5) * 2 + 1;
            ball.trail = [];
        }
    });
}

function update() {
    time++; // Always increment for animations

    if (gameState !== 'playing') return;

    if (pushCooldown > 0) pushCooldown--;

    // Chaos Geometry: rotate polygon
    if (hasBlessing('Chaos Geometry')) {
        polygonRotation += 0.003;
    }

    // Momentum: accelerate over time
    if (hasBlessing('Momentum')) {
        momentumMultiplier += 0.0008;
    }

    // Passive corruption
    const corruptionResult = updatePassiveCorruption(currentStage);
    if (corruptionResult.dead) {
        handleDefeat();
        return;
    }
    if (corruptionResult.secondWind) {
        console.log('SECOND WIND!');
    }

    // Update music based on game state
    const { value: corruptionValue } = getCorruption();
    updateMusic(corruptionValue, currentStage);

    // Update balls
    const vertices = getPolygonVertices();
    const target = getTarget();
    const targetMid = getTargetMidpoint();

    balls.forEach(ball => {
        // Void Magnet: drift toward target
        if (hasBlessing('Void Magnet') && targetMid) {
            const dx = targetMid.x - ball.x;
            const dy = targetMid.y - ball.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                ball.vx += (dx / dist) * 0.03;
                ball.vy += (dy / dist) * 0.03;
            }
        }

        // Momentum: use increased speed
        if (hasBlessing('Momentum')) {
            ball.maxSpeed = BALL.maxSpeed * momentumMultiplier;
        }

        // Ball acceleration: 10% faster each stage
        const stageSpeedMultiplier = 1 + (currentStage * 0.1);
        updateBall(ball, centerX, centerY, stageSpeedMultiplier);
    });

    checkBallEscape();
    updateCombo(currentStage);  // Combo pressure: faster decay in later stages
    updateParticles();
    updateFloatingTexts();
    updateComboPulse();
    updateScreenShake();
    updateFlash();

    // Check collisions for each ball
    balls.forEach(ball => {
        const collision = checkBallCollision(ball, vertices, centerX, centerY, target.segment);

        if (collision.hit) {
            const isTargetHit = collision.segment === target.segment;

            // Visual effects for all hits
            createParticles(collision.x, collision.y, isTargetHit ? 18 : 6, isTargetHit ? COLORS.target : COLORS.primary);
            createRipple(collision.x, collision.y, isTargetHit ? COLORS.target : COLORS.primary);
            triggerScreenShake(isTargetHit ? 5 : 2);

            if (isTargetHit) {
                echoCounter++;
                triggerFlash(COLORS.target);
                playSound('absorb', getEssence().combo);
                pulseMusic();

                // Reset momentum on target hit
                if (hasBlessing('Momentum')) {
                    momentumMultiplier = 1;
                }

                const { gained, healAmount, combo, lastSecond, isCritical } = calculateHitReward(
                    currentStage, target.timer, target.duration
                );
                addEssence(gained);
                const { clutchSave } = reduceCorruption(healAmount, currentStage);  // Corruption floor per stage

                // Floating score popup
                addFloatingText(collision.x, collision.y - 10, `+${gained}`, COLORS.target, 16);
                if (combo > 1) {
                    addFloatingText(collision.x, collision.y - 30, `×${combo}`, COLORS.primary, 12);
                    triggerComboPulse();
                }
                if (lastSecond) {
                    addFloatingText(collision.x, collision.y - 50, 'LAST SECOND!', COLORS.warning, 11);
                }
                if (isCritical) {
                    addFloatingText(collision.x, collision.y - 50, 'CRIT!', COLORS.primary, 14);
                }
                if (clutchSave) {
                    addEssence(500);
                    addFloatingText(centerX, centerY - 80, 'CLUTCH +500!', COLORS.danger, 18);
                    playSound('clutch');
                }

                // Echo Strike: every 3rd hit triggers adjacent segment bonus
                if (hasBlessing('Echo Strike') && echoCounter >= 3) {
                    echoCounter = 0;
                    const bonusEssence = Math.floor(gained * 0.3);
                    addEssence(bonusEssence);
                    addFloatingText(collision.x + 30, collision.y, `ECHO +${bonusEssence}`, COLORS.secondary, 12);
                }

                // Multi-target: check if all required hits completed
                const allHitsComplete = registerTargetHit();

                // Check evolution
                const { stageEssence } = getEssence();
                if (stageEssence >= STAGES[currentStage].targetEssence) {
                    evolve();
                    return;
                }

                if (allHitsComplete) {
                    // All hits done - spawn fresh target
                    spawnTarget(sides, currentStage);
                } else {
                    // More hits needed - move target but keep timer
                    spawnTarget(sides, currentStage, true);  // keepHits = true
                    const { requiredHits, currentHits } = getTarget();
                    addFloatingText(collision.x, collision.y - 70, `${currentHits}/${requiredHits}`, COLORS.secondary, 12);
                }
            } else {
                // Wrong edge penalty
                addCorruption(CORRUPTION.wrongEdge);

                // Healing Aura: any wall hit heals (offsets penalty)
                if (hasBlessing('Healing Aura')) {
                    reduceCorruption(1 + CORRUPTION.wrongEdge);
                }
                playSound('bounce', sides);
            }
        }
    });

    const targetResult = updateTarget();
    if (targetResult.expired) {
        const result = addCorruption(CORRUPTION.targetMiss, true);  // isMiss = true for penalty escalation
        breakCombo();
        playSound('miss');

        // Show miss feedback at target location with escalating penalty info
        const targetMid = getTargetMidpoint();
        if (targetMid) {
            const penaltyText = result.penaltyAmount > CORRUPTION.targetMiss
                ? `MISS -${result.penaltyAmount}%`
                : 'MISS';
            addFloatingText(targetMid.x, targetMid.y, penaltyText, COLORS.danger, 14);
        }
        if (result.secondWind) {
            playSound('clutch');
            addFloatingText(centerX, centerY, 'SECOND WIND!', COLORS.target, 20);
        }
        if (result.dead) {
            handleDefeat();
            return;
        }
        spawnTarget(sides, currentStage);
    }
}

function draw() {
    const shake = getScreenShake();
    const { value: corruption } = getCorruption();
    const corruptionLevel = corruption / 100;

    ctx.save();
    ctx.translate(shake.x, shake.y);

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(-10, -10, canvas.width + 20, canvas.height + 20);

    // Background stars (always visible)
    drawStars(ctx, time);

    if (gameState === 'start') {
        drawStartScreen();
    } else if (gameState === 'unlock') {
        drawUnlockScreen();
    } else {
        // Center glow (behind polygon)
        const bassLevel = getBassLevel();
        drawCenterGlow(ctx, centerX, centerY, POLYGON_RADIUS * 1.2, corruptionLevel, bassLevel);

        drawPolygon();
        drawParticles(ctx);
        balls.forEach(ball => drawBall(ctx, ball));
        drawFloatingTexts(ctx);
        drawFlash(ctx, canvas.width, canvas.height, centerX, centerY);

        // Vignette (on top of gameplay)
        drawVignette(ctx, canvas.width, canvas.height, centerX, centerY, corruptionLevel);

        // Corruption danger pulse when > 80%
        drawCorruptionPulse(ctx, canvas.width, canvas.height, corruptionLevel, time);

        if (gameState === 'blessing') {
            drawBlessingChoice();
        } else if (gameState === 'victory' || gameState === 'defeat') {
            drawEndScreen(gameState === 'victory');
        } else {
            drawHUD();
        }
    }

    ctx.restore();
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
document.addEventListener('keydown', handleKeyPress);

// Initialize
function init() {
    loadSave();
    const save = getSaveData();
    setUnlockedBlessings(save.unlocked);
    setMuted(getMuted());
    initStars(CANVAS_SIZE, CANVAS_SIZE);
    console.log('POLYMORPH - Click BEGIN to start');
    gameLoop();
}

init();
