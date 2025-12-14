import React from 'react';

export function TouchOverlay({ activeZone, feedback }) {
    // Purely visual component now
    return (
        <>
            {/* Feedback UI */}
            <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-500 ${activeZone ? 'opacity-100' : 'opacity-0'}`}>
                <div className="bg-black/20 backdrop-blur-md text-white px-8 py-4 rounded-2xl border border-white/10 shadow-2xl flex flex-col items-center">
                    <div className="text-4xl font-thin mb-2">{feedback.value}</div>
                    <div className="text-xs uppercase tracking-widest text-white/60">{feedback.label}</div>
                </div>
            </div>

            {/* Edge Hints */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'top' ? 'opacity-100' : 'opacity-0'}`} />
            <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'bottom' ? 'opacity-100' : 'opacity-0'}`} />
            <div className={`absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'left' ? 'opacity-100' : 'opacity-0'}`} />
            <div className={`absolute top-0 bottom-0 right-0 w-1 bg-gradient-to-b from-transparent via-white/20 to-transparent transition-opacity ${activeZone === 'right' ? 'opacity-100' : 'opacity-0'}`} />
        </>
    );
}
