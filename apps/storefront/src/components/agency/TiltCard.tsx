'use client';

import React, { useRef, useState } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'purple' | 'emerald' | 'cyan' | 'amber';
  onClick?: () => void;
}

export function TiltCard({
  children,
  className = '',
  glowColor = 'purple',
  onClick,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotX = ((y - centerY) / centerY) * -8;
    const rotY = ((x - centerX) / centerX) * 8;

    setRotateX(rotX);
    setRotateY(rotY);
    setGlarePos({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.25,
    });
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlarePos((prev) => ({ ...prev, opacity: 0 }));
  };

  const glowShadow = {
    purple: 'hover:shadow-[0_0_40px_rgba(139,92,246,0.25)] hover:border-violet-500/40',
    emerald: 'hover:shadow-[0_0_40px_rgba(16,185,129,0.25)] hover:border-emerald-500/40',
    cyan: 'hover:shadow-[0_0_40px_rgba(6,182,212,0.25)] hover:border-cyan-500/40',
    amber: 'hover:shadow-[0_0_40px_rgba(245,158,11,0.25)] hover:border-amber-500/40',
  }[glowColor];

  const glareGradient = {
    purple: 'rgba(168, 85, 247, 0.4)',
    emerald: 'rgba(52, 211, 153, 0.4)',
    cyan: 'rgba(56, 189, 248, 0.4)',
    amber: 'rgba(251, 191, 36, 0.4)',
  }[glowColor];

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
        transformStyle: 'preserve-3d',
        transition: 'transform 0.15s ease-out',
      }}
      className={`relative rounded-3xl bg-[#0d121f]/80 backdrop-blur-xl border border-white/10 p-6 md:p-8 transition-shadow duration-300 ${glowShadow} ${className}`}
    >
      {/* Glare effect */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-300"
        style={{
          opacity: glarePos.opacity,
          background: `radial-gradient(circle 250px at ${glarePos.x}% ${glarePos.y}%, ${glareGradient}, transparent 70%)`,
        }}
      />
      <div className="relative z-10" style={{ transform: 'translateZ(20px)' }}>
        {children}
      </div>
    </div>
  );
}

