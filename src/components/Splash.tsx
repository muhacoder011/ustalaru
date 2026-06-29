import { useEffect } from "react";
import UstaLogo from "./UstaLogo";

interface SplashProps {
  onComplete: () => void;
}

export default function Splash({ onComplete }: SplashProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 1500); // 1.5 seconds for a satisfying beautiful fast splash flow

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-100 p-8 select-none overflow-hidden">
      {/* Real-life Bricklayer background image matching the design exactly */}
      <div 
        className="absolute inset-0 bg-cover bg-center scale-102 opacity-40 pointer-events-none"
        style={{
          backgroundImage: `url('/src/assets/images/bricklayer_background_1781810546834.jpg')`
        }}
      />
      {/* Premium deep blue-black cosmic overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-black via-brand-dark/90 to-brand-medium/60" />

      {/* Radial ambient glow in the background for extra depth */}
      <div className="absolute w-[350px] h-[350px] bg-brand-accent/20 rounded-full blur-3xl animate-pulse" />

      {/* Beautiful premium branded header */}
      <div className="absolute top-16 z-10 animate-top-slide-down">
        <div className="border-2 border-brand-accent/30 px-6 py-2.5 rounded-2xl bg-black/85 backdrop-blur-md shadow-[0_4px_30px_rgba(49,183,252,0.25)] flex items-center justify-center gap-1.5">
          <span className="text-2xl font-display font-black text-white tracking-tight">
            Ustalar<span className="text-brand-accent animate-pulse">UZ</span>
          </span>
        </div>
      </div>

      {/* Center Logo Area (Featuring the requested squircle logo with pop-in animation) */}
      <div className="relative z-10 flex items-center justify-center">
        <div className="animate-logo-pop">
          <UstaLogo size={144} />
        </div>
      </div>
    </div>
  );
}
