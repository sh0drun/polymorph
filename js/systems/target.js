import { STAGES } from '../config.js';
import { hasBlessing } from './blessings.js';

let targetSegment = -1;
let targetTimer = 0;
let targetDuration = 420;

export function getTarget() {
    return { segment: targetSegment, timer: targetTimer, duration: targetDuration };
}

export function spawnTarget(sides, stageIndex) {
    let newSegment;
    do {
        newSegment = Math.floor(Math.random() * sides);
    } while (newSegment === targetSegment && sides > 1);

    targetSegment = newSegment;

    let duration = STAGES[stageIndex].targetDuration;
    if (hasBlessing('Extended Resonance')) duration *= 1.4;
    if (hasBlessing('Reversal')) duration *= 2;

    targetDuration = duration;
    targetTimer = targetDuration;
}

export function updateTarget() {
    if (targetSegment < 0) return { expired: false };

    targetTimer--;

    if (targetTimer <= 0) {
        return { expired: true, segment: targetSegment };
    }
    return { expired: false };
}

export function onTargetHit() {
    const wasLastSecond = targetTimer / targetDuration < 0.2;
    return { lastSecond: wasLastSecond };
}

export function getTargetMidpoint(vertices) {
    if (targetSegment < 0) return null;
    const v1 = vertices[targetSegment];
    const v2 = vertices[(targetSegment + 1) % vertices.length];
    return { x: (v1.x + v2.x) / 2, y: (v1.y + v2.y) / 2 };
}
