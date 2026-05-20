import React, { useEffect, useRef } from "react";

interface AudioVisualizerProps {
  isRecording: boolean;
  isPlaying: boolean;
  color?: string;
  speedMultiplier?: number;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isRecording,
  isPlaying,
  color = "#38bdf8", // Sky blue standard
  speedMultiplier = 1
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle resizing to container smoothly without stretching
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(canvas);

    const draw = () => {
      const width = canvas.width / window.devicePixelRatio;
      const height = canvas.height / window.devicePixelRatio;

      ctx.clearRect(0, 0, width, height);

      // Select wave color and opacity
      let activeColor = color;
      if (isRecording) activeColor = "#ef4444"; // Red for recording
      else if (isPlaying) activeColor = "#22c55e"; // Green for play

      // Wave physics parameters based on state
      const targetAmplitude = isRecording ? 32 : isPlaying ? 24 : 6;
      const targetLines = isRecording ? 5 : isPlaying ? 4 : 2;
      const frequency = isRecording ? 0.04 : isPlaying ? 0.03 : 0.015;
      const speed = (isRecording ? 0.15 : isPlaying ? 0.08 : 0.02) * speedMultiplier;

      phaseRef.current += speed;

      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";

      // Draw multiple overlapping sine waves for a rich complex wave effect
      for (let l = 0; l < targetLines; l++) {
        ctx.beginPath();
        
        // Stagger spacing, opacity and amplitude for depth
        const opacity = (1 - l / targetLines) * (isRecording || isPlaying ? 0.6 : 0.25);
        ctx.strokeStyle = activeColor;
        ctx.globalAlpha = opacity;

        const linePhase = phaseRef.current + l * (Math.PI / 3);
        const lineAmp = targetAmplitude * (1 - l * 0.15);

        for (let x = 0; x < width; x++) {
          // Dynamic damping near edges to keep curves cleanly bounded
          const edgeDamping = Math.sin((x / width) * Math.PI);
          const y = height / 2 + Math.sin(x * frequency + linePhase) * lineAmp * edgeDamping;
          
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 1.0;
      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      resizeObserver.disconnect();
    };
  }, [isRecording, isPlaying, color, speedMultiplier]);

  return (
    <div className="relative w-full h-16 bg-slate-950/40 rounded-xl overflow-hidden border border-slate-800/60 backdrop-blur-sm">
      <canvas 
        ref={canvasRef} 
        id="voice-oscilloscope" 
        className="w-full h-full block"
      />
      
      {/* Visual guide labels depending on active state */}
      <div className="absolute inset-x-3 bottom-1.5 flex justify-between text-[10px] font-mono select-none pointer-events-none text-slate-500 uppercase tracking-widest">
        <span>0.0s</span>
        <span className="animate-pulse">
          {isRecording ? "● MİKROFON AKTİF - KAYDEDİLİYOR" : isPlaying ? "► SES OYNATILIYOR" : "MONİTÖR BEKLEMEDE"}
        </span>
        <span>PROLOG</span>
      </div>
    </div>
  );
};
