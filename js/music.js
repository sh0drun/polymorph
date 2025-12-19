let audioCtx = null;
let musicEnabled = false;
let musicMuted = false;
let gainNode = null;
let audioElement = null;
let sourceNode = null;
let analyser = null;
let frequencyData = null;

const MUSIC_FILE = './sound/to_unknown_location_remake.ogg';
const BASE_VOLUME = 0.15; // Low volume since file is loud

export function initMusic(ctx) {
    audioCtx = ctx;
}

export function startMusic() {
    if (!audioCtx || musicEnabled) return;

    // Create audio element
    audioElement = new Audio(MUSIC_FILE);
    audioElement.loop = true;

    // Connect through Web Audio for volume control
    sourceNode = audioCtx.createMediaElementSource(audioElement);
    gainNode = audioCtx.createGain();
    gainNode.gain.value = musicMuted ? 0 : BASE_VOLUME;

    // Create analyser for FFT
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    frequencyData = new Uint8Array(analyser.frequencyBinCount);

    sourceNode.connect(analyser);
    analyser.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    audioElement.play().catch(e => console.log('Music autoplay blocked'));
    musicEnabled = true;
}

export function stopMusic() {
    if (!musicEnabled || !audioElement) return;

    // Fade out
    if (gainNode && audioCtx) {
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1);
    }

    setTimeout(() => {
        if (audioElement) {
            audioElement.pause();
            audioElement = null;
        }
        sourceNode = null;
        gainNode = null;
        musicEnabled = false;
    }, 1000);
}

export function updateMusic(corruption, stage) {
    if (!musicEnabled || !gainNode || !audioCtx || musicMuted) return;

    // Subtle volume changes based on corruption
    const intensity = BASE_VOLUME + (corruption / 100) * 0.05;
    gainNode.gain.linearRampToValueAtTime(intensity, audioCtx.currentTime + 0.5);
}

export function pulseMusic() {
    // Brief volume swell on hits
    if (!musicEnabled || !gainNode || !audioCtx || musicMuted) return;

    const now = audioCtx.currentTime;
    const current = gainNode.gain.value;
    gainNode.gain.linearRampToValueAtTime(current * 1.2, now + 0.05);
    gainNode.gain.linearRampToValueAtTime(current, now + 0.2);
}

export function isMusicEnabled() {
    return musicEnabled;
}

export function setMusicMuted(muted) {
    musicMuted = muted;
    if (gainNode && audioCtx) {
        gainNode.gain.linearRampToValueAtTime(muted ? 0 : BASE_VOLUME, audioCtx.currentTime + 0.3);
    }
}

export function getFrequencyData() {
    if (!analyser || !frequencyData) return null;
    analyser.getByteFrequencyData(frequencyData);
    return frequencyData;
}

export function getBassLevel() {
    if (!analyser || !frequencyData) return 0;
    analyser.getByteFrequencyData(frequencyData);
    // Average of low frequency bins (bass)
    let sum = 0;
    const bassRange = 8;
    for (let i = 0; i < bassRange; i++) {
        sum += frequencyData[i];
    }
    return (sum / bassRange) / 255;
}
