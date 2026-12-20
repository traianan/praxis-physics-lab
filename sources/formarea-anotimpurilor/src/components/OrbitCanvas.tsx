import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Eye, Sparkles } from 'lucide-react';
import { AstronomicalSnapshot, LabPreferences, ViewPlaneId } from '../types/lesson';
import {
  AXIAL_TILT_RAD,
  KEY_DATES,
  ORBIT_ECCENTRICITY,
  formatDegMin,
  formatHoursToHM,
} from '../utils/astronomy';
import { lessonDate, t as translate, translateTree, useLessonLanguage } from '../i18n';

interface OrbitCanvasProps {
  snapshot: AstronomicalSnapshot;
  viewPlane: ViewPlaneId;
  latitudeDeg: number;
  isPlaying: boolean;
  preferences: LabPreferences;
  onSelectDay: (day: number) => void;
  onLatitudeChange: (lat: number) => void;
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  twinklePhase: number;
}

function generateStars(count: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    // Deterministic pseudo-random distribution
    const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const s2 = Math.sin(i * 93.9898 + 19.133) * 24634.6345;
    const s3 = Math.sin(i * 45.1234 + 51.911) * 18341.1234;
    stars.push({
      x: s1 - Math.floor(s1),
      y: s2 - Math.floor(s2),
      r: 0.5 + (s3 - Math.floor(s3)) * 1.4,
      alpha: 0.25 + ((s1 * 3) - Math.floor(s1 * 3)) * 0.65,
      twinklePhase: (s2 - Math.floor(s2)) * Math.PI * 2,
    });
  }
  return stars;
}

const STARS = generateStars(150);

// Keep the projected north pole above the south pole throughout camera drags.
// Show the axial tilt in the default view instead of looking along its ecliptic component.
const CAMERA_DEFAULT_YAW = 0.556382130429133;
const CAMERA_DEFAULT_PITCH = -0.75;
const CAMERA_FULL_TURN = 2 * Math.PI;
const CAMERA_PITCH_LIMITS: readonly [number, number] = [-1.52, -0.65];

const PLANE_META: Record<
  ViewPlaneId,
  { title: string; subtitle: string; badge: string }
> = {
  oblique3d: {
    title: 'Vedere oblică 3D — Mișcarea de revoluție și paralelismul axei',
    subtitle:
      'Rotește liber traiectoria și Pământul, cu mouse-ul sau cu degetul; înclinarea camerei rămâne limitată pentru ca Polul Nord să stea deasupra Polului Sud.',
    badge: 'Proiecție 3D interactivă',
  },
  topdown: {
    title: 'Plan ecliptic (Vedere de sus) — Orbita eliptică și Legea a II-a a lui Kepler',
    subtitle:
      'Privire de deasupra Polului Nord ecliptic: revoluție antiorară, Periheliu (ianuarie) și Afeliu (iulie).',
    badge: 'Plan ecliptic · Pol Nord sus',
  },
  sideview: {
    title: 'Plan lateral (Secțiune axială) — Înclinarea de 23°26′ față de ecliptică',
    subtitle:
      'Vedere din planul orbitei: aceeași înclinare a axei expune emisfera nordică în iunie și o ferește în decembrie.',
    badge: 'Secțiune ecuatorial–ecliptică',
  },
  earthrays: {
    title: 'Plan terestru — Raze solare paralele, terminator și latitudine',
    subtitle:
      'Apropiere pe glob: observă cercurile polare, tropicele, unghiul razelor și zona iluminată de 24 h / 0 h.',
    badge: 'Secțiune terestră live',
  },
};

const LAT_PRESETS = [
  { label: 'Polul Nord (90°N)', lat: 90 },
  { label: 'Cercul Polar (66,5°N)', lat: 66.56 },
  { label: 'România (45°N)', lat: 45 },
  { label: 'Tropicul Racului (23,4°N)', lat: 23.44 },
  { label: 'Ecuator (0°)', lat: 0 },
  { label: 'Emisfera Sudică (45°S)', lat: -45 },
];

export const OrbitCanvas: React.FC<OrbitCanvasProps> = ({
  snapshot,
  viewPlane,
  latitudeDeg,
  isPlaying,
  preferences,
  onSelectDay,
  onLatitudeChange,
}) => {
  const language = useLessonLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Camera state for oblique3d drag rotation
  const [camYaw, setCamYaw] = useState<number>(CAMERA_DEFAULT_YAW);
  const [camPitch, setCamPitch] = useState<number>(CAMERA_DEFAULT_PITCH);
  const [showGhostSolstices, setShowGhostSolstices] = useState<boolean>(true);
  const dragRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
  }>({ active: false, lastX: 0, lastY: 0 });

  // Store clickable milestone screen positions for canvas hit-testing
  const milestoneHitsRef = useRef<
    Array<{ day: number; x: number; y: number; r: number }>
  >([]);

  const animTimeRef = useRef<number>(0);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      animTimeRef.current += dt;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(320, Math.floor(rect.width));
        const h = Math.max(380, Math.floor(rect.height));

        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          drawScene(ctx, w, h, animTimeRef.current);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    const drawScene = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      t: number
    ) => {
      // Deep space background
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bgGrad.addColorStop(0, '#0B162E');
      bgGrad.addColorStop(0.55, '#060D1E');
      bgGrad.addColorStop(1, '#030712');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (const s of STARS) {
        const twinkle = 0.75 + 0.25 * Math.sin(t * 1.4 + s.twinklePhase);
        ctx.fillStyle = `rgba(226, 238, 255, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      milestoneHitsRef.current = [];

      if (viewPlane === 'oblique3d') {
        drawOblique3D(ctx, w, h, t);
      } else if (viewPlane === 'topdown') {
        drawTopDown(ctx, w, h, t);
      } else if (viewPlane === 'sideview') {
        drawSideView(ctx, w, h, t);
      } else {
        drawEarthRaysView(ctx, w, h, t);
      }
    };

    // Helper: draw glowing Sun
    const drawSun = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      radius: number,
      t: number
    ) => {
      // Outer corona
      const corona = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 3.1);
      corona.addColorStop(0, 'rgba(255, 224, 110, 0.75)');
      corona.addColorStop(0.35, 'rgba(251, 168, 45, 0.26)');
      corona.addColorStop(0.7, 'rgba(245, 110, 20, 0.08)');
      corona.addColorStop(1, 'rgba(245, 110, 20, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(x, y, radius * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Animated subtle solar rays
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.12);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const len = radius * (1.45 + 0.12 * Math.sin(t * 2.5 + i));
        ctx.strokeStyle = 'rgba(255, 212, 96, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 1.05, Math.sin(a) * radius * 1.05);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.restore();

      // Sun sphere
      const sunBody = ctx.createRadialGradient(
        x - radius * 0.25,
        y - radius * 0.25,
        radius * 0.1,
        x,
        y,
        radius
      );
      sunBody.addColorStop(0, '#FFFBE0');
      sunBody.addColorStop(0.45, '#FFD147');
      sunBody.addColorStop(0.85, '#F59E0B');
      sunBody.addColorStop(1, '#D97706');
      ctx.fillStyle = sunBody;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    // Helper: draw rich Earth globe at (ex, ey) with explicit 2D projected tilt and sun direction
    const drawMiniEarth = (
      ctx: CanvasRenderingContext2D,
      ex: number,
      ey: number,
      r: number,
      sunX: number,
      sunY: number,
      axisScreenDx: number,
      axisScreenDy: number,
      spinPhase: number,
      opacity = 1,
      showDetails = true
    ) => {
      ctx.save();
      ctx.globalAlpha = opacity;

      // Atmosphere glow
      const atmo = ctx.createRadialGradient(ex, ey, r * 0.85, ex, ey, r * 1.38);
      atmo.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
      atmo.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(ex, ey, r * 1.38, 0, Math.PI * 2);
      ctx.fill();

      // Clip to globe circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.clip();

      // Ocean base
      const oceanGrad = ctx.createRadialGradient(
        ex - r * 0.28,
        ey - r * 0.28,
        r * 0.15,
        ex,
        ey,
        r
      );
      oceanGrad.addColorStop(0, '#38BDF8');
      oceanGrad.addColorStop(0.55, '#0284C7');
      oceanGrad.addColorStop(1, '#0F3D6E');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(ex - r, ey - r, r * 2, r * 2);

      // Stylized rotating continents aligned with axis tilt
      const axisAngle = Math.atan2(axisScreenDy, axisScreenDx) + Math.PI / 2;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(axisAngle);

      const shift = ((spinPhase % (Math.PI * 2)) / (Math.PI * 2)) * r * 2.2;
      const drawContinent = (cxOff: number, cyOff: number, rx: number, ry: number, rot: number) => {
        for (const wrap of [-r * 2.2, 0, r * 2.2]) {
          const px = cxOff + shift + wrap;
          if (px > -r * 1.5 && px < r * 1.5) {
            ctx.save();
            ctx.translate(px, cyOff);
            ctx.rotate(rot);
            ctx.fillStyle = '#4ADE80';
            ctx.globalAlpha = opacity * 0.72;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      };

      drawContinent(-r * 0.3, -r * 0.25, r * 0.38, r * 0.24, 0.2);
      drawContinent(r * 0.35, r * 0.15, r * 0.28, r * 0.32, -0.3);
      drawContinent(-r * 0.6, r * 0.2, r * 0.22, r * 0.28, 0.4);
      drawContinent(r * 0.75, -r * 0.32, r * 0.34, r * 0.2, -0.15);

      // Ice caps (North & South)
      ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
      ctx.fillRect(-r, -r, r * 2, r * 0.22);
      ctx.fillRect(-r, r * 0.8, r * 2, r * 0.22);

      // Equator & Tropics lines if enabled
      if (preferences.showEquatorAndTropics && showDetails) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.stroke();

        const tropicY = Math.sin(AXIAL_TILT_RAD) * r;
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-r, -tropicY);
        ctx.lineTo(r, -tropicY);
        ctx.moveTo(-r, tropicY);
        ctx.lineTo(r, tropicY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // Day / Night Terminator shading facing away from Sun
      const dirX = sunX - ex;
      const dirY = sunY - ey;
      const sunAngle = Math.atan2(dirY, dirX);
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(sunAngle);
      const nightGrad = ctx.createLinearGradient(r * 0.18, 0, -r * 0.85, 0);
      nightGrad.addColorStop(0, 'rgba(3, 7, 18, 0)');
      nightGrad.addColorStop(0.28, 'rgba(6, 14, 34, 0.55)');
      nightGrad.addColorStop(1, 'rgba(2, 6, 18, 0.88)');
      ctx.fillStyle = nightGrad;
      ctx.fillRect(-r - 2, -r - 2, r * 2 + 4, r * 2 + 4);

      // Subtle sunlit golden rim
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r - 1, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.restore();

      ctx.restore(); // end globe clip

      // Crisp outer ring
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.stroke();

      // N-S Axis Rod
      if (preferences.showAxialTiltGuide) {
        const len = r * 1.65;
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = showDetails ? 2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(ex - axisScreenDx * len, ey - axisScreenDy * len);
        ctx.lineTo(ex + axisScreenDx * len, ey + axisScreenDy * len);
        ctx.stroke();

        // North pole tip triangle
        const nx = ex + axisScreenDx * len;
        const ny = ey + axisScreenDy * len;
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(nx, ny, showDetails ? 3.2 : 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (showDetails && preferences.showLabels) {
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FDE047';
          ctx.fillText('N', nx + 5, ny + 3);
          ctx.fillStyle = '#94A3B8';
          ctx.fillText('S', ex - axisScreenDx * len - 12, ey - axisScreenDy * len + 4);
        }
      }

      ctx.restore();
    };

    // Helper: Compute heliocentric 3D point for a given dayOfYear
    const getOrbitPos3D = (day: number, orbitRadius: number) => {
      const M = ((2 * Math.PI) / 365.2422) * (day - 3);
      const e = preferences.exaggerateOrbitEccentricity ? 0.24 : ORBIT_ECCENTRICITY;
      const eqCenter = 2 * e * Math.sin(M);
      const nu = M + eqCenter;
      const perihelionSolarLon = 283.3;
      const lambdaDeg = (perihelionSolarLon + (nu * 180) / Math.PI) % 360;
      const thetaRad = ((lambdaDeg + 90) * Math.PI) / 180;
      const rFactor = (1 - e * e) / (1 + e * Math.cos(nu));
      const r = orbitRadius * rFactor;
      return {
        x: r * Math.cos(thetaRad),
        y: r * Math.sin(thetaRad),
        z: 0,
        thetaRad,
        lambdaDeg,
      };
    };

    // =========================================================================
    // VIEW 1: OBLIQUE 3D INTERACTIVE ORBIT
    // =========================================================================
    const drawOblique3D = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      t: number
    ) => {
      const cx = w * 0.5;
      const cy = h * 0.54;
      const orbitR = Math.min(w * 0.36, h * 0.42);

      // Project 3D (x, y, z) -> 2D screen with camYaw & camPitch
      const project = (x: number, y: number, z: number) => {
        const cosY = Math.cos(camYaw);
        const sinY = Math.sin(camYaw);
        const x1 = x * cosY - y * sinY;
        const y1 = x * sinY + y * cosY;

        const cosP = Math.cos(camPitch);
        const sinP = Math.sin(camPitch);
        const y2 = y1 * cosP - z * sinP;
        const z2 = y1 * sinP + z * cosP;

        const perspective = 900 / (900 - z2);
        return {
          sx: cx + x1 * perspective,
          // Camera Y is upward; Canvas Y is downward. Flip it so increasing
          // orbital longitude remains counterclockwise when viewed from +Z.
          sy: cy - y2 * perspective,
          depth: z2,
          scale: perspective,
        };
      };

      // Draw seasonal orbital arcs
      const seasonColors = [
        { start: 79, end: 172, color: 'rgba(52, 211, 153, 0.55)', label: 'Primăvară (N)' },
        { start: 172, end: 265, color: 'rgba(251, 191, 36, 0.65)', label: 'Vară (N)' },
        { start: 265, end: 355, color: 'rgba(251, 146, 60, 0.55)', label: 'Toamnă (N)' },
        { start: 355, end: 444, color: 'rgba(96, 165, 250, 0.55)', label: 'Iarnă (N)' },
      ];

      // Subtle ecliptic plane grid ellipse
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      for (const frac of [0.35, 0.68]) {
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const ang = (i / 72) * Math.PI * 2;
          const pt = project(Math.cos(ang) * orbitR * frac, Math.sin(ang) * orbitR * frac, 0);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // Colored orbital segments
      for (const seg of seasonColors) {
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const steps = 36;
        for (let i = 0; i <= steps; i++) {
          const d = seg.start + ((seg.end - seg.start) * i) / steps;
          const pos = getOrbitPos3D(d, orbitR);
          const p = project(pos.x, pos.y, pos.z);
          if (i === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }

      // 3D Axis vector in space: constant parallel direction (sin ε, 0, cos ε)
      const axisVec = {
        x: Math.sin(AXIAL_TILT_RAD),
        y: 0,
        z: Math.cos(AXIAL_TILT_RAD),
      };

      const projectAxis2D = (ox: number, oy: number, oz: number) => {
        const p0 = project(ox, oy, oz);
        const p1 = project(ox + axisVec.x * 40, oy + axisVec.y * 40, oz + axisVec.z * 40);
        const dx = p1.sx - p0.sx;
        const dy = p1.sy - p0.sy;
        const mag = Math.hypot(dx, dy) || 1;
        return { dx: dx / mag, dy: dy / mag };
      };

      const sunProj = project(0, 0, 0);
      const curPos = getOrbitPos3D(snapshot.dayOfYear, orbitR);
      const earthProj = project(curPos.x, curPos.y, curPos.z);

      // Prepare renderables sorted by depth (painter's algorithm)
      type DrawJob = { depth: number; draw: () => void };
      const jobs: DrawJob[] = [];

      // Sun job
      jobs.push({
        depth: sunProj.depth,
        draw: () => {
          drawSun(ctx, sunProj.sx, sunProj.sy, 26 * sunProj.scale, t);
          if (preferences.showLabels) {
            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = '#FDE68A';
            ctx.textAlign = 'center';
          ctx.fillText(translate('SOARE', language), sunProj.sx, sunProj.sy + 42 * sunProj.scale);
            ctx.textAlign = 'left';
          }
        },
      });

      // Milestone markers + optional ghost Earths
      const cardinalDays = [79, 172, 265, 355];
      for (const kd of KEY_DATES) {
        const pos = getOrbitPos3D(kd.day, orbitR);
        const p = project(pos.x, pos.y, pos.z);
        const isCardinal = cardinalDays.includes(kd.day);

        jobs.push({
          depth: p.depth - 5,
          draw: () => {
            if (isCardinal && showGhostSolstices && Math.abs(snapshot.dayOfYear - kd.day) > 14) {
              const ax2d = projectAxis2D(pos.x, pos.y, pos.z);
              drawMiniEarth(
                ctx,
                p.sx,
                p.sy,
                14 * p.scale,
                sunProj.sx,
                sunProj.sy,
                ax2d.dx,
                ax2d.dy,
                t * 0.4,
                0.34,
                false
              );
            }

            ctx.fillStyle = isCardinal ? '#F59E0B' : '#38BDF8';
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, isCardinal ? 5.5 : 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#040A18';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            milestoneHitsRef.current.push({
              day: kd.day,
              x: p.sx,
              y: p.sy,
              r: 18,
            });

            if (preferences.showLabels) {
              ctx.font = isCardinal
                ? '600 11px "Plus Jakarta Sans", sans-serif'
                : '500 10px "JetBrains Mono", monospace';
              ctx.fillStyle = isCardinal ? '#F8FAFC' : '#7DD3FC';
              ctx.textAlign = 'center';
              const yOff = isCardinal ? 24 : -12;
              ctx.fillText(lessonDate(kd.short, language), p.sx, p.sy + yOff);
              if (isCardinal) {
                ctx.font = '400 10px "DM Sans", sans-serif';
                ctx.fillStyle = '#94A3B8';
                ctx.fillText(translate(kd.title, language), p.sx, p.sy + 37);
              }
              ctx.textAlign = 'left';
            }
          },
        });
      }

      // Active Earth + Sun-Earth beam job
      jobs.push({
        depth: earthProj.depth,
        draw: () => {
          // Sun-Earth connecting ray line
          if (preferences.showSolarRays) {
            ctx.save();
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.32)';
            ctx.setLineDash([5, 5]);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(sunProj.sx, sunProj.sy);
            ctx.lineTo(earthProj.sx, earthProj.sy);
            ctx.stroke();
            ctx.setLineDash([]);

            // Animated energy pulses along the ray
            const pulseCount = 4;
            for (let i = 0; i < pulseCount; i++) {
              const f = ((t * 0.45 + i / pulseCount) % 1);
              const px = sunProj.sx + (earthProj.sx - sunProj.sx) * f;
              const py = sunProj.sy + (earthProj.sy - sunProj.sy) * f;
              ctx.fillStyle = 'rgba(253, 224, 71, 0.8)';
              ctx.beginPath();
              ctx.arc(px, py, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Velocity tangent arrow (counter-clockwise)
          const ahead = getOrbitPos3D(snapshot.dayOfYear + 6, orbitR);
          const aheadProj = project(ahead.x, ahead.y, ahead.z);
          const vx = aheadProj.sx - earthProj.sx;
          const vy = aheadProj.sy - earthProj.sy;
          const vMag = Math.hypot(vx, vy) || 1;
          const arrowLen = 38 * earthProj.scale;
          const axEnd = earthProj.sx + (vx / vMag) * arrowLen;
          const ayEnd = earthProj.sy + (vy / vMag) * arrowLen;

          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(earthProj.sx, earthProj.sy);
          ctx.lineTo(axEnd, ayEnd);
          ctx.stroke();

          // Arrowhead
          const ang = Math.atan2(vy, vx);
          ctx.fillStyle = '#34D399';
          ctx.beginPath();
          ctx.moveTo(axEnd, ayEnd);
          ctx.lineTo(axEnd - 7 * Math.cos(ang - 0.45), ayEnd - 7 * Math.sin(ang - 0.45));
          ctx.lineTo(axEnd - 7 * Math.cos(ang + 0.45), ayEnd - 7 * Math.sin(ang + 0.45));
          ctx.closePath();
          ctx.fill();

          const ax2d = projectAxis2D(curPos.x, curPos.y, curPos.z);
          const spin = isPlaying ? t * 2.5 : snapshot.dayOfYear * 0.6;
          drawMiniEarth(
            ctx,
            earthProj.sx,
            earthProj.sy,
            23 * earthProj.scale,
            sunProj.sx,
            sunProj.sy,
            ax2d.dx,
            ax2d.dy,
            spin,
            1,
            true
          );

          if (preferences.showLabels) {
            ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.fillText(
            `${translate('Pământ', language)} · ${lessonDate(snapshot.shortDate, language)}`,
              earthProj.sx,
              earthProj.sy - 36 * earthProj.scale
            );
            ctx.textAlign = 'left';
          }
        },
      });

      jobs.sort((a, b) => a.depth - b.depth);
      for (const job of jobs) {
        job.draw();
      }

      // Polaris directional badge top-right of orbital canvas
      if (preferences.showAxialTiltGuide) {
        const axRef = projectAxis2D(0, 0, 0);
        const bx = w - 108;
        const by = 78;
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx - 42, by - 26, 134, 52, 8);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx - 22, by + 12);
        ctx.lineTo(bx - 22 + axRef.dx * 24, by + 12 + axRef.dy * 24);
        ctx.stroke();

        ctx.fillStyle = '#FDE047';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText('★ Polaris', bx - 2, by - 4);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '400 10px "DM Sans", sans-serif';
        ctx.fillText(translate('Axă paralelă 23°26′', language), bx - 2, by + 12);
        ctx.restore();
      }
    };

    // =========================================================================
    // VIEW 2: TOP-DOWN ECLIPTIC PLAN (ABOVE NORTH ECLIPTIC POLE)
    // =========================================================================
    const drawTopDown = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      t: number
    ) => {
      const cx = w * 0.5;
      const cy = h * 0.53;
      const orbitR = Math.min(w * 0.34, h * 0.37);

      // Angle grid & ecliptic longitude circles
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (const rScale of [0.4, 0.7, 1.0]) {
        ctx.beginPath();
        ctx.arc(cx, cy, orbitR * rScale, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crosshairs (Solstice & Equinox axes)
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx - orbitR * 1.18, cy);
      ctx.lineTo(cx + orbitR * 1.18, cy);
      ctx.moveTo(cx, cy - orbitR * 1.15);
      ctx.lineTo(cx, cy + orbitR * 1.15);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw actual orbital ellipse (Note: top-down canvas has +Y downward, so negate Y so CCW looks CCW!)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let d = 1; d <= 365; d += 2) {
        const p = getOrbitPos3D(d, orbitR);
        const sx = cx + p.x;
        const sy = cy - p.y;
        if (d === 1) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.stroke();

      // Sun at focus (0,0)
      drawSun(ctx, cx, cy, 24, t);

      // Counter-clockwise direction arrows around orbit
      for (const angDeg of [45, 135, 225, 315]) {
        const a = (angDeg * Math.PI) / 180;
        const ax = cx + Math.cos(a) * (orbitR * 1.07);
        const ay = cy - Math.sin(a) * (orbitR * 1.07);
        const tang = -a - Math.PI / 2; // CCW in screen space where Y is flipped
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(tang);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(-5, -4);
        ctx.lineTo(-5, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Key dates markers
      for (const kd of KEY_DATES) {
        const p = getOrbitPos3D(kd.day, orbitR);
        const sx = cx + p.x;
        const sy = cy - p.y;
        const isApsis = kd.id === 'perihelion' || kd.id === 'aphelion';

        ctx.fillStyle = isApsis ? '#38BDF8' : '#F59E0B';
        ctx.beginPath();
        ctx.arc(sx, sy, isApsis ? 4.5 : 6, 0, Math.PI * 2);
        ctx.fill();

        milestoneHitsRef.current.push({ day: kd.day, x: sx, y: sy, r: 18 });

        if (preferences.showLabels) {
          const outDirX = p.x / orbitR;
          const outDirY = -p.y / orbitR;
          const lx = sx + outDirX * (isApsis ? 42 : 34);
          const ly = sy + outDirY * (isApsis ? 32 : 28);
          ctx.textAlign = 'center';
          ctx.font = isApsis
            ? '600 10px "JetBrains Mono", monospace'
            : '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = isApsis ? '#7DD3FC' : '#FDE68A';
          ctx.fillText(translate(kd.title, language), lx, ly);
          ctx.font = '400 10px "DM Sans", sans-serif';
          ctx.fillStyle = '#94A3B8';
          ctx.fillText(
            isApsis
                ? kd.id === 'perihelion'
                  ? language === 'en' ? '147.1 million km · 30.3 km/s' : '147,1 mil. km · 30,3 km/s'
                  : language === 'en' ? '152.1 million km · 29.3 km/s' : '152,1 mil. km · 29,3 km/s'
              : lessonDate(kd.label, language),
            lx,
            ly + 13
          );
          ctx.textAlign = 'left';
        }
      }

      // Current Earth position
      const cur = getOrbitPos3D(snapshot.dayOfYear, orbitR);
      const ex = cx + cur.x;
      const ey = cy - cur.y;

      // Radius vector line
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Polar projection: the axial poles are displaced by sin(ε), and latitude
      // circles become ellipses when viewed from above the ecliptic.
      const earthR = 20;
      const sinTilt = Math.sin(AXIAL_TILT_RAD);
      const cosTilt = Math.cos(AXIAL_TILT_RAD);
      ctx.save();
      ctx.beginPath();
      ctx.arc(ex, ey, earthR, 0, Math.PI * 2);
      ctx.clip();
      const polarOcean = ctx.createRadialGradient(ex - 5, ey - 6, 2, ex, ey, earthR);
      polarOcean.addColorStop(0, '#38BDF8');
      polarOcean.addColorStop(1, '#075985');
      ctx.fillStyle = polarOcean;
      ctx.fillRect(ex - earthR, ey - earthR, earthR * 2, earthR * 2);

      const sunAngle = Math.atan2(cy - ey, cx - ex);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.arc(ex, ey, earthR, sunAngle + Math.PI / 2, sunAngle + Math.PI * 1.5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
      ctx.fill();

      if (preferences.showEquatorAndTropics) {
        for (const latitudeDeg of [-66.56, -23.44, 0, 23.44, 66.56]) {
          const latitude = (latitudeDeg * Math.PI) / 180;
          const centerX = ex + earthR * Math.sin(latitude) * sinTilt;
          ctx.beginPath();
          ctx.ellipse(centerX, ey, earthR * Math.cos(latitude) * cosTilt, earthR * Math.cos(latitude), 0, 0, Math.PI * 2);
          ctx.strokeStyle = latitudeDeg === 0 ? 'rgba(250,204,21,0.9)' : 'rgba(251,146,60,0.75)';
          ctx.lineWidth = latitudeDeg === 0 ? 1.2 : 0.9;
          ctx.setLineDash(latitudeDeg === 0 ? [] : [2, 2]);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ex, ey, earthR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(ex + earthR * sinTilt, ey, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Ecliptic longitude readout
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.roundRect(18, 66, 210, 56, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#7DD3FC';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(`${translate('λ ecliptică:', language)} ${snapshot.eclipticLongitudeDeg.toFixed(1)}°`, 28, 88);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(
        `r = ${snapshot.distanceMillionKm.toFixed(1)} ${language === 'en' ? 'million km' : 'mil. km'} · v = ${snapshot.orbitalSpeedKmS.toFixed(2)} km/s`,
        28,
        108
      );
    };

    // =========================================================================
    // VIEW 3: SIDE VIEW (EDGE-ON ECLIPTIC CROSS SECTION)
    // =========================================================================
    const drawSideView = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      t: number
    ) => {
      const cx = w * 0.5;
      const cy = h * 0.54;
      const halfSpan = Math.min(w * 0.36, 300);

      // Ecliptic plane horizontal line
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(cx - halfSpan - 50, cy);
      ctx.lineTo(cx + halfSpan + 50, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(125, 211, 252, 0.75)';
      ctx.fillText(translate('Planul eclipticii (0°)', language), cx - halfSpan - 44, cy - 10);

      // Draw Sun at center
      drawSun(ctx, cx, cy, 28, t);

      // Draw subtle ghost Earths at left (-halfSpan, June 21) and right (+halfSpan, Dec 21)
      const tiltDx = Math.sin(AXIAL_TILT_RAD);
      const tiltDy = -Math.cos(AXIAL_TILT_RAD); // Upward-right tilt in screen space!

      const juneX = cx - halfSpan;
      const decX = cx + halfSpan;

      // Ghost June 21
      if (Math.abs(snapshot.dayOfYear - 172) > 10) {
        drawMiniEarth(ctx, juneX, cy, 26, cx, cy, tiltDx, tiltDy, t * 0.4, 0.32, false);
      }
      // Ghost Dec 21
      if (Math.abs(snapshot.dayOfYear - 355) > 10) {
        drawMiniEarth(ctx, decX, cy, 26, cx, cy, tiltDx, tiltDy, t * 0.4, 0.32, false);
      }

      // Clickable milestone buttons on left/center/right
      milestoneHitsRef.current.push(
        { day: 172, x: juneX, y: cy, r: 30 },
        { day: 355, x: decX, y: cy, r: 30 }
      );

      // Current Earth X position in side-view: cos(theta) = -sin(lambda)
      const cur = getOrbitPos3D(snapshot.dayOfYear, halfSpan);
      const ex = cx + cur.x;
      const ey = cy;
      // Depth factor (cur.y > 0 is behind/far, cur.y < 0 is in front of Sun)
      const depthScale = 1 + (-cur.y / halfSpan) * 0.16;
      const earthR = 32 * depthScale;

      // Incoming solar rays from Sun to current Earth
      if (preferences.showSolarRays && Math.abs(ex - cx) > 35) {
        const dir = ex > cx ? 1 : -1;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
        ctx.lineWidth = 1.6;
        for (const dy of [-earthR * 0.65, 0, earthR * 0.65]) {
          ctx.beginPath();
          ctx.moveTo(cx + dir * 34, cy + dy * 0.5);
          ctx.lineTo(ex - dir * (earthR + 4), ey + dy);
          ctx.stroke();
        }
      }

      // Perpendicular vertical guide through Earth to clearly show 23°26' angle!
      if (preferences.showAxialTiltGuide) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ex, ey - earthR * 1.85);
        ctx.lineTo(ex, ey + earthR * 1.85);
        ctx.stroke();
        ctx.setLineDash([]);

        // Angle arc between vertical and tilted axis
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ex, ey, earthR * 1.32, -Math.PI / 2, -Math.PI / 2 + AXIAL_TILT_RAD);
        ctx.stroke();

        ctx.fillStyle = '#FBBF24';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText('23°26′', ex - earthR * 0.55, ey - earthR * 1.42);
        ctx.textAlign = 'left';
      }

      drawMiniEarth(
        ctx,
        ex,
        ey,
        earthR,
        cx,
        cy,
        tiltDx,
        tiltDy,
        isPlaying ? t * 2.5 : snapshot.dayOfYear * 0.6,
        1,
        true
      );

      // Explanatory annotations on Left & Right
      if (preferences.showLabels) {
        ctx.textAlign = 'center';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#FDE68A';
        ctx.fillText(translate('21 iunie · Solstițiul de vară (N)', language), juneX, cy + 72);
        ctx.font = '400 11px "DM Sans", sans-serif';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(translate('Polul Nord înclinat SPRE Soare', language), juneX, cy + 88);

        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#93C5FD';
        ctx.fillText(translate('21 decembrie · Solstițiul de iarnă (N)', language), decX, cy + 72);
        ctx.font = '400 11px "DM Sans", sans-serif';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(translate('Polul Nord înclinat OPUS Soarelui', language), decX, cy + 88);
        ctx.textAlign = 'left';
      }
    };

    // =========================================================================
    // VIEW 4: CLOSE-UP EARTH + PARALLEL SOLAR RAYS & LATITUDE GEOMETRY
    // =========================================================================
    const drawEarthRaysView = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      t: number
    ) => {
      const gx = w * 0.56;
      const gy = h * 0.52;
      const R = Math.min(w * 0.24, h * 0.34, 155);

      // Parallel golden sunlight beams coming from LEFT
      if (preferences.showSolarRays) {
        const rayCount = 9;
        for (let i = 0; i < rayCount; i++) {
          const frac = -0.88 + (i / (rayCount - 1)) * 1.76;
          const ry = gy + frac * R;
          const hitX = gx - Math.sqrt(Math.max(0, R * R - (ry - gy) * (ry - gy)));

          const rayGrad = ctx.createLinearGradient(20, ry, hitX, ry);
          rayGrad.addColorStop(0, 'rgba(253, 224, 71, 0.08)');
          rayGrad.addColorStop(0.6, 'rgba(251, 191, 36, 0.45)');
          rayGrad.addColorStop(1, 'rgba(253, 224, 71, 0.85)');

          ctx.strokeStyle = rayGrad;
          ctx.lineWidth = Math.abs(frac) < 0.05 ? 2.6 : 1.6;
          ctx.beginPath();
          ctx.moveTo(24, ry);
          ctx.lineTo(hitX, ry);
          ctx.stroke();

          // Photon wave arrow
          const px = 28 + ((t * 95 + i * 28) % Math.max(40, hitX - 42));
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(px, ry, 2.3, 0, Math.PI * 2);
          ctx.fill();

          // Arrowhead at Earth's surface
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(hitX - 1, ry);
          ctx.lineTo(hitX - 8, ry - 3.5);
          ctx.lineTo(hitX - 8, ry + 3.5);
          ctx.closePath();
          ctx.fill();
        }

        ctx.save();
        ctx.fillStyle = '#FDE047';
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`☀ ${translate('Raze solare paralele', language)}`, 26, gy - R - 18);
        ctx.font = '400 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(`I = ${snapshot.solarConstantWm2.toFixed(0)} W/m²`, 26, gy - R - 3);
        ctx.restore();
      }

      // Tilt angle of axis relative to vertical in Sun-facing plane = solarDeclination!
      // Positive declination (+23.4° on Jun 21): North Pole tilts LEFT (toward incoming Sun rays from left)
      const declRad = (snapshot.solarDeclinationDeg * Math.PI) / 180;
      const axisDx = -Math.sin(declRad);
      const axisDy = -Math.cos(declRad);

      // Draw Globe (Sun is far to the left at gx - 10000)
      drawMiniEarth(
        ctx,
        gx,
        gy,
        R,
        gx - 10000,
        gy,
        axisDx,
        axisDy,
        isPlaying ? t * 1.4 : snapshot.dayOfYear * 0.4,
        1,
        false
      );

      // Draw crisp Terminator vertical line (since rays come horizontally from left!)
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(gx, gy - R - 10);
      ctx.lineTo(gx, gy + R + 10);
      ctx.stroke();
      ctx.setLineDash([]);
      if (preferences.showLabels) {
        ctx.fillStyle = '#FB923C';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
      ctx.fillText(translate('Terminator (zi / noapte)', language), gx, gy + R + 24);
        ctx.textAlign = 'left';
      }
      ctx.restore();

      // Draw rotated latitude circles (Polar circles, Tropics, Equator)
      const axisAngle = Math.atan2(axisDy, axisDx) + Math.PI / 2;
      const drawLatitudeLine = (
        latDeg: number,
        color: string,
        label: string,
        dashed = true
      ) => {
        const latR = (latDeg * Math.PI) / 180;
        const yOff = -Math.sin(latR) * R;
        const halfChord = Math.cos(latR) * R;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(axisAngle);
        ctx.strokeStyle = color;
        ctx.lineWidth = latDeg === 0 ? 1.8 : 1.2;
        if (dashed) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(-halfChord, yOff);
        ctx.lineTo(halfChord, yOff);
        ctx.stroke();
        ctx.setLineDash([]);

        if (preferences.showLabels) {
          ctx.fillStyle = color;
          ctx.font = '500 10px "JetBrains Mono", monospace';
          ctx.fillText(label, halfChord + 8, yOff + 3);
        }
        ctx.restore();
      };

      if (preferences.showEquatorAndTropics) {
        drawLatitudeLine(66.56, 'rgba(125, 211, 252, 0.85)', 'Cerc Polar N (66°34′)');
        drawLatitudeLine(23.44, 'rgba(251, 191, 36, 0.85)', 'Tropic Rac (23°26′N)');
        drawLatitudeLine(0, 'rgba(253, 224, 71, 0.95)', 'Ecuator (0°)', false);
        drawLatitudeLine(-23.44, 'rgba(251, 146, 60, 0.8)', 'Tropic Capr. (23°26′S)');
        drawLatitudeLine(-66.56, 'rgba(125, 211, 252, 0.75)', 'Cerc Polar S (66°34′)');
      }

      // Highlight selected observer latitude on the sunlit (left) meridian at solar noon!
      const selLatRad = (latitudeDeg * Math.PI) / 180;
      // Point on the left (noon) limb of Earth in tilted coordinates: (-cos(lat)*R, -sin(lat)*R)
      const localX = -Math.cos(selLatRad) * R;
      const localY = -Math.sin(selLatRad) * R;
      const rotCos = Math.cos(axisAngle);
      const rotSin = Math.sin(axisAngle);
      const ptX = gx + localX * rotCos - localY * rotSin;
      const ptY = gy + localX * rotSin + localY * rotCos;

      // Surface normal at observer point (pointing outward from Earth center)
      const normX = (ptX - gx) / R;
      const normY = (ptY - gy) / R;

      // Tangent horizon line at observer point
      const tangX = -normY;
      const tangY = normX;
      ctx.save();
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ptX - tangX * 34, ptY - tangY * 34);
      ctx.lineTo(ptX + tangX * 34, ptY + tangY * 34);
      ctx.stroke();

      // Sun ray hitting exact observer point from left (-1, 0)
      if (ptX <= gx + 1) {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ptX - 58, ptY);
        ctx.lineTo(ptX, ptY);
        ctx.stroke();
      }

      // Observer pin
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ptX, ptY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Label next to observer pin
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      const sideTextX = ptX - 18;
      ctx.textAlign = 'right';
      ctx.fillText(
        `φ = ${latitudeDeg >= 0 ? `${latitudeDeg.toFixed(0)}°N` : `${Math.abs(latitudeDeg).toFixed(0)}°S`}`,
        sideTextX,
        ptY - 12
      );
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText(
        `h = ${formatDegMin(snapshot.solarAltitudeDeg)} · ${formatHoursToHM(snapshot.dayLengthHours)}`,
        sideTextX,
        ptY + 3
      );
      ctx.textAlign = 'left';
      ctx.restore();

      // Subsolar point indicator (where ray hits at 90° perpendicular!)
      const subX = gx - R;
      const subY = gy;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(subX, subY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (preferences.showLabels) {
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FEF08A';
        ctx.textAlign = 'right';
        ctx.fillText(translate('Zenit 90°', language), subX - 10, subY - 8);
        ctx.textAlign = 'left';
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [snapshot, viewPlane, latitudeDeg, isPlaying, camYaw, camPitch, showGhostSolstices, preferences, language]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Check if user clicked on an orbital milestone marker
    for (const hit of milestoneHitsRef.current) {
      if (Math.hypot(px - hit.x, py - hit.y) <= hit.r) {
        onSelectDay(hit.day);
        return;
      }
    }

    if (viewPlane === 'oblique3d') {
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || viewPlane !== 'oblique3d') return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setCamYaw((prev) => {
      const next = (prev + dx * 0.0075) % CAMERA_FULL_TURN;
      return next < 0 ? next + CAMERA_FULL_TURN : next;
    });
    setCamPitch((prev) => Math.max(
      CAMERA_PITCH_LIMITS[0],
      Math.min(CAMERA_PITCH_LIMITS[1], prev + dy * 0.0075)
    ));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const meta = translateTree(PLANE_META[viewPlane], language);

  return (
    <div className="rounded-xl overflow-hidden bg-[#050B18] border border-[#17253F] text-white shadow-sm">
      {/* Top Overlay Header inside dark simulation container */}
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-2 border-b border-white/10 bg-[#071022]/80">
        <div>
          <h3 className="praxis-season-canvas-title text-sm md:text-[15px] font-semibold text-white tracking-tight" style={{ color: '#fff' }}>
            {meta.title}
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">{meta.subtitle}</p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 min-w-0">
          {viewPlane === 'oblique3d' && (
            <>
              <button
                type="button"
                onClick={() => setShowGhostSolstices((v) => !v)}
                aria-pressed={showGhostSolstices}
                title={translate('Arată sau ascunde pozițiile Pământului la echinocții și solstiții', language)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-normal min-w-0 cursor-pointer ${
                  showGhostSolstices
                    ? 'bg-[#0F4C3A]/60 border-emerald-500/40 text-emerald-200'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {translate('Repere pentru cele 4 anotimpuri', language)}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCamYaw(CAMERA_DEFAULT_YAW);
                  setCamPitch(CAMERA_DEFAULT_PITCH);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/5 border border-white/15 text-slate-200 hover:bg-white/10 transition-colors whitespace-normal min-w-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {translate('Reset cameră', language)}
              </button>
            </>
          )}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-[#0B2D48]/80 border border-sky-400/30 text-sky-200 whitespace-normal min-w-0">
            <Sparkles className="w-3 h-3 text-sky-300" />
            {meta.badge}
          </span>
        </div>
      </div>

      {/* Latitude selector bar specifically for Plan terestru */}
      {viewPlane === 'earthrays' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 bg-[#081226] border-b border-white/10 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-300 font-medium mr-1">{translate('Latitudine observator:', language)}</span>
            {LAT_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onLatitudeChange(p.lat)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  Math.abs(latitudeDeg - p.lat) < 0.2
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                {translate(p.label, language)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-emerald-300 tabular-nums">
            <span>φ = {latitudeDeg.toFixed(1)}°</span>
            <span>·</span>
            <span>{translate('Iradiație TOA:', language)} {snapshot.topOfAtmosphereIrradianceWm2.toFixed(0)} W/m²</span>
          </div>
        </div>
      )}

      {/* Main Canvas Stage */}
      <div
        ref={containerRef}
        className={`relative w-full h-[390px] md:h-[430px] select-none ${
          viewPlane === 'oblique3d' ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
        }`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={viewPlane === 'oblique3d' ? { touchAction: 'none' } : undefined}
          className="w-full h-full block"
        />
      </div>

      {/* Bottom Legend Strip inside dark box */}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 px-4 py-2.5 bg-[#060E1F] border-t border-white/10 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
          {translate('Axa N–S (23°26′) / Raze solare', language)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
          {translate('Sens revoluție (antiorar) / Orizont', language)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block" />
          {translate('Terminator (zi / noapte)', language)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
          {translate('Click pe reperele orbitale pentru salt rapid', language)}
        </span>
      </div>
    </div>
  );
};
