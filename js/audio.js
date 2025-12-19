let audioCtx = null;
let muted = false;

export function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

export function setMuted(value) {
    muted = value;
}

export function isMuted() {
    return muted;
}

export function getAudioContext() {
    return audioCtx;
}

export function playSound(type, param = 0) {
    if (!audioCtx || muted) return;

    const now = audioCtx.currentTime;

    switch (type) {
        case 'push':
            playTone(200, 0.05, 'sine', 0.15);
            break;

        case 'bounce':
            // Higher pitch for more sides
            const freq = 150 + param * 30;
            playTone(freq, 0.08, 'triangle', 0.2);
            break;

        case 'absorb':
            // Combo affects pitch
            const comboFreq = 300 + Math.min(param, 10) * 40;
            playTone(comboFreq, 0.1, 'sine', 0.25);
            playTone(comboFreq * 1.5, 0.08, 'sine', 0.15, 0.05);
            break;

        case 'evolve':
            playTone(400, 0.3, 'sine', 0.3);
            playTone(500, 0.3, 'sine', 0.25, 0.1);
            playTone(600, 0.3, 'sine', 0.2, 0.2);
            playTone(800, 0.4, 'sine', 0.3, 0.3);
            break;

        case 'miss':
            playTone(150, 0.2, 'sawtooth', 0.2);
            playTone(100, 0.3, 'sawtooth', 0.15, 0.1);
            break;

        case 'escape':
            playTone(200, 0.15, 'sawtooth', 0.25);
            playTone(150, 0.15, 'sawtooth', 0.2, 0.08);
            playTone(100, 0.2, 'sawtooth', 0.15, 0.16);
            break;

        case 'clutch':
            playTone(500, 0.15, 'sine', 0.3);
            playTone(700, 0.15, 'sine', 0.25, 0.1);
            playTone(600, 0.2, 'sine', 0.2, 0.2);
            break;

        case 'select':
            playTone(400, 0.1, 'sine', 0.2);
            playTone(600, 0.1, 'sine', 0.15, 0.05);
            break;

        case 'start':
            playTone(300, 0.15, 'sine', 0.2);
            playTone(400, 0.15, 'sine', 0.2, 0.1);
            playTone(500, 0.2, 'sine', 0.25, 0.2);
            break;

        case 'defeat':
            playTone(300, 0.3, 'sawtooth', 0.25);
            playTone(200, 0.4, 'sawtooth', 0.2, 0.2);
            playTone(100, 0.5, 'sawtooth', 0.15, 0.4);
            break;

        case 'victory':
            playTone(400, 0.2, 'sine', 0.25);
            playTone(500, 0.2, 'sine', 0.25, 0.15);
            playTone(600, 0.2, 'sine', 0.25, 0.3);
            playTone(800, 0.4, 'sine', 0.3, 0.45);
            break;
    }
}

function playTone(freq, duration, waveType, volume, delay = 0) {
    if (!audioCtx) return;

    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.type = waveType;
    oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);

    gainNode.gain.setValueAtTime(0, audioCtx.currentTime + delay);
    gainNode.gain.linearRampToValueAtTime(volume, audioCtx.currentTime + delay + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + duration);

    oscillator.start(audioCtx.currentTime + delay);
    oscillator.stop(audioCtx.currentTime + delay + duration + 0.01);
}
