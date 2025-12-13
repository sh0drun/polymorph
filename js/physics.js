export function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) return { x: ax, y: ay };

    let t = ((px - ax) * dx + (py - ay) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
    return { x: ax + t * dx, y: ay + t * dy };
}

export function checkBallCollision(ball, vertices, centerX, centerY, targetSegment = -1) {
    let collisions = [];

    // Find all collisions
    for (let i = 0; i < vertices.length; i++) {
        const v1 = vertices[i];
        const v2 = vertices[(i + 1) % vertices.length];
        const closest = closestPointOnSegment(ball.x, ball.y, v1.x, v1.y, v2.x, v2.y);

        const dx = ball.x - closest.x;
        const dy = ball.y - closest.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < ball.radius && dist > 0) {
            let nx = -(v2.y - v1.y);
            let ny = v2.x - v1.x;
            const nLen = Math.sqrt(nx * nx + ny * ny);
            nx /= nLen;
            ny /= nLen;

            const toCenterX = centerX - closest.x;
            const toCenterY = centerY - closest.y;
            if (nx * toCenterX + ny * toCenterY < 0) {
                nx = -nx;
                ny = -ny;
            }

            const velDotNormal = ball.vx * nx + ball.vy * ny;
            if (velDotNormal < 0) {
                collisions.push({
                    segment: i,
                    dist,
                    closest,
                    nx, ny,
                    velDotNormal
                });
            }
        }
    }

    if (collisions.length === 0) return { hit: false };

    // Prioritize target segment, otherwise use closest
    let chosen = collisions.find(c => c.segment === targetSegment) ||
                 collisions.reduce((a, b) => a.dist < b.dist ? a : b);

    // Apply bounce
    ball.vx = (ball.vx - 2 * chosen.velDotNormal * chosen.nx) * 0.98;
    ball.vy = (ball.vy - 2 * chosen.velDotNormal * chosen.ny) * 0.98;

    const overlap = ball.radius - chosen.dist;
    ball.x += chosen.nx * (overlap + 1);
    ball.y += chosen.ny * (overlap + 1);

    return { hit: true, segment: chosen.segment, x: chosen.closest.x, y: chosen.closest.y };
}
