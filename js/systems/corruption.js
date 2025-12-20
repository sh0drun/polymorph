import { CORRUPTION, STAGES } from '../config.js';
import { hasBlessing } from './blessings.js';

let corruption = 0;
let wasInClutch = false;
let clutchSaves = 0;
let secondWindUsed = false;
let missStreak = 0; // Penalty escalation

// Corruption floor per stage (can't heal below this)
const CORRUPTION_FLOOR = [0, 0, 5, 10, 15, 20, 25, 30];

export function getCorruption() {
    return { value: corruption, clutchSaves, secondWindUsed, missStreak };
}

export function getCorruptionFloor(stageIndex) {
    return CORRUPTION_FLOOR[stageIndex] || 30;
}

export function getMaxCorruption() {
    return hasBlessing('Glass Cannon') ? 50 : 100;
}

export function resetCorruption() {
    corruption = 0;
    wasInClutch = false;
    clutchSaves = 0;
    secondWindUsed = false;
    missStreak = 0;
}

export function addCorruption(amount, isMiss = false) {
    // Penalty escalation: each miss adds +2% to penalty
    let finalAmount = amount;
    if (isMiss) {
        finalAmount += missStreak * 2;
        missStreak++;
    }

    const max = getMaxCorruption();
    corruption = Math.min(max, corruption + finalAmount);

    // Second Wind check
    if (corruption >= max && hasBlessing('Second Wind') && !secondWindUsed) {
        secondWindUsed = true;
        corruption = 50;
        clutchSaves++;
        return { dead: false, secondWind: true, penaltyAmount: finalAmount };
    }

    return { dead: corruption >= max, secondWind: false, penaltyAmount: finalAmount };
}

export function resetMissStreak() {
    missStreak = 0;
}

export function reduceCorruption(amount, stageIndex = 0) {
    const oldCorruption = corruption;
    const floor = getCorruptionFloor(stageIndex);
    corruption = Math.max(floor, corruption - amount);

    // Reset miss streak on successful hit
    missStreak = 0;

    // Clutch save: drop from 90%+ to below 70%
    if (oldCorruption >= CORRUPTION.clutchThresholdHigh &&
        corruption < CORRUPTION.clutchThresholdLow && !wasInClutch) {
        wasInClutch = true;
        clutchSaves++;
        return { clutchSave: true };
    }

    if (corruption < 80) wasInClutch = false;
    return { clutchSave: false };
}

export function updatePassiveCorruption(stageIndex, deltaTime = 1) {
    let rate = STAGES[stageIndex].corruptionRate;

    // Blessing modifiers
    if (hasBlessing('Thick Skin')) rate *= 0.7;
    if (hasBlessing('Void Hunger')) rate *= 1.5;

    const max = getMaxCorruption();
    corruption = Math.min(max, corruption + rate * deltaTime);

    // Second Wind check
    if (corruption >= max && hasBlessing('Second Wind') && !secondWindUsed) {
        secondWindUsed = true;
        corruption = 50;
        clutchSaves++;
        return { dead: false, secondWind: true };
    }

    return { dead: corruption >= max, secondWind: false };
}
