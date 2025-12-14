export class SoundEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.analyser = null;
        this.noiseNode = null;
        this.droneOscillators = [];
        this.isInitialized = false;

        // Parameters
        this.volume = 0.5;
        this.tone = 0.5; // Filter cutoff
        this.surprise = 0.0;
    }

    async init() {
        if (this.isInitialized) return;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();

        // Master Gain
        this.masterGain = this.ctx.createGain();
        this.masterGain.connect(this.ctx.destination);

        // Analyser for Visuals
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 64; // Low res for broad liquid movement
        this.masterGain.connect(this.analyser);

        // Create Noise
        await this.setupNoise();
        // Create Drones
        this.setupDrones();

        this.isInitialized = true;
        this.updateParams();
    }

    async setupNoise() {
        const bufferSize = 2 * this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);

        // Pink Noise generation
        let b0, b1, b2, b3, b4, b5, b6;
        b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
            output[i] *= 0.11; // compensate for gain
            b6 = white * 0.115926;
        }

        this.noiseNode = this.ctx.createBufferSource();
        this.noiseNode.buffer = buffer;
        this.noiseNode.loop = true;

        // Filter for noise tone
        this.noiseFilter = this.ctx.createBiquadFilter();
        this.noiseFilter.type = 'lowpass';

        this.noiseNode.connect(this.noiseFilter);
        this.noiseFilter.connect(this.masterGain);

        this.noiseNode.start();
    }

    setupDrones() {
        // A chord of low sine waves for "hypnotic" depth
        const freqs = [55, 110, 165]; // Frequencies (A1, A2, E3 approx)

        freqs.forEach(f => {
            const osc = this.ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = f;

            const gain = this.ctx.createGain();
            gain.gain.value = 0.05; // Very subtle

            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start();

            this.droneOscillators.push({ osc, gain });
        });
    }

    setParams({ volume, intensity, surprise }) {
        if (!this.isInitialized) return;

        // Smooth transition
        const now = this.ctx.currentTime;

        // Volume Control
        this.masterGain.gain.setTargetAtTime(Math.max(0, volume), now, 0.1);

        // Intensity controls Filter Cutoff (Darker <-> Brighter)
        const minFreq = 100;
        const maxFreq = 2000;
        const targetFreq = minFreq + (maxFreq - minFreq) * intensity;
        this.noiseFilter.frequency.setTargetAtTime(targetFreq, now, 0.2);

        // Surprise Factor (Random swells)
        // We export this for the logic loop to handle later or implemented here if needed.
        this.surprise = surprise;
    }

    // Call this frame-by-frame for stats
    getAudioData(dataArray) {
        if (this.analyser) {
            this.analyser.getByteFrequencyData(dataArray);
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }
}

export const soundEngine = new SoundEngine();
