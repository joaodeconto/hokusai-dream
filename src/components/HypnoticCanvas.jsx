import React, { useRef, useEffect } from 'react';
import { soundEngine } from '../audio/SoundEngine';

export function HypnoticCanvas({ hue, intensity, speed, surprise }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        let frameId;
        let time = 0;

        // Wave Layers Config
        // Depth: 0 (back) to 1 (front)
        const layers = [
            { depth: 0.2, colorOffset: -20, heightMod: 0.6 },
            { depth: 0.4, colorOffset: -10, heightMod: 0.8 },
            { depth: 0.6, colorOffset: 0, heightMod: 1.0 },
            { depth: 0.8, colorOffset: 10, heightMod: 1.2 },
            { depth: 1.0, colorOffset: 20, heightMod: 1.4 },
        ];

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        window.addEventListener('resize', resize);
        resize();

        // Audio Analysis Data
        const audioData = new Uint8Array(64);

        const drawWave = (layer, t) => {
            const { depth, colorOffset, heightMod } = layer;

            // Base color HSLA
            // Depth affects lightness (Back = Darker/Faded)
            const l = 50 - (1 - depth) * 20;
            const a = 0.3 + depth * 0.7;
            ctx.fillStyle = `hsla(${hue + colorOffset}, 60%, ${l}%, ${a})`;
            ctx.beginPath();

            const w = canvas.width;
            const h = canvas.height;
            const baseH = h * 0.5 + (1 - depth) * 100; // Offset vertical position

            ctx.moveTo(0, h);

            // Wave Construction
            // We iterate x across the screen
            const step = 5; // Resolution
            for (let x = 0; x <= w + step; x += step) {
                // Normalized X
                const nx = x / w;

                // Audio Reactivity (Liquid Effect)
                // Use low freq for big swells, high freq for ripples
                const audioMod = audioData[Math.floor(nx * 10)] / 255.0 * intensity * 50;

                // Hypnotic Wave Formula
                // A mix of Sines traveling at different speeds based on layer depth
                const k = 2 * Math.PI;
                const wave1 = Math.sin(k * (nx * 2 + t * (0.05 + speed * 0.1) * depth));
                const wave2 = Math.sin(k * (nx * 5 - t * 0.02));
                const wave3 = Math.sin(k * (nx * 10 + t * 0.1)) * 0.2; // Ripple

                // Trochoidal approximation for "Claw" tip sharpening: 
                // y = sin(x) + ...
                // We gently add them

                let y = baseH + (wave1 * 50 + wave2 * 30 + wave3 * 10) * heightMod;

                // Apply Audio distortion on y
                y -= audioMod;

                ctx.lineTo(x, y);
            }

            ctx.lineTo(w, h); // Close bottom right
            ctx.lineTo(0, h); // Close bottom left
            ctx.fill();

            // "Foam" or "Claw" detail could be added here as a stroke on top
            // For hypnotic minimal style, let's keep it silhouette-like but add a rim
            ctx.strokeStyle = `hsla(${hue + colorOffset}, 70%, 80%, ${Math.min(1, a)})`;
            ctx.lineWidth = 2 * depth;
            ctx.stroke();
        };

        const render = () => {
            time += 0.1;

            // Get Audio Data
            soundEngine.getAudioData(audioData);

            // Clear with trail for "Liquid" blur? No, simple clear for now.
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Gradient Background
            const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
            grad.addColorStop(0, `hsla(${hue}, 20%, 5%, 1)`); // Deep sky
            grad.addColorStop(1, `hsla(${hue}, 40%, 15%, 1)`); // Deep sea
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Draw Layers Back to Front
            layers.forEach(layer => drawWave(layer, time));

            frameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(frameId);
        };
    }, [hue, intensity, speed, surprise]);

    return (
        <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full block z-0"
        />
    );
}
