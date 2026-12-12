import { useEffect, useRef } from 'react';

interface WavePoint {
  x: number;
  y: number;
}

function buildWavePath(
  samples: number,
  t: number,
  baseHalfWidth: number,
  widthScale: number
): string {
  const startX = -160;
  const startY = -100;
  const endX = 1600;
  const endY = 1000;

  const dx = endX - startX;
  const dy = endY - startY;
  const len = Math.hypot(dx, dy);
  // Unit normal perpendicular to the top-left -> bottom-right diagonal
  const nx = -dy / len;
  const ny = dx / len;

  const upper: WavePoint[] = [];
  const lower: WavePoint[] = [];

  for (let i = 0; i <= samples; i++) {
    const s = i / samples; // 0..1 along diagonal
    const cx = startX + dx * s;
    const cy = startY + dy * s;

    // Traveling sinusoidal wave displacement (multiple crests/troughs moving top-left -> bottom-right)
    const waveOffset =
      88 * Math.sin(s * Math.PI * 4.2 - t * 1.45) +
      36 * Math.sin(s * Math.PI * 7.6 - t * 2.15 + 1.1);

    // Compressing & releasing spread modulation traveling along the wave
    const spreadPulse =
      0.66 +
      0.34 * Math.sin(s * Math.PI * 3.4 - t * 1.15) +
      0.16 * Math.cos(t * 0.95);

    const halfW = Math.max(16, baseHalfWidth * widthScale * spreadPulse);

    upper.push({
      x: cx + nx * (waveOffset + halfW),
      y: cy + ny * (waveOffset + halfW),
    });
    lower.push({
      x: cx + nx * (waveOffset - halfW),
      y: cy + ny * (waveOffset - halfW),
    });
  }

  let d = `M ${upper[0].x.toFixed(1)} ${upper[0].y.toFixed(1)}`;
  for (let i = 1; i < upper.length; i++) {
    d += ` L ${upper[i].x.toFixed(1)} ${upper[i].y.toFixed(1)}`;
  }
  for (let i = lower.length - 1; i >= 0; i--) {
    d += ` L ${lower[i].x.toFixed(1)} ${lower[i].y.toFixed(1)}`;
  }
  d += ' Z';
  return d;
}

export default function PurpleBlueWaveBackdrop({
  variant = 'full',
}: {
  variant?: 'full' | 'sidebar';
}) {
  const bluePathRef = useRef<SVGPathElement | null>(null);
  const purplePathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const baseHalfWidth = variant === 'sidebar' ? 165 : 185;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const renderFrame = (timeSec: number) => {
      if (bluePathRef.current) {
        bluePathRef.current.setAttribute(
          'd',
          buildWavePath(48, timeSec, baseHalfWidth, 1)
        );
      }
      if (purplePathRef.current) {
        // Small purple core (~22% of total wave spread) along the wavy center axis
        purplePathRef.current.setAttribute(
          'd',
          buildWavePath(48, timeSec, baseHalfWidth, 0.22)
        );
      }
    };

    renderFrame(0.6);
    if (reducedMotion) return;

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      renderFrame(t);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [variant]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#050508]"
    >
      {/* Blurred traveling diagonal wave: blue spread with small purple central axis */}
      <div
        className={`absolute inset-0 ${
          variant === 'sidebar'
            ? 'blur-[26px] opacity-90'
            : 'blur-[34px] opacity-95'
        }`}
      >
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <defs>
            {/* Cross-sectional gradient: blue spread fading outward from center */}
            <linearGradient
              id={`pbBlueSpread-${variant}`}
              x1="100%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.18" />
              <stop offset="22%" stopColor="#2563EB" stopOpacity="0.88" />
              <stop offset="46%" stopColor="#3B82F6" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#6366F1" stopOpacity="0.95" />
              <stop offset="54%" stopColor="#3B82F6" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#2563EB" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.18" />
            </linearGradient>

            {/* Tight, small purple gradient along the central wavy axis */}
            <linearGradient
              id={`pbSmallPurple-${variant}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#9333EA" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.92" />
            </linearGradient>
          </defs>

          <path
            ref={bluePathRef}
            fill={`url(#pbBlueSpread-${variant})`}
          />
          <path
            ref={purplePathRef}
            fill={`url(#pbSmallPurple-${variant})`}
          />
        </svg>
      </div>

      {/* Soft backdrop blur veil */}
      <div className="absolute inset-0 bg-black/15 backdrop-blur-[3px]" />
    </div>
  );
}
