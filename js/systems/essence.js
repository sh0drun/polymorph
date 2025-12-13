import { COMBO, CORRUPTION } from '../config.js';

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

    const gained = Math.floor((baseEssence + timeBonus) * multiplier);

    // Healing from combo
    const healAmount = CORRUPTION.baseHeal + combo * CORRUPTION.comboHealBonus;

    return { gained, healAmount, combo, lastSecond };
}

export function updateCombo() {
    if (comboTimer > 0) {
        comboTimer--;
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
