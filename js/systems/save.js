import { BLESSINGS } from '../config.js';

const SAVE_KEY = 'polymorphSave';

// Default starting unlocks (IDs of blessings without cost)
const DEFAULT_UNLOCKS = BLESSINGS.filter(b => b.unlocked).map(b => b.id);

let saveData = {
    fragments: 0,
    unlocked: [...DEFAULT_UNLOCKS],
    totalRuns: 0,
    bestEssence: 0,
    muted: false
};

export function loadSave() {
    try {
        const saved = localStorage.getItem(SAVE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            saveData = { ...saveData, ...parsed };
        }
    } catch (e) {
        console.log('No save data found');
    }
}

export function saveSave() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch (e) {
        console.log('Failed to save');
    }
}

export function getSaveData() {
    return { ...saveData };
}

export function getFragments() {
    return saveData.fragments;
}

export function isBlessingUnlocked(blessingId) {
    return saveData.unlocked.includes(blessingId);
}

export function unlockBlessing(blessingId, cost) {
    if (saveData.fragments >= cost && !saveData.unlocked.includes(blessingId)) {
        saveData.fragments -= cost;
        saveData.unlocked.push(blessingId);
        saveSave();
        return true;
    }
    return false;
}

export function calculateFragmentsEarned(essence, stageIndex, clutchSaves, maxCombo, isVictory) {
    let fragments = Math.floor(essence / 100);
    fragments += stageIndex * 5;
    fragments += clutchSaves * 10;
    fragments += Math.floor(maxCombo / 2);
    if (isVictory) fragments += 50;
    return fragments;
}

export function endRunSave(essence, stageIndex, clutchSaves, maxCombo, isVictory) {
    const fragmentsEarned = calculateFragmentsEarned(essence, stageIndex, clutchSaves, maxCombo, isVictory);
    saveData.fragments += fragmentsEarned;
    saveData.totalRuns++;
    if (essence > saveData.bestEssence) {
        saveData.bestEssence = essence;
    }
    saveSave();
    return fragmentsEarned;
}

export function getMuted() {
    return saveData.muted;
}

export function setMuted(value) {
    saveData.muted = value;
    saveSave();
}

export function getStats() {
    return {
        totalRuns: saveData.totalRuns,
        bestEssence: saveData.bestEssence,
        totalFragments: saveData.fragments
    };
}

export function resetSave() {
    saveData = {
        fragments: 0,
        unlocked: [...DEFAULT_UNLOCKS],
        totalRuns: 0,
        bestEssence: 0,
        muted: false
    };
    saveSave();
}
