'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface HoloStoreCanvas3DProps {
  isAr: boolean;
  onSelectFeature?: (featureId: string) => void;
}

export function HoloStoreCanvas3D({ isAr, onSelectFeature }: HoloStoreCanvas3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeBadge, setActiveBadge] = useState<string>('instapay');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !containerRef.current) return;

    const container = containerRef.current;
    let width = container.clientWidth || 600;
    let height = container.clientHeight || 500;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07090e, 0.035);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 7.5);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 2. Lights
    const ambientLight = new THREE.AmbientLight(0x1e1b4b, 1.5);
    scene.add(ambientLight);

    const violetLight = new THREE.PointLight(0xa855f7, 4, 15);
    violetLight.position.set(-3, 3, 3);
    scene.add(violetLight);

    const emeraldLight = new THREE.PointLight(0x10b981, 3.5, 15);
    emeraldLight.position.set(3, -2, 2);
    scene.add(emeraldLight);

    const cyanLight = new THREE.PointLight(0x06b6d4, 2.5, 12);
    cyanLight.position.set(0, 4, 2);
    scene.add(cyanLight);

    // 3. Central 3D Holographic Device Group
    const deviceGroup = new THREE.Group();
    scene.add(deviceGroup);

    // Dynamic UI Texture Canvas for Laptop Screen
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 1024;
    screenCanvas.height = 640;
    const sCtx = screenCanvas.getContext('2d');
    const screenTexture = new THREE.CanvasTexture(screenCanvas);

    let screenTick = 0;
    const updateScreenTexture = () => {
      if (!sCtx) return;
      screenTick += 0.03;

      // Dark cyber glass gradient background
      const grad = sCtx.createLinearGradient(0, 0, 1024, 640);
      grad.addColorStop(0, '#0a0d18');
      grad.addColorStop(1, '#05070d');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 1024, 640);

      // Top bar
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      sCtx.fillRect(0, 0, 1024, 60);

      // Status indicator dots
      sCtx.fillStyle = '#ef4444';
      sCtx.beginPath();
      sCtx.arc(36, 30, 8, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.fillStyle = '#f59e0b';
      sCtx.beginPath();
      sCtx.arc(64, 30, 8, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.fillStyle = '#10b981';
      sCtx.beginPath();
      sCtx.arc(92, 30, 8, 0, Math.PI * 2);
      sCtx.fill();

      // Brand Title
      sCtx.fillStyle = '#ffffff';
      sCtx.font = 'bold 22px system-ui, sans-serif';
      sCtx.fillText('MATJARY STORE 3.0 — CYBER LUXURY', 130, 38);

      // Pulsing Live Badge
      const pulseAlpha = (Math.sin(screenTick * 2) + 1) / 2;
      sCtx.fillStyle = `rgba(16, 185, 129, ${0.15 + pulseAlpha * 0.2})`;
      sCtx.roundRect(750, 15, 230, 32, 16);
      sCtx.fill();
      sCtx.fillStyle = '#10b981';
      sCtx.beginPath();
      sCtx.arc(770, 31, 5, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.font = 'bold 14px system-ui, sans-serif';
      sCtx.fillText('LIVE ORDER TRACKING', 785, 36);

      // Metrics Header Row
      const drawMetricBox = (x: number, title: string, val: string, color: string) => {
        sCtx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        sCtx.roundRect(x, 85, 200, 95, 12);
        sCtx.fill();
        sCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        sCtx.lineWidth = 1;
        sCtx.stroke();

        sCtx.fillStyle = '#94a3b8';
        sCtx.font = '13px system-ui, sans-serif';
        sCtx.fillText(title, x + 16, 115);

        sCtx.fillStyle = color;
        sCtx.font = 'bold 26px system-ui, sans-serif';
        sCtx.fillText(val, x + 16, 155);
      };

      drawMetricBox(40, 'LIVE CONVERSION', '4.82%  ▲', '#10b981');
      drawMetricBox(260, 'PAYMENT SYNC', 'INSTAPAY OK', '#a855f7');
      drawMetricBox(480, 'SERVER SPEED', '0.38s (TTFB)', '#38bdf8');
      drawMetricBox(700, 'ORDERS TODAY', '342 ORDERS', '#f59e0b');

      // Live animated sales graph wave
      sCtx.beginPath();
      sCtx.strokeStyle = '#a855f7';
      sCtx.lineWidth = 4;
      for (let x = 40; x <= 980; x += 20) {
        const y = 300 + Math.sin(x * 0.015 + screenTick * 1.5) * 45 + Math.cos(x * 0.03) * 20;
        if (x === 40) sCtx.moveTo(x, y);
        else sCtx.lineTo(x, y);
      }
      sCtx.stroke();

      // Glowing area under graph
      sCtx.lineTo(980, 420);
      sCtx.lineTo(40, 420);
      sCtx.closePath();
      const waveGrad = sCtx.createLinearGradient(0, 260, 0, 420);
      waveGrad.addColorStop(0, 'rgba(168, 85, 247, 0.25)');
      waveGrad.addColorStop(1, 'rgba(168, 85, 247, 0.0)');
      sCtx.fillStyle = waveGrad;
      sCtx.fill();

      // Recent Instant Notification Toast
      sCtx.fillStyle = 'rgba(16, 185, 129, 0.12)';
      sCtx.roundRect(40, 460, 940, 140, 16);
      sCtx.fill();
      sCtx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
      sCtx.stroke();

      sCtx.fillStyle = '#10b981';
      sCtx.font = 'bold 18px system-ui, sans-serif';
      sCtx.fillText('⚡ NEW VERIFIED ORDER #9482', 70, 500);

      sCtx.fillStyle = '#f8fafc';
      sCtx.font = '22px system-ui, sans-serif';
      sCtx.fillText('EGP 2,450.00 — Paid via InstaPay IPA (Instant Settlement)', 70, 545);

      sCtx.fillStyle = '#94a3b8';
      sCtx.font = '14px system-ui, sans-serif';
      sCtx.fillText('Auto-dispatched via Bosta courier • Waybill generated automatically', 70, 575);

      screenTexture.needsUpdate = true;
    };

    // Screen Mesh
    const screenGeo = new THREE.PlaneGeometry(3.6, 2.25);
    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTexture,
      transparent: true,
      opacity: 0.95,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0.9, -0.4);
    screenMesh.rotation.x = -0.15;
    deviceGroup.add(screenMesh);

    // Bezel Frame
    const frameGeo = new THREE.BoxGeometry(3.75, 2.4, 0.08);
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.3,
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.copy(screenMesh.position);
    frameMesh.position.z -= 0.05;
    frameMesh.rotation.copy(screenMesh.rotation);
    deviceGroup.add(frameMesh);

    // Laptop Base / Chassis
    const baseGeo = new THREE.BoxGeometry(3.8, 0.1, 2.5);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x312e81,
      emissiveIntensity: 0.2,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(0, -0.3, 0.8);
    deviceGroup.add(baseMesh);

    // Glowing Neon Keyboard Grid & Trackpad on Base
    const padGeo = new THREE.PlaneGeometry(1.2, 0.7);
    const padMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.set(0, -0.24, 1.3);
    padMesh.rotation.x = -Math.PI / 2;
    deviceGroup.add(padMesh);

    // 4. Three Glowing Concentric Orbital Rings
    const createRing = (radius: number, color: number, tiltX: number, tiltY: number) => {
      const ringGeo = new THREE.TorusGeometry(radius, 0.015, 16, 120);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.55,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = tiltX;
      ringMesh.rotation.y = tiltY;
      scene.add(ringMesh);
      return ringMesh;
    };

    const ring1 = createRing(3.2, 0x06b6d4, Math.PI / 3, 0.2);
    const ring2 = createRing(3.8, 0xa855f7, Math.PI / 4, -0.4);
    const ring3 = createRing(4.4, 0x10b981, -Math.PI / 5, 0.5);

    // 5. Four 3D Orbiting Feature Badges
    const badgeConfigs = [
      {
        id: 'instapay',
        titleAr: 'إنستاباي فوري',
        titleEn: 'Instant InstaPay',
        subtitle: '0% Fees / تسوية فورية',
        color: '#a855f7',
        hex: 0xa855f7,
        angleOffset: 0,
        radius: 3.2,
      },
      {
        id: 'bosta',
        titleAr: 'شحن بوسطة آلي',
        titleEn: 'Bosta Automated',
        subtitle: '27 Governorates / كل مصر',
        color: '#10b981',
        hex: 0x10b981,
        angleOffset: Math.PI * 0.5,
        radius: 3.5,
      },
      {
        id: 'speed',
        titleAr: 'سرعة ٠.٣ ثانية',
        titleEn: '0.3s Turbo Speed',
        subtitle: 'Core Web Vitals 99+',
        color: '#38bdf8',
        hex: 0x38bdf8,
        angleOffset: Math.PI,
        radius: 3.1,
      },
      {
        id: 'cro',
        titleAr: 'مضاعفة المبيعات',
        titleEn: '+340% Conversion',
        subtitle: 'High-Converting UI/UX',
        color: '#f59e0b',
        hex: 0xf59e0b,
        angleOffset: Math.PI * 1.5,
        radius: 3.6,
      },
    ];

    const badgeMeshes: {
      id: string;
      mesh: THREE.Mesh;
      glow: THREE.PointLight;
      angleOffset: number;
      radius: number;
    }[] = [];

    badgeConfigs.forEach((b) => {
      // Create Canvas texture for 3D badge pill
      const bCanvas = document.createElement('canvas');
      bCanvas.width = 512;
      bCanvas.height = 180;
      const bCtx = bCanvas.getContext('2d');
      if (bCtx) {
        // Pill background
        bCtx.fillStyle = 'rgba(10, 15, 29, 0.92)';
        bCtx.roundRect(10, 10, 492, 160, 40);
        bCtx.fill();
        bCtx.strokeStyle = b.color;
        bCtx.lineWidth = 6;
        bCtx.stroke();

        // Icon dot
        bCtx.fillStyle = b.color;
        bCtx.beginPath();
        bCtx.arc(70, 90, 24, 0, Math.PI * 2);
        bCtx.fill();

        // Texts
        bCtx.fillStyle = '#ffffff';
        bCtx.font = 'bold 36px system-ui, sans-serif';
        bCtx.fillText(isAr ? b.titleAr : b.titleEn, 120, 80);

        bCtx.fillStyle = '#94a3b8';
        bCtx.font = '24px system-ui, sans-serif';
        bCtx.fillText(b.subtitle, 120, 125);
      }

      const bTexture = new THREE.CanvasTexture(bCanvas);
      const bGeo = new THREE.PlaneGeometry(1.6, 0.56);
      const bMat = new THREE.MeshBasicMaterial({
        map: bTexture,
        transparent: true,
        side: THREE.DoubleSide,
      });

      const bMesh = new THREE.Mesh(bGeo, bMat);
      scene.add(bMesh);

      const bLight = new THREE.PointLight(b.hex, 1.5, 3);
      scene.add(bLight);

      badgeMeshes.push({
        id: b.id,
        mesh: bMesh,
        glow: bLight,
        angleOffset: b.angleOffset,
        radius: b.radius,
      });
    });

    // 6. Interactive Mouse Tracking & Raycasting
    let targetRotY = 0;
    let targetRotX = 0;
    let currentRotY = 0;
    let currentRotX = 0;

    const raycaster = new THREE.Raycaster();
    const mouseVector = new THREE.Vector2();

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / height) * 2 - 1);

      mouseVector.x = x;
      mouseVector.y = y;

      targetRotY = x * 0.45;
      targetRotX = -y * 0.25;

      // Move cyan cursor light
      cyanLight.position.x = x * 3;
      cyanLight.position.y = y * 3 + 1;
    };

    const handleClick = () => {
      raycaster.setFromCamera(mouseVector, camera);
      const intersects = raycaster.intersectObjects(badgeMeshes.map((b) => b.mesh));

      if (intersects.length > 0) {
        const hit = badgeMeshes.find((b) => b.mesh === intersects[0].object);
        if (hit) {
          setActiveBadge(hit.id);
          onSelectFeature?.(hit.id);
        }
      }
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('click', handleClick);

    // 7. Render Loop
    let clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Screen dynamic canvas refresh
      updateScreenTexture();

      // Smooth inertia rotation for device
      currentRotY += (targetRotY - currentRotY) * 0.06;
      currentRotX += (targetRotX - currentRotX) * 0.06;

      deviceGroup.rotation.y = currentRotY;
      deviceGroup.rotation.x = currentRotX;

      // Anti-gravity floating oscillation
      deviceGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.12;

      // Orbiting rings rotation
      ring1.rotation.z = elapsedTime * 0.2;
      ring2.rotation.z = -elapsedTime * 0.15;
      ring3.rotation.z = elapsedTime * 0.25;

      // Orbiting feature badges
      badgeMeshes.forEach((bm) => {
        const angle = elapsedTime * 0.4 + bm.angleOffset;
        const x = Math.cos(angle) * bm.radius;
        const z = Math.sin(angle) * (bm.radius * 0.7);
        const y = Math.sin(angle * 2) * 0.35 + 0.5;

        bm.mesh.position.set(x, y, z);
        bm.glow.position.copy(bm.mesh.position);

        // Keep badges facing camera (billboarding)
        bm.mesh.quaternion.copy(camera.quaternion);
      });

      renderer.render(scene, camera);
    };

    animate();

    // 8. Resize Handler
    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth || 600;
      height = container.clientHeight || 500;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);

      // Clean up Three.js WebGL objects
      scene.clear();
      renderer.dispose();
      screenTexture.dispose();
      screenGeo.dispose();
      screenMat.dispose();
      frameGeo.dispose();
      frameMat.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      padGeo.dispose();
      padMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mounted, isAr, onSelectFeature]);

  return (
    <div className="relative w-full h-[460px] md:h-[580px] flex items-center justify-center">
      {/* 3D Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      />

      {/* Floating Interactive Badge Hints */}
      <div className="absolute bottom-2 inset-x-0 flex flex-wrap items-center justify-center gap-2 pointer-events-auto px-4">
        {[
          { id: 'instapay', labelAr: '⚡ إنستاباي والفيزا', labelEn: '⚡ InstaPay & Cards' },
          { id: 'bosta', labelAr: '📦 شحن بوسطة', labelEn: '📦 Bosta Logistics' },
          { id: 'speed', labelAr: '🚀 سرعة ٠.٣ ثانية', labelEn: '🚀 0.3s Turbo Speed' },
          { id: 'cro', labelAr: '📈 مبيعات +340%', labelEn: '📈 +340% Sales' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveBadge(item.id);
              onSelectFeature?.(item.id);
            }}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-300 backdrop-blur-md ${
              activeBadge === item.id
                ? 'bg-violet-600/30 text-white border-violet-400 shadow-[0_0_15px_rgba(168,85,247,0.5)] scale-105'
                : 'bg-slate-900/60 text-slate-400 border-white/10 hover:border-white/30'
            }`}
          >
            {isAr ? item.labelAr : item.labelEn}
          </button>
        ))}
      </div>
    </div>
  );
}

