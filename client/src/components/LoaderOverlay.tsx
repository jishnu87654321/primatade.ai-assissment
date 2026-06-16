import { useState, useEffect } from 'react';

export default function LoaderOverlay() {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // Show the loader for 1.8 seconds, then trigger fade out animation (lasting 500ms)
    const timer1 = setTimeout(() => {
      setFadeOut(true);
    }, 1800);

    // Complete removal from DOM after 2.3 seconds
    const timer2 = setTimeout(() => {
      setVisible(false);
    }, 2300);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#05070c]"
      style={{
        opacity: fadeOut ? 0 : 1,
        transition: 'opacity 500ms cubic-bezier(0.4, 0, 0.2, 1)',
        pointerEvents: fadeOut ? 'none' : 'auto'
      }}
    >
      <div className="loader mb-12">
        <div className="box box-1">
          <div className="side-left"></div>
          <div className="side-right"></div>
          <div className="side-top"></div>
        </div>
        <div className="box box-2">
          <div className="side-left"></div>
          <div className="side-right"></div>
          <div className="side-top"></div>
        </div>
        <div className="box box-3">
          <div className="side-left"></div>
          <div className="side-right"></div>
          <div className="side-top"></div>
        </div>
        <div className="box box-4">
          <div className="side-left"></div>
          <div className="side-right"></div>
          <div className="side-top"></div>
        </div>
      </div>
      
      <div className="mt-16 flex flex-col items-center gap-2 text-center">
        <h2 
          className="text-[#5fa8f5] text-sm tracking-[0.2em] font-medium"
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
          }}
        >
          INITIALIZING FUTUREBOT SYSTEM
        </h2>
        <p className="text-xs text-[#2f85e0]/60 tracking-[0.1em] font-mono">
          SECURE CONNECTION ESTABLISHED
        </p>
      </div>
    </div>
  );
}
