import React, { useState, useEffect, useRef } from 'react';
import { Settings, Volume2, Wind, Zap } from 'lucide-react';

export function TouchOverlay({ params, onParamChange, onStartAudio }) {
    const [activeZone, setActiveZone] = useState(null); // 'top', 'bottom', 'left', 'right'
    const [feedback, setFeedback] = useState({ label: '', value: '' });
    const [hasStartingOverlay, setHasStartingOverlay] = useState(true);
    const timeoutRef = useRef(null);

    // Helper to format values
    const format = (key, val) => {
        switch (key) {
            case 'hue': return `${Math.round(val)}°`;
            case 'intensity': return `${Math.round(val * 100)}%`;
            case 'speed': return `${Math.round(val * 100)}%`;
            case 'surprise': return `${Math.round(val * 100)}%`;
            default: return val;
        }
    };

    const handleInteraction = (zone, delta) => {
        setActiveZone(zone);
        setHasStartingOverlay(false); // Dismiss start prompt on first interaction

        // Map zone to param
        let key, change;
        const sensitivity = 0.01;

        if (zone === 'top') {
            key = 'hue';
            change = delta * 2; // Hue moves faster
        } else if (zone === 'bottom') {
            key = 'surprise';
            change = delta * sensitivity;
        } else if (zone === 'left') {
            key = 'speed';
            change = -delta * sensitivity; // Up is positive for speed? Or drag up to increase? 
            // Standard slider: Up (negative delta Y means move up) -> Increase.
            // Delta here: let's assume raw pixel diff.
        } else if (zone === 'right') {
            key = 'intensity';
            change = -delta * sensitivity; // Up -> Increase
        }

        if (!key) return;

        onParamChange(prev => {
            let newVal = prev[key] + change;

            // Clamping
            if (key === 'hue') newVal = (newVal + 360) % 360;
            else newVal = Math.max(0, Math.min(1, newVal));

            setFeedback({
                label: key.charAt(0).toUpperCase() + key.slice(1),
                value: format(key, newVal)
            });

            return { ...prev, [key]: newVal };
        });

        // Clear feedback after delay
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setActiveZone(null), 1000);
    };

    // Touch Handlers
    const touchStart = useRef({ x: 0, y: 0 });

    const onTouchStart = (e) => {
        touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        onStartAudio(); // Ensure audio context starts
    };

    const onTouchMove = (e) => {
        const x = e.touches[0].clientX;
        const y = e.touches[0].clientY;
        const startX = touchStart.current.x;
        const startY = touchStart.current.y;
        const w = window.innerWidth;
        const h = window.innerHeight;

        // Determine edge zone if not set, or continue existing
        // We update reference to allow continuous sliding

        const dX = x - startX;
        const dY = y - startY;

        // Simple Edge Detection logic for zones
        // We treat the whole screen as 4 triangles or just check start pos?
        // Let's check START position to lock the slider.

        const edgeThreshold = 100; // px from edge

        let currentZone = activeZone;
        if (!currentZone) {
            if (startY < edgeThreshold) currentZone = 'top';
            else if (startY > h - edgeThreshold) currentZone = 'bottom';
            else if (startX < edgeThreshold) currentZone = 'left';
            else if (startX > w - edgeThreshold) currentZone = 'right';
        }

        if (currentZone) {
            const delta = (currentZone === 'top' || currentZone === 'bottom') ? dX : dY;
            handleInteraction(currentZone, delta);
            // Reset start for relative delta
            touchStart.current = { x, y };
        }
    };

    return (
        <>
            {/* Invisible Touch Layer */}
            <div
                className="absolute inset-0 z-50 touch-none"
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onMouseDown={() => onStartAudio()} // For desktop click-to-start
            />

            {/* Start Prompt */}
            {hasStartingOverlay && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40 transition-opacity duration-1000">
                    <div className="text-white/50 text-sm animate-pulse">Touch to Dream</div>
                </div>
            )}

            {/* Feedback UI */}
            <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-500 ${activeZone ? 'opacity-100' : 'opacity-0'}`}>
                <div className="bg-black/20 backdrop-blur-md text-white px-8 py-4 rounded-2xl border border-white/10 shadow-2xl flex flex-col items-center">
                    <div className="text-4xl font-thin mb-2">{feedback.value}</div>
                    <div className="text-xs uppercase tracking-widest text-white/60">{feedback.label}</div>
                </div>
            </div>

            {/* Delicate Edge Hints (Optional - visible only when active or minimal) */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'top' ? 'opacity-100' : 'opacity-0'}`} />
            <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'bottom' ? 'opacity-100' : 'opacity-0'}`} />
            <div className={`absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'left' ? 'opacity-100' : 'opacity-0'}`} />
            <div className={`absolute top-0 bottom-0 right-0 w-1 bg-gradient-to-b from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'right' ? 'opacity-100' : 'opacity-0'}`} />
        </>
    );
}
