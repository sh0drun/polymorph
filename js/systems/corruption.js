import { CORRUPTION, STAGES } from '../config.js';

let corruption = 0;
let wasInClutch = false;
let clutchSaves = 0;

export function getCorruption() {
    return { value: corruption, clutchSaves };
}

export function resetCorruption() {
    corruption = 0;
    wasInClutch = false;
    clutchSaves = 0;
}

export function addCorruption(amount, maxCorruption = 100) {
    corruption = Math.min(maxCorruption, corruption + amount);
    return corruption >= maxCorruption;
}

export function reduceCorruption(amount) {
    const oldCorruption = corruption;
    corruption = Math.max(0, corruption - amount);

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

export function updatePassiveCorruption(stageIndex, maxCorruption = 100) {
    const rate = STAGES[stageIndex].corruptionRate;
    corruption = Math.min(maxCorruption, corruption + rate);
    return corruption >= maxCorruption;
}
