import { CANVAS_SIZE, COLORS, POLYGON_RADIUS } from './config.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

const centerX = CANVAS_SIZE / 2;
const centerY = CANVAS_SIZE / 2;

let sides = 3; // Start as triangle

function getPolygonVertices() {
    const vertices = [];
    const angleOffset = -Math.PI / 2; // Start from top

    for (let i = 0; i < sides; i++) {
        const angle = angleOffset + (i * 2 * Math.PI / sides);
        vertices.push({
            x: centerX + POLYGON_RADIUS * Math.cos(angle),
            y: centerY + POLYGON_RADIUS * Math.sin(angle)
        });
    }
    return vertices;
}

function drawPolygon() {
    const vertices = getPolygonVertices();

    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (let i = 1; i < vertices.length; i++) {
        ctx.lineTo(vertices[i].x, vertices[i].y);
    }
    ctx.closePath();

    ctx.strokeStyle = COLORS.secondary;
    ctx.lineWidth = 2;
    ctx.shadowColor = COLORS.primary;
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw vertices
    vertices.forEach(v => {
        ctx.beginPath();
        ctx.arc(v.x, v.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
    });
}

function draw() {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawPolygon();
}

function gameLoop() {
    draw();
    requestAnimationFrame(gameLoop);
}

// Test: click to change sides
canvas.addEventListener('click', () => {
    sides = sides >= 10 ? 3 : sides + 1;
    console.log(`Sides: ${sides}`);
});

console.log('POLYMORPH loaded - click to change polygon sides');
gameLoop();
