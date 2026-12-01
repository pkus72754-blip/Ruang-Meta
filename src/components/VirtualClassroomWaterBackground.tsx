import React, { useEffect, useRef } from 'react';
import { ThemeMode } from '../types/classroom';
import { shiftHex } from '../utils/avatar';

interface VirtualClassroomWaterBackgroundProps {
  theme: ThemeMode;
}

interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

function drawRounded(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawMiniStudent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  jacketColor: string,
  hairColor: string
) {
  const skinBase = '#F3C6A5';
  const skinShadow = shiftHex(skinBase, -24);
  const hairHighlight = shiftHex(hairColor, 32);

  ctx.save();
  ctx.translate(x, y);
  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms & hands
  ctx.fillStyle = '#F8FAFC';
  drawRounded(ctx, -13, -5, 4, 9, 2);
  ctx.fill();
  drawRounded(ctx, 9, -5, 4, 9, 2);
  ctx.fill();
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.arc(-11, 4.5, 2, 0, Math.PI * 2);
  ctx.arc(11, 4.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // SMA White Shirt + Jacket Trim + Tie
  ctx.fillStyle = '#FFFFFF';
  drawRounded(ctx, -10.5, -6, 21, 16, 6);
  ctx.fill();
  ctx.fillStyle = jacketColor;
  drawRounded(ctx, -10.5, -6, 4.5, 14.5, 2.5);
  ctx.fill();
  drawRounded(ctx, 6, -6, 4.5, 14.5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.moveTo(-1.6, -4);
  ctx.lineTo(1.6, -4);
  ctx.lineTo(1.2, 5.5);
  ctx.lineTo(0, 7);
  ctx.lineTo(-1.2, 5.5);
  ctx.closePath();
  ctx.fill();

  // Neck & Ears
  ctx.fillStyle = skinShadow;
  drawRounded(ctx, -3, -10, 6, 5, 2);
  ctx.fill();
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.ellipse(-9, -15, 1.8, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -15, 1.8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shaded Head & Eyes
  const faceGrad = ctx.createRadialGradient(-2, -17, 1.5, 0, -15, 10.5);
  faceGrad.addColorStop(0, shiftHex(skinBase, 16));
  faceGrad.addColorStop(0.7, skinBase);
  faceGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(0, -15.5, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const ex of [-3.4, 3.4]) {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(ex, -14.8, 1.8, 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B1B12';
    ctx.beginPath();
    ctx.arc(ex, -14.8, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + 0.35, -15.1, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hair & Gloss Sheen
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.arc(0, -17.5, 9.5, Math.PI * 0.95, Math.PI * 0.05);
  ctx.quadraticCurveTo(3, -20.5, 0, -19.5);
  ctx.quadraticCurveTo(-3, -20.5, -9.2, -16.8);
  ctx.fill();

  ctx.strokeStyle = hairHighlight;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -18.5, 6, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export const VirtualClassroomWaterBackground: React.FC<
  VirtualClassroomWaterBackgroundProps
> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<WaterRipple[]>([
    { x: 0.28, y: 0.36, radius: 22, maxRadius: 150, alpha: 0.45, speed: 48 },
    { x: 0.72, y: 0.62, radius: 48, maxRadius: 170, alpha: 0.35, speed: 42 },
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth || 1280;
    let height = window.innerHeight || 720;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth || 1280;
      height = window.innerHeight || 720;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastPointerSpawn = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const now = performance.now();
      if (now - lastPointerSpawn < 110) return;
      lastPointerSpawn = now;
      if (ripplesRef.current.length < 18) {
        ripplesRef.current.push({
          x: e.clientX / Math.max(1, width),
          y: e.clientY / Math.max(1, height),
          radius: 8,
          maxRadius: 130 + Math.random() * 50,
          alpha: 0.55,
          speed: 62,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      ripplesRef.current.push({
        x: e.clientX / Math.max(1, width),
        y: e.clientY / Math.max(1, height),
        radius: 10,
        maxRadius: 210,
        alpha: 0.72,
        speed: 85,
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let ambientTimer = 0;

    const renderScene = (now: number) => {
      try {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

      if (!prefersReducedMotion) {
        ambientTimer += dt;
        if (ambientTimer > 1.15) {
          ambientTimer = 0;
          if (ripplesRef.current.length < 16) {
            ripplesRef.current.push({
              x: 0.12 + Math.random() * 0.76,
              y: 0.14 + Math.random() * 0.72,
              radius: 6,
              maxRadius: 120 + Math.random() * 80,
              alpha: 0.45,
              speed: 44 + Math.random() * 18,
            });
          }
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. VIRTUAL CLASSROOM WORLD BACKGROUND
      // Scale virtual classroom (1120x720) to cover the viewport cleanly
      const sceneW = 1120;
      const sceneH = 720;
      const scale = Math.max(width / sceneW, height / sceneH) * 1.08;
      const panX = prefersReducedMotion ? 0 : Math.sin(now * 0.00028) * 26;
      const panY = prefersReducedMotion ? 0 : Math.cos(now * 0.00022) * 14;

      ctx.save();
      ctx.translate(width / 2 + panX, height / 2 + panY);
      ctx.scale(scale, scale);
      ctx.translate(-sceneW / 2, -sceneH / 2);

      // Warm Classroom Floor
      ctx.fillStyle = theme === 'dark' ? '#1E293B' : '#E2E8F0';
      ctx.fillRect(0, 0, sceneW, sceneH);

      // Floor Tile Grid
      ctx.strokeStyle =
        theme === 'dark'
          ? 'rgba(148, 163, 184, 0.12)'
          : 'rgba(100, 116, 139, 0.16)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= sceneW; gx += 56) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, sceneH);
        ctx.stroke();
      }
      for (let gy = 0; gy <= sceneH; gy += 56) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(sceneW, gy);
        ctx.stroke();
      }

      // Classroom Walls & Sunlit Windows
      ctx.fillStyle = theme === 'dark' ? '#0F172A' : '#334155';
      ctx.fillRect(0, 0, sceneW, 42);
      ctx.fillRect(0, 0, 36, sceneH);
      ctx.fillRect(sceneW - 36, 0, 36, sceneH);

      // Glowing classroom center rug
      ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
      drawRounded(ctx, 255, 215, 610, 310, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Front Smartboard Video Display
      ctx.fillStyle = '#0F172A';
      drawRounded(ctx, 355, 42, 410, 62, 10);
      ctx.fill();
      const sbGrad = ctx.createLinearGradient(365, 48, 755, 98);
      sbGrad.addColorStop(0, '#0284C7');
      sbGrad.addColorStop(0.5, '#0EA5E9');
      sbGrad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = sbGrad;
      drawRounded(ctx, 365, 48, 390, 48, 6);
      ctx.fill();

      // Animated wave graphic on Smartboard
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let wx = 385; wx <= 735; wx += 10) {
        const wy =
          72 + Math.sin((wx - 385) * 0.04 + now * 0.0025) * 10;
        if (wx === 385) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      // Papan Materi Digital (Left Wall)
      ctx.fillStyle = '#065F46';
      drawRounded(ctx, 40, 220, 66, 230, 10);
      ctx.fill();
      ctx.fillStyle = '#10B981';
      drawRounded(ctx, 48, 232, 48, 206, 6);
      ctx.fill();

      // Kios Kuis (Right Wall)
      ctx.fillStyle = '#78350F';
      drawRounded(ctx, sceneW - 106, 220, 66, 230, 10);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      drawRounded(ctx, sceneW - 98, 232, 48, 206, 6);
      ctx.fill();

      // Teacher Desk & Pak GuruAI Avatar
      ctx.fillStyle = '#92400E';
      drawRounded(ctx, 165, 132, 150, 60, 10);
      ctx.fill();
      ctx.fillStyle = '#D97706';
      drawRounded(ctx, 173, 138, 134, 46, 6);
      ctx.fill();
      // Laptop on Teacher Desk
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(225, 148, 32, 22);
      drawMiniStudent(ctx, 240, 118, '#0284C7', '#1E293B');

      // 6 Student Desks + Seated Students
      const desks = [
        { x: 290, y: 265, c: '#0284C7', h: '#1E293B' },
        { x: 495, y: 265, c: '#059669', h: '#3B2314' },
        { x: 700, y: 265, c: '#D97706', h: '#27272A' },
        { x: 290, y: 425, c: '#E11D48', h: '#451A03' },
        { x: 495, y: 425, c: '#0D9488', h: '#292524' },
        { x: 700, y: 425, c: '#4F46E5', h: '#0F172A' },
      ];
      for (const d of desks) {
        ctx.fillStyle = '#B45309';
        drawRounded(ctx, d.x, d.y, 126, 58, 9);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        drawRounded(ctx, d.x + 6, d.y + 5, 114, 44, 6);
        ctx.fill();
        // Open Book
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(d.x + 36, d.y + 16, 48, 22);
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(d.x + 60, d.y + 16);
        ctx.lineTo(d.x + 60, d.y + 38);
        ctx.stroke();

        // Seated Student
        drawMiniStudent(ctx, d.x + 63, d.y + 68, d.c, d.h);
      }

      // Potted Classroom Plants
      for (const plant of [
        { x: 82, y: 80 },
        { x: sceneW - 82, y: 80 },
        { x: 110, y: 630 },
        { x: sceneW - 110, y: 630 },
      ]) {
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.arc(plant.x, plant.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.arc(plant.x - 5, plant.y - 4, 12, 0, Math.PI * 2);
        ctx.arc(plant.x + 6, plant.y - 2, 11, 0, Math.PI * 2);
        ctx.arc(plant.x, plant.y + 5, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // End classroom world transform

      // 2. CRYSTAL WATER SURFACE & CAUSTICS LAYER ("gambar air")
      const waterTint =
        theme === 'dark'
          ? 'rgba(8, 51, 68, 0.42)'
          : 'rgba(14, 116, 144, 0.28)';
      ctx.fillStyle = waterTint;
      ctx.fillRect(0, 0, width, height);

      // Gentle flowing caustic light ribbons across the water surface
      const timeSec = prefersReducedMotion ? 0 : now * 0.001;
      for (let i = 0; i < 6; i++) {
        const baseY = (height / 6) * (i + 0.5);
        ctx.beginPath();
        for (let x = 0; x <= width; x += 36) {
          const waveY =
            baseY +
            Math.sin(x * 0.006 + timeSec * 1.1 + i * 1.3) * 18 +
            Math.cos(x * 0.011 - timeSec * 0.7 + i) * 10;
          if (x === 0) ctx.moveTo(x, waveY);
          else ctx.lineTo(x, waveY);
        }
        ctx.strokeStyle =
          i % 2 === 0
            ? 'rgba(125, 211, 252, 0.16)'
            : 'rgba(56, 189, 248, 0.11)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Soft caustic cellular glints on water
      for (let c = 0; c < 10; c++) {
        const cx =
          ((c * 0.13 + Math.sin(timeSec * 0.25 + c) * 0.04) % 1) * width;
        const cy =
          ((c * 0.19 + Math.cos(timeSec * 0.22 + c * 1.7) * 0.05) % 1) *
          height;
        const rad = 70 + Math.sin(timeSec * 0.9 + c) * 20;
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.13)');
        grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.05)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding Concentric Water Ripples
      const nextRipples: WaterRipple[] = [];
      for (const r of ripplesRef.current) {
        if (!prefersReducedMotion) {
          r.radius += r.speed * dt;
          r.alpha = Math.max(0, r.alpha - dt * 0.26);
        }
        if (r.radius < r.maxRadius && r.alpha > 0.02) {
          const rx = r.x * width;
          const ry = r.y * height;

          // Outer ripple ring
          ctx.strokeStyle = `rgba(186, 230, 253, ${r.alpha * 0.65})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(rx, ry, r.radius, r.radius * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Inner echo ring
          if (r.radius > 24) {
            ctx.strokeStyle = `rgba(125, 211, 252, ${r.alpha * 0.35})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(
              rx,
              ry,
              r.radius * 0.66,
              r.radius * 0.66 * 0.72,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
          }

          nextRipples.push(r);
        }
      }
      ripplesRef.current = nextRipples;

        ctx.restore();
      } catch {
        // Ignore transient 2D canvas drawing errors
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderScene);
      }
    };

    rafId = requestAnimationFrame(renderScene);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [theme]);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-slate-950 pointer-events-none select-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        aria-hidden="true"
      />
      {/* Translucent Dark Slate Gray Vignette Scrim for Crystal-Clear UI Contrast */}
      <div
        className={`absolute inset-0 transition-colors duration-300 ${
          theme === 'dark'
            ? 'bg-gradient-to-b from-slate-950/75 via-slate-900/45 to-slate-950/85'
            : 'bg-gradient-to-b from-slate-900/60 via-slate-900/35 to-slate-950/75'
        }`}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(14, 165, 233, 0.08) 0%, rgba(2, 6, 23, 0.72) 100%)',
        }}
      />
    </div>
  );
};
