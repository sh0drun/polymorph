import { POLYGON_RADIUS } from '../config.js';

let polygonRotation = 0;

export function getPolygonRotation() {
    return polygonRotation;
}

export function setPolygonRotation(value) {
    polygonRotation = value;
}

export function addPolygonRotation(delta) {
    polygonRotation += delta;
}

export function getPolygonRadius(currentStage) {
    // Shrinking polygon: 5% smaller each stage
    const shrinkFactor = 1 - (currentStage * 0.05);
    return POLYGON_RADIUS * shrinkFactor;
}

export function getPolygonVertices(centerX, centerY, sides, currentStage) {
    const vertices = [];
    const angleOffset = -Math.PI / 2 + polygonRotation;
    const radius = getPolygonRadius(currentStage);

    for (let i = 0; i < sides; i++) {
        const angle = angleOffset + (i * 2 * Math.PI / sides);
        vertices.push({
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle)
        });
    }
    return vertices;
}

export function getTargetMidpoint(vertices, targetSegment) {
    if (targetSegment < 0) return null;
    const v1 = vertices[targetSegment];
    const v2 = vertices[(targetSegment + 1) % vertices.length];
    return { x: (v1.x + v2.x) / 2, y: (v1.y + v2.y) / 2 };
}
