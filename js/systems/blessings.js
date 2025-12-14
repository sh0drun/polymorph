import { BLESSINGS } from '../config.js';

let activeBlessings = [];
let unlockedBlessings = BLESSINGS.filter(b => b.unlocked).map(b => b.id);

export function getActiveBlessings() {
    return activeBlessings;
}

export function resetBlessings() {
    activeBlessings = [];
}

export function hasBlessing(name) {
    return activeBlessings.some(b => b.name === name);
}

export function addBlessing(blessing) {
    activeBlessings.push(blessing);
}

export function getRandomBlessingChoices(count = 3) {
    const available = BLESSINGS.filter(b =>
        unlockedBlessings.includes(b.id) &&
        !activeBlessings.some(a => a.id === b.id)
    );

    const shuffled = available.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}

export function unlockBlessing(id) {
    if (!unlockedBlessings.includes(id)) {
        unlockedBlessings.push(id);
    }
}

export function getUnlockedBlessings() {
    return unlockedBlessings;
}

export function setUnlockedBlessings(ids) {
    unlockedBlessings = ids;
}
