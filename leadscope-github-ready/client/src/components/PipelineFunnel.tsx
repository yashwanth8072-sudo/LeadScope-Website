import { useState } from 'react';
import type { AnalyticsOverview } from '../types';

interface PipelineFunnelProps {
  funnel: AnalyticsOverview['funnel'];
  totalLeads: number;
  verifiedLeads: number;
  onStageClick?: (stageKey: string) => void;
}

export default function PipelineFunnel({
  funnel,
  totalLeads,
  verifiedLeads,
  onStageClick,
}: PipelineFunnelProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const stages = funnel.length
    ? funnel
    : [
        { stage: 'Researched', key: 'RESEARCHING', count: 0, percentage: 0 },
        { stage: 'Reviewed', key: 'REVIEWED', count: 0, percentage: 0 },
        { stage: 'Contacted', key: 'CONTACTED', count: 0, percentage: 0 },
        { stage: 'Converted', key: 'CONVERTED', count: 0, percentage: 0 },
      ];

  // Smooth layered funnel geometry matching the Elevio template wave chart
  const width = 680;
  const height = 210;
  const midY = 114;
  const xCoords = [110, 270, 430, 585];

  const getSpread = (pct: number, floor: number) =>
    Math.max(floor, Math.min(82, (pct / 100) * 76));

  const buildBandPath = (scale: number, minSpread: number) => {
    const pts = stages.map((s, idx) => ({
      x: xCoords[idx],
      spread: getSpread(s.percentage, minSpread) * scale,
    }));

    const startYTop = midY - pts[0].spread * 1.08;
    const startYBot = midY + pts[0].spread * 1.08;

    let topPath = `M 0 ${startYTop.toFixed(1)} C 48 ${startYTop.toFixed(1)}, 68 ${(
      midY - pts[0].spread
    ).toFixed(1)}, ${pts[0].x} ${(midY - pts[0].spread).toFixed(1)}`;

    for (let i = 0; i < pts.length - 1; i++) {
      const curr = pts[i];
      const next = pts[i + 1];
      const cx = (curr.x + next.x) / 2;
      const y1 = midY - curr.spread;
      const y2 = midY - next.spread;
      topPath += ` C ${cx} ${y1.toFixed(1)}, ${cx} ${y2.toFixed(1)}, ${next.x} ${y2.toFixed(1)}`;
    }

    const endSpread = Math.max(4, pts[pts.length - 1].spread * 0.42);
    topPath += ` C 630 ${(midY - pts[pts.length - 1].spread).toFixed(1)}, 655 ${(
      midY - endSpread
    ).toFixed(1)}, ${width} ${(midY - endSpread).toFixed(1)}`;

    let botPath = ` L ${width} ${(midY + endSpread).toFixed(1)} C 655 ${(
      midY + endSpread
    ).toFixed(1)}, 630 ${(midY + pts[pts.length - 1].spread).toFixed(1)}, ${
      pts[pts.length - 1].x
    } ${(midY + pts[pts.length - 1].spread).toFixed(1)}`;

    for (let i = pts.length - 1; i > 0; i--) {
      const curr = pts[i];
      const prev = pts[i - 1];
      const cx = (curr.x + prev.x) / 2;
      const y1 = midY + curr.spread;
      const y2 = midY + prev.spread;
      botPath += ` C ${cx} ${y1.toFixed(1)}, ${cx} ${y2.toFixed(1)}, ${prev.x} ${y2.toFixed(1)}`;
    }

    botPath += ` C 68 ${(midY + pts[0].spread).toFixed(1)}, 48 ${startYBot.toFixed(
      1
    )}, 0 ${startYBot.toFixed(1)} Z`;

    return topPath + botPath;
  };

  const verifiedRate = totalLeads > 0 ? Math.round((verifiedLeads / totalLeads) * 100) : 0;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#181614]">
            Lead discovery funnel
          </h2>
          <p className="text-xs text-slate-500">
            Live pipeline progression across active B2B prospects
          </p>
        </div>
        <div className="flex items-baseline gap-2.5">
          <span className="font-display text-3xl font-bold tracking-tight text-[#181614]">
            {totalLeads}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {verifiedRate}% verified
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[205px] w-full select-none"
          role="img"
          aria-label="Lead discovery funnel chart"
        >
          <defs>
            <linearGradient id="funnelGradOuter" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#BFDBFE" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0.65" />
            </linearGradient>
            <linearGradient id="funnelGradMid" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.52" />
              <stop offset="60%" stopColor="#60A5FA" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.62" />
            </linearGradient>
            <linearGradient id="funnelGradCore" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#3B82F6" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.88" />
            </linearGradient>
          </defs>

          {/* Subtle vertical divider guidelines */}
          {xCoords.map((x, idx) => (
            <line
              key={stages[idx].key}
              x1={x}
              y1={28}
              x2={x}
              y2={height - 10}
              stroke="#E2E8F0"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ))}

          {/* Stage Labels at top */}
          {stages.map((s, idx) => (
            <text
              key={s.key}
              x={xCoords[idx]}
              y={16}
              textAnchor="middle"
              className="fill-slate-600 text-[12px] font-medium"
            >
              {s.stage}
            </text>
          ))}

          {/* Layered Wave Bands */}
          <path d={buildBandPath(1.06, 18)} fill="url(#funnelGradOuter)" />
          <path d={buildBandPath(0.78, 13)} fill="url(#funnelGradMid)" />
          <path d={buildBandPath(0.52, 9)} fill="url(#funnelGradCore)" />

          {/* Interactive Percentage Pills */}
          {stages.map((s, idx) => {
            const x = xCoords[idx];
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={s.key}
                transform={`translate(${x}, ${midY})`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => onStageClick?.(s.key)}
              >
                <rect
                  x={-28}
                  y={-14}
                  width={56}
                  height={28}
                  rx={14}
                  fill={isHovered ? '#181614' : '#FFFFFF'}
                  stroke={isHovered ? '#181614' : '#DBEAFE'}
                  strokeWidth="1.5"
                />
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  className={`text-[12px] font-semibold ${
                    isHovered ? 'fill-white' : 'fill-[#181614]'
                  }`}
                >
                  {s.percentage}%
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && stages[hoveredIdx] && (
          <div className="pointer-events-none absolute bottom-2 right-2 rounded-lg bg-[#181614] px-3 py-1.5 text-xs text-white shadow-md">
            <span className="font-semibold">{stages[hoveredIdx].stage}:</span>{' '}
            {stages[hoveredIdx].count} of {totalLeads} active leads
          </div>
        )}
      </div>
    </div>
  );
}
