'use client';

import React, { useEffect, useRef } from 'react';

export function ParticlesBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Particle pool
    const particleCount = 75;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: Math.random() * 800 + 200, // Depth
      size: Math.random() * 2 + 0.8,
      speedX: (Math.random() - 0.5) * 0.4,
      speedY: (Math.random() - 0.5) * 0.4,
      hue: Math.random() > 0.5 ? 260 : 160, // Purple or Emerald
      opacity: Math.random() * 0.5 + 0.2,
    }));

    let mouseX = width / 2;
    let mouseY = height / 2;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    window.addEventListener('mousemove', handleMouseMove);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const targetOffsetX = (mouseX - width / 2) * 0.05;
      const targetOffsetY = (mouseY - height / 2) * 0.05;

      particles.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;

        // Wrap around borders
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // 3D perspective projection
        const fov = 400;
        const scale = fov / (fov + p.z);
        const projectedX = (p.x - width / 2 + targetOffsetX) * scale + width / 2;
        const projectedY = (p.y - height / 2 + targetOffsetY) * scale + height / 2;
        const projectedRadius = p.size * scale * 2;

        ctx.beginPath();
        ctx.arc(projectedX, projectedY, Math.max(0.5, projectedRadius), 0, Math.PI * 2);
        ctx.fillStyle =
          p.hue === 260
            ? `rgba(168, 85, 247, ${p.opacity * scale})`
            : `rgba(52, 211, 153, ${p.opacity * scale})`;
        ctx.shadowColor = p.hue === 260 ? '#a855f7' : '#10b981';
        ctx.shadowBlur = 8 * scale;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-60"
    />
  );
}

