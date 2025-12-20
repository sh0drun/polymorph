import { STAGES } from '../config.js';
import { hasBlessing } from './blessings.js';

let targetSegment = -1;
let targetTimer = 0;
let targetDuration = 420;
let requiredHits = 1;  // Multi-target: hits needed
let currentHits = 0;   // Multi-target: hits done

export function getTarget() {
    return { segment: targetSegment, timer: targetTimer, duration: targetDuration, requiredHits, currentHits };
}

// Get required hits for stage (stages 6+ need multiple hits)
function getRequiredHits(stageIndex) {
    if (stageIndex >= 7) return 3;  // Stage 8 (Decagon): 3 hits
    if (stageIndex >= 6) return 2;  // Stage 7 (Nonagon): 2 hits
    return 1;
}

export function spawnTarget(sides, stageIndex, keepHits = false) {
    let newSegment;
    do {
        newSegment = Math.floor(Math.random() * sides);
    } while (newSegment === targetSegment && sides > 1);

    targetSegment = newSegment;

    // Multi-target: set required hits for this stage
    if (!keepHits) {
        requiredHits = getRequiredHits(stageIndex);
        currentHits = 0;
    }

    let duration = STAGES[stageIndex].targetDuration;
    if (hasBlessing('Extended Resonance')) duration *= 1.4;
    if (hasBlessing('Reversal')) duration *= 2;

    // Multi-target gets more time
    if (requiredHits > 1) duration *= (1 + requiredHits * 0.3);

    targetDuration = duration;
    targetTimer = targetDuration;
}

// Called when target is hit - returns true if all hits complete
export function registerTargetHit() {
    currentHits++;
    return currentHits >= requiredHits;
}

export function updateTarget(deltaTime = 1) {
    if (targetSegment < 0) return { expired: false };

    targetTimer -= deltaTime;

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
