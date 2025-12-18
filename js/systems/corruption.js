import { CORRUPTION, STAGES } from '../config.js';
import { hasBlessing } from './blessings.js';

let corruption = 0;
let wasInClutch = false;
let clutchSaves = 0;
let secondWindUsed = false;

export function getCorruption() {
    return { value: corruption, clutchSaves, secondWindUsed };
}

export function getMaxCorruption() {
    return hasBlessing('Glass Cannon') ? 50 : 100;
}

export function resetCorruption() {
    corruption = 0;
    wasInClutch = false;
    clutchSaves = 0;
    secondWindUsed = false;
}

export function addCorruption(amount) {
    const max = getMaxCorruption();
    corruption = Math.min(max, corruption + amount);

    // Second Wind check
    if (corruption >= max && hasBlessing('Second Wind') && !secondWindUsed) {
        secondWindUsed = true;
        corruption = 50;
        clutchSaves++;
        return { dead: false, secondWind: true };
    }

    return { dead: corruption >= max, secondWind: false };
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

export function updatePassiveCorruption(stageIndex) {
    let rate = STAGES[stageIndex].corruptionRate;

    // Blessing modifiers
    if (hasBlessing('Thick Skin')) rate *= 0.7;
    if (hasBlessing('Void Hunger')) rate *= 1.5;

    const max = getMaxCorruption();
    corruption = Math.min(max, corruption + rate);

    // Second Wind check
    if (corruption >= max && hasBlessing('Second Wind') && !secondWindUsed) {
        secondWindUsed = true;
        corruption = 50;
        clutchSaves++;
        return { dead: false, secondWind: true };
    }

    return { dead: corruption >= max, secondWind: false };
}
