import { useRef, useEffect, useState } from 'react';

export const useWaveSimulation = (width, height, params) => {
    const wavesRef = useRef([]);
    const mouseRef = useRef({ x: -1000, y: -1000, down: false });

    // Initialize waves
    useEffect(() => {
        if (!width || !height) return;

        const createWave = (yRatio, amplitude, speed, color, type = 'sine') => {
            const points = [];
            const segmentWidth = 10; // Resolution
            const count = Math.ceil(width / segmentWidth) + 5;

            for (let i = 0; i <= count; i++) {
                points.push({
                    x: i * segmentWidth,
                    y: height * yRatio,
                    baseY: height * yRatio,
                    vy: 0,
                    targetY: height * yRatio,
                    phase: i * 0.1 // Initial phase
                });
            }

            return { points, yRatio, amplitude, speed, color, type, phaseOffset: 0 };
        };

        // Layer 1: Background swell (Dark Indigo)
        const wave1 = createWave(0.85, 30, 0.01, '#1D2951'); // Deep shadow

        // Layer 2: Mid wave (Prussian Blue)
        const wave2 = createWave(0.75, 50, 0.015, '#003366'); // Ocean blue

        // Layer 3: The Great Wave (Complex shape approximation)
        // We'll simulate the "shape" by modulating amplitude across X
        const wave3 = createWave(0.65, 80, 0.02, '#2B4F81');

        wavesRef.current = [wave1, wave2, wave3];

    }, [width, height]);

    // Update loop
    const update = (deltaTime) => {
        wavesRef.current.forEach((wave, waveIndex) => {
            wave.phaseOffset += wave.speed * params.speed * (deltaTime / 16);

            wave.points.forEach((p, i) => {
                // 1. Natural Sine Movement
                // Combine multiple sines for irregularity like the ocean
                const x = p.x;
                let naturalY = p.baseY + Math.sin(i * 0.1 + wave.phaseOffset) * wave.amplitude;

                // Woodblock "Style" modulation: steeper curves?
                // For the "Great Wave" effect, we need a huge crest on the left/center.
                // Let's bias the amplitude based on X position to creating a "swelling" shape
                if (waveIndex === 2) { // The big wave
                    // Peak around x = 30% of screen
                    const peakX = width * 0.3;
                    const dist = Math.abs(x - peakX);
                    const swell = Math.max(0, 1 - dist / (width * 0.5));
                    naturalY -= swell * 150 * params.intensity; // Rise up
                }

                // 2. Mouse Interaction (Force Field)
                const dx = x - mouseRef.current.x;
                const dy = naturalY - mouseRef.current.y;
                const distSq = dx * dx + dy * dy;
                const interactionRadius = 150;

                if (distSq < interactionRadius * interactionRadius) {
                    const force = (1 - Math.sqrt(distSq) / interactionRadius) * 20; // Push strength
                    // Push DOWN if above mouse, UP if below? Or just away?
                    // Water usually ripples away.
                    const angle = Math.atan2(dy, dx);
                    p.vy += Math.sin(angle) * force * 0.5;
                }

                // 3. Spring Physics to return to naturalY
                const tension = 0.05;
                const damping = 0.9 + params.speed * 0.05; // Less damping = more splashy

                const force = (naturalY - p.y) * tension;
                p.vy += force;
                p.vy *= damping;
                p.y += p.vy;

            });
        });

        return wavesRef.current;
    };

    const handleMouseMove = (e) => {
        const rect = e.target.getBoundingClientRect();
        mouseRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            down: mouseRef.current.down
        };
    };

    const handleMouseDown = () => {
        mouseRef.current.down = true;
        // Splash effect logic could go here or be derived in update
    };

    const handleMouseUp = () => {
        mouseRef.current.down = false;
    };

    return { update, handleMouseMove, handleMouseDown, handleMouseUp };
};
