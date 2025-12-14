import React, { useRef, useEffect, useState } from 'react';
import { useWaveSimulation } from '../hooks/useWaveSimulation';
import paperTexture from '../assets/refs/ref_5.png';

export const WaveCanvas = ({ hue, intensity, speed, surprise, onParamChange, onFeedback, onStartAudio }) => {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const mouseRef = useRef({ startX: 0, startY: 0, activeZone: null });

    const { update, handleMouseMove: waveMouseMove, handleMouseDown: waveMouseDown, handleMouseUp: waveMouseUp } = useWaveSimulation(
        dimensions.width,
        dimensions.height,
        { hue, intensity, speed, surprise }
    );

    // Resize handler
    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.clientWidth,
                    height: containerRef.current.clientHeight
                });
            }
        };
        window.addEventListener('resize', handleResize);
        handleResize();
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Texture Loading
    const [pattern, setPattern] = useState(null);
    useEffect(() => {
        const img = new Image();
        img.src = paperTexture;
        img.onload = () => {
            // Can't create pattern without context, will do in render or here if we access canvas
            // Just store image or handle in render
            setPattern(img);
        };
    }, []);


    // Input Handling (Merged Logic)
    const format = (key, val) => {
        switch (key) {
            case 'hue': return `${Math.round(val)}°`;
            case 'intensity': return `${Math.round(val * 100)}%`;
            case 'speed': return `${Math.round(val * 100)}%`;
            case 'surprise': return `${Math.round(val * 100)}%`;
            default: return val;
        }
    };

    const handleInputStart = (x, y) => {
        onStartAudio?.();
        mouseRef.current.startX = x;
        mouseRef.current.startY = y;

        // Determine Zone
        const w = dimensions.width;
        const h = dimensions.height;
        const threshold = 100;

        let zone = null;
        if (y < threshold) zone = 'top';
        else if (y > h - threshold) zone = 'bottom';
        else if (x < threshold) zone = 'left';
        else if (x > w - threshold) zone = 'right';

        mouseRef.current.activeZone = zone;

        if (!zone) {
            // Wave Interaction
            waveMouseDown();
        }
    };

    const handleInputMove = (x, y) => {
        const { startX, startY, activeZone } = mouseRef.current;

        if (activeZone) {
            // Param Logic
            const dX = x - startX;
            const dY = y - startY;
            const delta = (activeZone === 'top' || activeZone === 'bottom') ? dX : dY;

            let key, change;
            const sensitivity = 0.005;

            if (activeZone === 'top') { key = 'hue'; change = delta * 0.5; }
            else if (activeZone === 'bottom') { key = 'surprise'; change = delta * sensitivity; }
            else if (activeZone === 'left') { key = 'speed'; change = -delta * sensitivity; }
            else if (activeZone === 'right') { key = 'intensity'; change = -delta * sensitivity; }

            if (key && onParamChange) {
                onParamChange(prev => {
                    let newVal = prev[key] + change;
                    if (key === 'hue') newVal = (newVal + 360) % 360;
                    else newVal = Math.max(0, Math.min(1, newVal));

                    // Feedback
                    onFeedback(activeZone, { label: key, value: format(key, newVal) });

                    return { ...prev, [key]: newVal };
                });
                // Reset start for incremental updates
                mouseRef.current.startX = x;
                mouseRef.current.startY = y;
            }

        } else {
            // Wave Interaction or Center Hover
            // We need to construct a synthetic event or pass coords
            waveMouseMove({
                target: canvasRef.current,
                clientX: x + containerRef.current.getBoundingClientRect().left, // Approx correction if needed, or just pass x/y to hook if refactoring
                // The hook expects { clientX, clientY } relative to viewport? 
                // Hook uses e.target.getBoundingClientRect().
                // So we should pass the raw event or mimic it.
                // Let's pass a structured object if we are calling manually, OR just pass the native event if this is triggered by native listener.
                // It IS triggered by native listener below.
            });

            // If we are passing native event object to `waveMouseMove` in the JSX `onMouseMove`, it works.
            // BUT we are intercepting here.
        }
    };

    const handleInputEnd = () => {
        mouseRef.current.activeZone = null;
        onFeedback(null, null); // Clear feedback
        waveMouseUp();
    };

    // Unified Listeners
    const onMouseDown = (e) => handleInputStart(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
    const onMouseMove = (e) => {
        if (e.buttons > 0 && mouseRef.current.activeZone) {
            handleInputMove(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
        } else {
            // Pass through for "Hover" force field effect
            waveMouseMove(e);
        }
    };
    const onMouseUp = handleInputEnd;
    const onMouseLeave = handleInputEnd;


    // Animation Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !dimensions.width) return;

        const ctx = canvas.getContext('2d');

        // Create pattern once
        let texturePattern = null;
        if (pattern) {
            texturePattern = ctx.createPattern(pattern, 'repeat');
        }

        let animationFrameId;
        let lastTime = 0;

        const render = (time) => {
            const deltaTime = time - lastTime;
            lastTime = time;

            // 1. Clear & Background
            ctx.fillStyle = '#F2F0E6';
            ctx.fillRect(0, 0, dimensions.width, dimensions.height);

            // 2. Draw Mt Fuji
            ctx.save();
            // Adjust Fuji Color based on Hue slightly
            // Default Fuji Red #A63737 is Hue ~360/0.
            // If Global Hue is ~200 (Blue), let's keep Fuji Red for contrast? 
            // User asked to adjust "Visuals" hue. 
            // Let's shift Fuji hue by (hue - 200) * 0.5 to keep it grounded but responsive.
            const fujiHue = (0 + (hue - 200) * 0.2 + 360) % 360;
            ctx.fillStyle = `hsl(${fujiHue}, 55%, 43%)`;

            const fujiX = dimensions.width * 0.5;
            const fujiY = dimensions.height * 0.65;

            ctx.beginPath();
            ctx.moveTo(fujiX, fujiY - dimensions.height * 0.25);
            ctx.quadraticCurveTo(fujiX - dimensions.width * 0.2, fujiY, fujiX - dimensions.width * 0.4, dimensions.height);
            ctx.lineTo(fujiX + dimensions.width * 0.4, dimensions.height);
            ctx.fill();

            // Snow
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.moveTo(fujiX, fujiY - dimensions.height * 0.25);
            ctx.lineTo(fujiX + 40, fujiY - dimensions.height * 0.18);
            ctx.lineTo(fujiX, fujiY - dimensions.height * 0.20);
            ctx.lineTo(fujiX - 40, fujiY - dimensions.height * 0.18);
            ctx.fill();
            ctx.restore();

            // 3. Draw Waves
            const waves = update(deltaTime);

            waves.forEach((wave, index) => {
                ctx.beginPath();
                ctx.moveTo(0, dimensions.height);

                wave.points.forEach((p, i) => {
                    if (i === 0) ctx.lineTo(p.x, p.y);
                    else {
                        const prev = wave.points[i - 1];
                        const cx = (prev.x + p.x) / 2;
                        const cy = (prev.y + p.y) / 2;
                        ctx.quadraticCurveTo(prev.x, prev.y, cx, cy);
                    }
                });

                ctx.lineTo(dimensions.width, wave.points[wave.points.length - 1].y);
                ctx.lineTo(dimensions.width, dimensions.height);
                ctx.closePath();

                // Color
                let baseL = 20;
                if (index === 0) baseL = 20; // Deep
                else if (index === 1) baseL = 30; // Mid
                else baseL = 40; // Main

                // Gradient
                const gradient = ctx.createLinearGradient(0, 0, 0, dimensions.height);
                gradient.addColorStop(0, `hsl(${hue}, 60%, ${baseL}%)`);
                gradient.addColorStop(1, `hsl(${hue}, 70%, ${Math.max(0, baseL - 15)}%)`);

                ctx.fillStyle = gradient;
                ctx.fill();

                // Outline
                ctx.strokeStyle = `hsl(${hue}, 80%, 10%)`; // Dark outline
                ctx.lineWidth = Math.max(1, 3 * intensity); // Pulse line width
                ctx.stroke();

                // Foam (Index 2)
                if (index === 2) {
                    ctx.save();
                    ctx.fillStyle = '#F9FBFD';
                    wave.points.forEach((p, i) => {
                        // Peak detection
                        if (i > 1 && i < wave.points.length - 2) {
                            if (p.y < p.baseY - 15 && p.y < wave.points[i - 1].y && p.y < wave.points[i + 1].y) {
                                // Foam Claws
                                // Scale foam by Intensity
                                const size = 10 * intensity + 5;
                                ctx.beginPath();
                                ctx.arc(p.x, p.y + 5, size, 0, Math.PI * 2);
                                ctx.arc(p.x + size, p.y + size, size * 0.7, 0, Math.PI * 2);
                                ctx.arc(p.x - size, p.y + size, size * 0.7, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        }
                    });
                    ctx.restore();
                }
            });

            // 4. Overlay Texture
            if (texturePattern) {
                ctx.save();
                ctx.globalCompositeOperation = 'multiply';
                ctx.fillStyle = texturePattern;
                ctx.fillRect(0, 0, dimensions.width, dimensions.height);
                ctx.restore();
            }

            animationFrameId = requestAnimationFrame(render);
        };

        render(0);
        return () => cancelAnimationFrame(animationFrameId);
    }, [dimensions, update, hue, pattern]);

    return (
        <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-pointer select-none">
            <canvas
                ref={canvasRef}
                width={dimensions.width}
                height={dimensions.height}
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
                onMouseLeave={onMouseLeave}
                className="block w-full h-full"
            />
        </div>
    );
};
