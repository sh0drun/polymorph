import { COMBO, CORRUPTION } from '../config.js';
import { hasBlessing } from './blessings.js';
import { getCorruption } from './corruption.js';

let essence = 0;
let stageEssence = 0;
let combo = 0;
let maxCombo = 0;
let comboTimer = 0;

export function getEssence() {
    return { essence, stageEssence, combo, maxCombo };
}

export function resetEssence() {
    essence = 0;
    stageEssence = 0;
    combo = 0;
    maxCombo = 0;
    comboTimer = 0;
}

export function resetStageEssence() {
    stageEssence = 0;
}

export function addEssence(amount) {
    essence += amount;
    stageEssence += amount;
}

export function calculateHitReward(stageIndex, targetTimer, targetDuration) {
    combo++;
    comboTimer = COMBO.decayTime;
    if (combo > maxCombo) maxCombo = combo;

    let baseEssence = 40 + stageIndex * 12;
    let multiplier = Math.min(combo, COMBO.maxMultiplier);
    let timeBonus = Math.floor((targetTimer / targetDuration) * 30);

    // Last second bonus
    const urgency = 1 - (targetTimer / targetDuration);
    const lastSecond = urgency > 0.8;
    if (lastSecond) timeBonus += 50;

    // Blessing modifiers for essence
    if (hasBlessing('Glass Cannon')) baseEssence *= 2.5;
    if (hasBlessing('Chaos Geometry')) baseEssence *= 2;
    if (hasBlessing('Desperation')) {
        const { value: corruption } = getCorruption();
        baseEssence *= corruption > 50 ? 1.5 : 0.8;
    }

    // Critical Resonance
    let isCritical = false;
    if (hasBlessing('Critical Resonance') && Math.random() < 0.25) {
        isCritical = true;
        baseEssence *= 2;
    }

    const gained = Math.floor((baseEssence + timeBonus) * multiplier);

    // Healing from combo
    let healAmount = CORRUPTION.baseHeal + combo * CORRUPTION.comboHealBonus;
    if (hasBlessing('Void Hunger')) healAmount *= 2;
    if (isCritical) healAmount *= 3;

    return { gained, healAmount, combo, lastSecond, isCritical };
}

export function updateCombo(stageIndex = 0, deltaTime = 1) {
    if (comboTimer > 0) {
        // Combo pressure: decay faster in later stages (1x at stage 0, up to 2x at stage 7)
        const decayRate = 1 + (stageIndex * 0.15);
        comboTimer -= decayRate * deltaTime;
        if (comboTimer <= 0 && combo > 0) {
            combo = 0;
            return true; // combo broke
        }
    }
    return false;
}

export function breakCombo() {
    combo = 0;
    comboTimer = 0;
}
