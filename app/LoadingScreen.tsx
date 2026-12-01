"use client";

import { useTimeBasedTheme } from "@/lib/theme/appearanceMode";
import { useState, useEffect } from "react";
import Image from "next/image";

// Match the time-based logic from landing page
export default function LoadingScreen({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const isDark = useTimeBasedTheme();

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        const next = prev + Math.floor(Math.random() * 12) + 2;
        if (next >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 800);
          return 100;
        }
        return next;
      });
    }, 130);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div 
      className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden z-[100] ltr bg-ac-page text-ac-text"
    >
      {/* Dynamic Background Texture */}
      <div 
        className={`absolute inset-0 pointer-events-none transition-opacity duration-700 
          ${isDark ? 'opacity-[0.04]' : 'opacity-[0.08]'}`}
        style={{ 
          backgroundImage: `radial-gradient(circle, ${isDark ? '#ffffff' : '#000000'} 1px, transparent 1px)`,
          backgroundSize: '12px 12px',
        }} 
      />

      <div className="relative w-full max-w-sm px-8 flex flex-col items-center">
        
        {/* Logo with Theme-Aware Glow */}
        <div className="relative w-72 h-28 mb-16">
          <Image
            src="/login.png"
            alt="Auto City"
            fill
            className={`object-contain transition-all duration-700 
              ${isDark ? 'drop-shadow-[0_0_25px_var(--autocity-accent-40)]' : 'drop-shadow-[0_0_15px_var(--autocity-accent-20)]'}`}
            priority
          />
        </div>

        {/* Digital Cluster Layout */}
        <div className="w-full">
          <div className="flex justify-between items-end mb-3">
             <span className="text-[10px] font-bold tracking-[0.5em] text-ac-link uppercase">
               Auto City Setup
             </span>
             <div className="flex items-baseline leading-none">
               <span className="text-6xl font-bold tracking-tighter">
                 {progress}
               </span>
               <span className="text-sm font-bold ml-1 text-ac-muted">%</span>
             </div>
          </div>

          {/* Precision RPM Progress Bar */}
          <div className={`relative h-2 w-full rounded-full border overflow-hidden transition-colors duration-700
            ${isDark ? 'bg-white/5 border-white/10' : 'bg-black/5 border-black/5'}`}
          >
            {/* Step-style segments */}
            <div className="absolute inset-0 flex justify-between px-0.5 pointer-events-none z-10">
              {[...Array(24)].map((_, i) => (
                <div key={i} className={`h-full w-[2px] ${isDark ? 'bg-[#050505]/40' : 'bg-[#f8f9fa]/40'}`} />
              ))}
            </div>
            
            {/* Active Fill (Always Red) */}
            <div 
              className="h-full bg-ac-action transition-all duration-300 ease-out shadow-[0_0_20px_var(--autocity-accent-40)]"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Redline Limit Visual */}
          <div className="w-full flex justify-end mt-2">
             <div className={`h-1 w-8 rounded-full overflow-hidden ${isDark ? 'bg-[var(--autocity-accent-20)]' : 'bg-[var(--autocity-accent-10)]'}`}>
                <div className={`h-full bg-ac-action ${progress > 90 ? 'animate-pulse' : 'opacity-0'}`} />
             </div>
          </div>
        </div>
      </div>

      {/* Origin Stamp */}
      <div className="absolute bottom-12 flex flex-col items-center gap-3">
        <div className="h-[1px] w-8 bg-ac-action"></div>
        <span className="text-[10px] font-bold tracking-[0.8em] uppercase text-ac-muted">
          Qatar
        </span>
      </div>
    </div>
  );
}