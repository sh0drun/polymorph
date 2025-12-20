import { CANVAS_SIZE, COLORS, POLYGON_RADIUS, BALL, CORRUPTION, STAGES, BLESSINGS } from './config.js';
import { createBall, updateBall, drawBall } from './entities/ball.js';
import { getPolygonRadius, getPolygonVertices, getTargetMidpoint, setPolygonRotation, addPolygonRotation } from './entities/polygon.js';
import { isInBounds, getCanvasCoords } from './input.js';
import { createParticles, createRipple, createBurstParticles, updateParticles, drawParticles, resetParticles } from './entities/particles.js';
import { checkBallCollision } from './physics.js';
import { getTarget, spawnTarget, updateTarget, registerTargetHit } from './systems/target.js';
import { getCorruption, resetCorruption, addCorruption, reduceCorruption, updatePassiveCorruption, getCorruptionFloor } from './systems/corruption.js';
import { getEssence, resetEssence, resetStageEssence, addEssence, calculateHitReward, updateCombo, breakCombo } from './systems/essence.js';
import { getActiveBlessings, resetBlessings, hasBlessing, addBlessing, getRandomBlessingChoices, setUnlockedBlessings, unlockBlessing } from './systems/blessings.js';
import { getScreenShake, triggerScreenShake, updateScreenShake, triggerFlash, updateFlash, drawFlash, resetEffects, initStars, drawStars, drawVignette, drawCenterGlow, addFloatingText, updateFloatingTexts, drawFloatingTexts, drawCorruptionPulse, triggerComboPulse, getComboPulse, updateComboPulse } from './rendering/effects.js';
import { drawPolygon, drawHUD } from './rendering/hud.js';
import { drawStartScreen, drawUnlockScreen, drawEndScreen, drawBlessingChoice } from './rendering/screens.js';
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
let lastTime = 0;
let deltaTime = 1; // Normalized to 60 FPS (1 = normal speed)
let gameState = 'start'; // start, unlock, playing, blessing, victory, defeat
let unlockScrollY = 0;
let blessingChoices = [];
let blessingAnimStart = 0; // Animation timer for blessing screen
let blessingSelectIndex = -1; // Which blessing was selected (-1 = none)
let blessingSelectTime = 0; // When selection happened
let fragmentsEarnedThisRun = 0;

// Blessing-related state
let momentumMultiplier = 1;
let echoCounter = 0;

// Screen bounds for click detection
let screenBounds = {};

function resetGame() {
    sides = 3;
    currentStage = 0;
    balls = [createBall(centerX, centerY)];
    pushCooldown = 0;
    time = 0;
    setPolygonRotation(0);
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
    const { x, y } = getCanvasCoords(canvas, clientX, clientY);

    // Start screen
    if (gameState === 'start') {
        if (isInBounds(x, y, screenBounds.muteBounds)) {
            toggleMute();
            return;
        }
        if (isInBounds(x, y, screenBounds.btnBounds)) {
            startGame();
            return;
        }
        if (isInBounds(x, y, screenBounds.shopBounds)) {
            gameState = 'unlock';
            return;
        }
        return;
    }

    // Unlock screen
    if (gameState === 'unlock') {
        if (isInBounds(x, y, screenBounds.backBounds)) {
            gameState = 'start';
            return;
        }
        // Check blessing card clicks
        if (screenBounds.cardBounds) {
            for (const card of screenBounds.cardBounds) {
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
        if (isInBounds(x, y, screenBounds.btnBounds)) {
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
    if (isInBounds(x, y, screenBounds.muteBounds)) {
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

        if (dist > getPolygonRadius(currentStage) + 35) {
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
    time += deltaTime; // Increment based on frame time for consistent animations

    if (gameState !== 'playing') return;

    if (pushCooldown > 0) pushCooldown -= deltaTime;

    // Chaos Geometry: rotate polygon
    if (hasBlessing('Chaos Geometry')) {
        addPolygonRotation(0.003 * deltaTime);
    }

    // Momentum: accelerate over time
    if (hasBlessing('Momentum')) {
        momentumMultiplier += 0.0008 * deltaTime;
    }

    // Passive corruption
    const corruptionResult = updatePassiveCorruption(currentStage, deltaTime);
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
    const vertices = getPolygonVertices(centerX, centerY, sides, currentStage);
    const target = getTarget();
    const targetMid = getTargetMidpoint(vertices, target.segment);

    balls.forEach(ball => {
        // Void Magnet: drift toward target
        if (hasBlessing('Void Magnet') && targetMid) {
            const dx = targetMid.x - ball.x;
            const dy = targetMid.y - ball.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                ball.vx += (dx / dist) * 0.03 * deltaTime;
                ball.vy += (dy / dist) * 0.03 * deltaTime;
            }
        }

        // Momentum: use increased speed
        if (hasBlessing('Momentum')) {
            ball.maxSpeed = BALL.maxSpeed * momentumMultiplier;
        }

        // Ball acceleration: 10% faster each stage
        const stageSpeedMultiplier = 1 + (currentStage * 0.1);
        updateBall(ball, centerX, centerY, stageSpeedMultiplier, deltaTime);
    });

    checkBallEscape();
    updateCombo(currentStage, deltaTime);  // Combo pressure: faster decay in later stages
    updateParticles(deltaTime);
    updateFloatingTexts(deltaTime);
    updateComboPulse(deltaTime);
    updateScreenShake(deltaTime);
    updateFlash(deltaTime);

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

    const targetResult = updateTarget(deltaTime);
    if (targetResult.expired) {
        const result = addCorruption(CORRUPTION.targetMiss, true);  // isMiss = true for penalty escalation
        breakCombo();
        playSound('miss');

        // Show miss feedback at target location with escalating penalty info
        const targetMid = getTargetMidpoint(vertices, target.segment);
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
        screenBounds = drawStartScreen(ctx, {
            centerX, centerY, time,
            saveData: getSaveData(),
            isMuted: isMuted()
        });
    } else if (gameState === 'unlock') {
        screenBounds = drawUnlockScreen(ctx, {
            centerX, time,
            fragments: getFragments(),
            isBlessingUnlocked
        });
    } else {
        // Center glow (behind polygon)
        const bassLevel = getBassLevel();
        drawCenterGlow(ctx, centerX, centerY, POLYGON_RADIUS * 1.2, corruptionLevel, bassLevel);

        const vertices = getPolygonVertices(centerX, centerY, sides, currentStage);
        const target = getTarget();
        drawPolygon(ctx, vertices, target, corruption, time);
        drawParticles(ctx);
        balls.forEach(ball => drawBall(ctx, ball));
        drawFloatingTexts(ctx);
        drawFlash(ctx, canvas.width, canvas.height, centerX, centerY);

        // Vignette (on top of gameplay)
        drawVignette(ctx, canvas.width, canvas.height, centerX, centerY, corruptionLevel);

        // Corruption danger pulse when > 80%
        drawCorruptionPulse(ctx, canvas.width, canvas.height, corruptionLevel, time);

        if (gameState === 'blessing') {
            const result = drawBlessingChoice(ctx, {
                centerX, time, currentStage, blessingChoices,
                blessingAnimStart, blessingSelectIndex, blessingSelectTime
            });
            if (result.shouldApply) {
                applySelectedBlessing();
            }
        } else if (gameState === 'victory' || gameState === 'defeat') {
            const { essence, maxCombo } = getEssence();
            const { clutchSaves } = getCorruption();
            screenBounds = drawEndScreen(ctx, {
                centerX, centerY,
                victory: gameState === 'victory',
                fragmentsEarned: fragmentsEarnedThisRun,
                essence, maxCombo, clutchSaves
            });
        } else {
            const { essence, stageEssence, combo } = getEssence();
            screenBounds = drawHUD(ctx, {
                essence, stageEssence, combo, corruption, target,
                stage: STAGES[currentStage], currentStage,
                blessings: getActiveBlessings(),
                corruptionFloor: getCorruptionFloor(currentStage),
                centerX, isMuted: isMuted()
            });
        }
    }

    ctx.restore();
}

function gameLoop(currentTime) {
    // Handle first frame (no timestamp yet)
    if (!currentTime) {
        requestAnimationFrame(gameLoop);
        return;
    }

    // Calculate delta time normalized to 60 FPS (deltaTime = 1 at 60fps)
    if (lastTime === 0) lastTime = currentTime;
    const elapsed = currentTime - lastTime;
    deltaTime = elapsed / (1000 / 60); // 1.0 at 60fps, 2.0 at 30fps, 0.5 at 120fps

    // Clamp deltaTime to prevent huge jumps (e.g., when tab is backgrounded)
    deltaTime = Math.min(deltaTime, 3);

    lastTime = currentTime;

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
