import React from "react";

interface UstaLogoProps {
  className?: string;
  size?: number; // width and height in px
}

export default function UstaLogo({ className = "", size = 120 }: UstaLogoProps) {
  return (
    <div 
      className={`relative select-none flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Soft outer glow with deep shadow matching the logo colors */}
      <div 
        className="absolute inset-1 rounded-[24%] blur-xl opacity-80"
        style={{
          background: "radial-gradient(circle, rgba(11, 103, 229, 0.6) 0%, rgba(12, 30, 173, 0) 70%)"
        }}
      />
      
      {/* The main Squircle Logo container */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 drop-shadow-[0_20px_35px_rgba(0,0,63,0.45)]"
      >
        <defs>
          {/* Main squircle background gradient */}
          <linearGradient id="squircleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#31B7FC" />      {/* Ochiq Sky Blue */}
            <stop offset="30%" stopColor="#2F75EE" />     {/* Royal Blue */}
            <stop offset="60%" stopColor="#123BCE" />     {/* Deep Blue */}
            <stop offset="100%" stopColor="#0C1EAD" />    {/* Dark Blue */}
          </linearGradient>

          {/* Glass highlight overlay gradient */}
          <linearGradient id="glassHighlight" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#B9E2FC" stopOpacity="0.85" />
            <stop offset="35%" stopColor="#B9E2FC" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#31B7FC" stopOpacity="0.0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.4" />
          </linearGradient>

          {/* Inner border glossy gradient */}
          <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B9E2FC" stopOpacity="0.9" />
            <stop offset="20%" stopColor="#31B7FC" stopOpacity="0.6" />
            <stop offset="70%" stopColor="#0B67E5" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#0C1EAD" stopOpacity="0.8" />
          </linearGradient>

          {/* Subtle 3D shadow for the text */}
          <filter id="textShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#00003F" floodOpacity="0.65" />
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#123BCE" floodOpacity="0.4" />
          </filter>
        </defs>

        {/* Squircle base path */}
        <rect
          x="15"
          y="15"
          width="470"
          height="470"
          rx="115"
          fill="url(#squircleGrad)"
        />

        {/* Diagonal glass reflection mask/layer */}
        <path
          d="M 15 130 C 15 50, 50 15, 130 15 L 340 15 C 380 15, 410 25, 435 45 L 65 415 C 35 380, 15 330, 15 270 Z"
          fill="#FFFFFF"
          opacity="0.12"
        />

        {/* Diagonal reflection stripe (The sharp reflection across the squircle) */}
        <path
          d="M 15 260 L 260 15 L 290 15 L 15 290 Z"
          fill="#B9E2FC"
          opacity="0.25"
        />
        <path
          d="M 15 250 L 250 15 L 254 15 L 15 254 Z"
          fill="#FFFFFF"
          opacity="0.15"
        />

        {/* Curved upper-right glass glow shape */}
        <path
          d="M 330 15 C 410 15, 485 90, 485 170 L 485 300 C 485 220, 410 145, 330 145 Z"
          fill="url(#glassHighlight)"
          opacity="0.45"
        />

        {/* Bottom purple-ish blue neon spot */}
        <circle cx="400" cy="400" r="120" fill="#0C1EAD" opacity="0.6" style={{ mixBlendMode: 'screen' }} />
        <circle cx="430" cy="430" r="80" fill="#31B7FC" opacity="0.4" style={{ mixBlendMode: 'screen' }} />

        {/* Inner Border to give the 3D glassy edge */}
        <rect
          x="20"
          y="20"
          width="460"
          height="460"
          rx="110"
          stroke="url(#borderGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* The Text "usta" using styled text elements to perfectly match the font style */}
        <text
          x="50%"
          y="56%"
          textAnchor="middle"
          fill="#FFFFFF"
          filter="url(#textShadow)"
          style={{
            fontFamily: '"Inter", "Space Grotesk", sans-serif',
            fontWeight: 800,
            fontSize: '154px',
            letterSpacing: '-6px',
            userSelect: 'none'
          }}
        >
          usta
        </text>

        {/* Inner bottom glow rim */}
        <rect
          x="30"
          y="30"
          width="440"
          height="440"
          rx="100"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          opacity="0.12"
        />
      </svg>
    </div>
  );
}
