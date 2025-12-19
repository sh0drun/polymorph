export const CANVAS_SIZE = 700;
export const POLYGON_RADIUS = 260;

export const COLORS = {
    primary: '#ff6b9d',
    secondary: '#c44fff',
    tertiary: '#6b8bff',
    target: '#6bffb4',
    warning: '#ffb86b',
    danger: '#ff6b6b',
    corruption: '#ff3366',
    bg: '#03030a'
};

// Stage progression: Triangle(3) -> Decagon(10)
// Rebalanced: smoother difficulty curve for late game
export const STAGES = [
    { name: 'AWAKENING', sides: 3, formName: 'Triangle', targetEssence: 350, targetDuration: 420, corruptionRate: 0.018 },
    { name: 'STABILITY', sides: 4, formName: 'Square', targetEssence: 700, targetDuration: 400, corruptionRate: 0.02 },
    { name: 'HARMONY', sides: 5, formName: 'Pentagon', targetEssence: 1100, targetDuration: 380, corruptionRate: 0.022 },
    { name: 'BALANCE', sides: 6, formName: 'Hexagon', targetEssence: 1600, targetDuration: 370, corruptionRate: 0.022 },
    { name: 'MYSTERY', sides: 7, formName: 'Heptagon', targetEssence: 2200, targetDuration: 360, corruptionRate: 0.024 },
    { name: 'POWER', sides: 8, formName: 'Octagon', targetEssence: 2900, targetDuration: 350, corruptionRate: 0.025 },
    { name: 'COMPLETION', sides: 9, formName: 'Nonagon', targetEssence: 3700, targetDuration: 340, corruptionRate: 0.027 },
    { name: 'TRANSCENDENCE', sides: 10, formName: 'Decagon', targetEssence: 4500, targetDuration: 330, corruptionRate: 0.028 }
];

// Blessings: comfort (helper), power (risk/reward), weird (rule changers)
export const BLESSINGS = [
    { id: 0, name: 'Void Magnet', icon: '🧲', type: 'comfort', desc: 'Ball drifts gently toward active target', unlocked: true },
    { id: 1, name: 'Extended Resonance', icon: '⏳', type: 'comfort', desc: 'Targets last 40% longer', unlocked: true },
    { id: 2, name: 'Thick Skin', icon: '🛡️', type: 'comfort', desc: 'Passive corruption rate reduced by 30%', unlocked: true },
    { id: 3, name: 'Second Wind', icon: '💨', type: 'comfort', desc: 'Survive 100% corruption once per run (reset to 50%)', unlocked: false, cost: 50 },
    { id: 4, name: 'Healing Aura', icon: '✨', type: 'comfort', desc: 'Any wall hit reduces corruption by 1%', unlocked: false, cost: 75 },
    { id: 5, name: 'Glass Cannon', icon: '💎', type: 'power', desc: 'Max corruption = 50%, but essence 2.5x', unlocked: true },
    { id: 6, name: 'Void Hunger', icon: '🔥', type: 'power', desc: 'Corruption +50% faster, but combo healing 2x', unlocked: true },
    { id: 7, name: 'Momentum', icon: '⚡', type: 'power', desc: 'Ball accelerates over time. Resets on target hit.', unlocked: false, cost: 60 },
    { id: 8, name: 'Critical Resonance', icon: '🎯', type: 'power', desc: '25% chance: hits heal 3x and give 2x essence', unlocked: false, cost: 80 },
    { id: 9, name: 'Desperation', icon: '😈', type: 'power', desc: 'Below 50% corruption: -20% essence. Above: +50%', unlocked: true },
    { id: 10, name: 'Time Fracture', icon: '🕐', type: 'weird', desc: 'Time slows to 40% when ball is near target', unlocked: true },
    { id: 11, name: 'Echo Strike', icon: '📢', type: 'weird', desc: 'Every 3rd hit auto-hits an adjacent segment', unlocked: true },
    { id: 12, name: 'Chaos Geometry', icon: '🌀', type: 'weird', desc: 'Polygon slowly rotates. Targets worth 2x.', unlocked: false, cost: 100 },
    { id: 13, name: 'Twin Essence', icon: '👥', type: 'weird', desc: 'Two balls. Either escaping adds +20% corruption.', unlocked: false, cost: 120 },
    { id: 14, name: 'Reversal', icon: '🔄', type: 'weird', desc: 'Click pushes ball AWAY from cursor. Targets last 2x.', unlocked: false, cost: 90 }
];

export const BALL = {
    radius: 15,
    baseSpeed: 2.2,
    maxSpeed: 7,
    friction: 0.997,
    pushStrength: 1.8,
    pushCooldown: 6,
    trailLength: 12,
    gravity: 0.01
};

export const CORRUPTION = {
    targetMiss: 15,
    ballEscape: 12,
    baseHeal: 5,
    comboHealBonus: 2,
    evolutionHeal: 20,
    clutchThresholdHigh: 90,
    clutchThresholdLow: 70
};

export const COMBO = {
    maxMultiplier: 12,
    decayTime: 180 // frames (~3 sec at 60fps)
};
