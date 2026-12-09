import React, { useId, useState } from 'react';
import type { AntennaId, RssiSample } from '../types/telemetry';

export const RssiTrendChart: React.FC<{ data: RssiSample[] }> = ({ data }) => {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 260;
  const h = 114;
  const padL = 32;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const minVal = -85;
  const maxVal = -40;

  const points = data.map((d, i) => {
    const x = padL + (i / Math.max(1, data.length - 1)) * (w - padL - padR);
    const norm = (d.rssi - minVal) / (maxVal - minVal);
    const y = h - padB - Math.max(0, Math.min(1, norm)) * (h - padT - padB);
    return { x, y, ...d };
  });

  const polyline = points
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x.toFixed(1)} ${(h - padB).toFixed(1)} L ${points
          .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' L ')} L ${points[points.length - 1].x.toFixed(1)} ${(
          h - padB
        ).toFixed(1)} Z`
      : '';

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="RSSI Trend"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[-40, -60, -80].map((tick) => {
          const norm = (tick - minVal) / (maxVal - minVal);
          const y = h - padB - norm * (h - padT - padB);
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={w - padR}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[9px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#2563EB"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
        )}

        {points.map((p, idx) => (
          <circle
            key={`${p.time}-${idx}`}
            cx={p.x}
            cy={p.y}
            r={hoverIdx === idx ? 4.5 : 3}
            fill="#2563EB"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            className="cursor-pointer"
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
          />
        ))}

        {points.length > 0 && (
          <>
            <text
              x={padL}
              y={h - 4}
              textAnchor="start"
              className="fill-slate-400 font-mono text-[9px]"
            >
              {points[0].time}
            </text>
            <text
              x={w - padR}
              y={h - 4}
              textAnchor="end"
              className="fill-slate-400 font-mono text-[9px]"
            >
              {points[points.length - 1].time}
            </text>
          </>
        )}
      </svg>

      {hoverIdx !== null && points[hoverIdx] && (
        <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-slate-600 tabular-nums">
          <span>{points[hoverIdx].time}</span>
          <span className="font-semibold text-blue-700">
            {points[hoverIdx].rssi} dBm
          </span>
        </div>
      )}
    </div>
  );
};

interface DualLineChartProps {
  data: Array<{ time: string; a: number; b: number }>;
  labelA: string;
  labelB: string;
  colorA: string;
  colorB: string;
  maxY: number;
  yTicks: number[];
  unit?: string;
}

export const DualLineChart: React.FC<DualLineChartProps> = ({
  data,
  labelA,
  labelB,
  colorA,
  colorB,
  maxY,
  yTicks,
  unit = '',
}) => {
  const uid = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 440;
  const h = 188;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 28;

  const toCoords = (val: number, idx: number) => {
    const x = padL + (idx / Math.max(1, data.length - 1)) * (w - padL - padR);
    const y =
      h - padB - Math.max(0, Math.min(1, val / maxY)) * (h - padT - padB);
    return { x, y };
  };

  const ptsA = data.map((d, i) => ({
    ...toCoords(d.a, i),
    val: d.a,
    time: d.time,
  }));
  const ptsB = data.map((d, i) => ({
    ...toCoords(d.b, i),
    val: d.b,
    time: d.time,
  }));

  const polyA = ptsA
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const polyB = ptsB
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const areaA =
    ptsA.length > 1
      ? `M ${ptsA[0].x.toFixed(1)} ${(h - padB).toFixed(1)} L ${ptsA
          .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' L ')} L ${ptsA[ptsA.length - 1].x.toFixed(1)} ${(
          h - padB
        ).toFixed(1)} Z`
      : '';

  const areaB =
    ptsB.length > 1
      ? `M ${ptsB[0].x.toFixed(1)} ${(h - padB).toFixed(1)} L ${ptsB
          .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' L ')} L ${ptsB[ptsB.length - 1].x.toFixed(1)} ${(
          h - padB
        ).toFixed(1)} Z`
      : '';

  const gradA = `gradA-${uid}`;
  const gradB = `gradB-${uid}`;

  return (
    <div className="w-full">
      <div className="flex items-center justify-end gap-4 mb-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span
            className="w-2.5 h-2.5 rounded-xs inline-block"
            style={{ backgroundColor: colorA }}
          />
          {labelA}
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span
            className="w-2.5 h-2.5 rounded-xs inline-block"
            style={{ backgroundColor: colorB }}
          />
          {labelB}
        </span>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={`${labelA} vs ${labelB}`}
        >
          <defs>
            <linearGradient id={gradA} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorA} stopOpacity="0.16" />
              <stop offset="100%" stopColor={colorA} stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id={gradB} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorB} stopOpacity="0.12" />
              <stop offset="100%" stopColor={colorB} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y = h - padB - (tick / maxY) * (h - padT - padB);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={w - padR}
                  y1={y}
                  y2={y}
                  stroke={tick === 0 ? '#CBD5E1' : '#E2E8F0'}
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {tick}
                  {unit}
                </text>
              </g>
            );
          })}

          {areaA && <path d={areaA} fill={`url(#${gradA})`} />}
          {areaB && <path d={areaB} fill={`url(#${gradB})`} />}

          {ptsA.length > 1 && (
            <polyline
              fill="none"
              stroke={colorA}
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyA}
            />
          )}
          {ptsB.length > 1 && (
            <polyline
              fill="none"
              stroke={colorB}
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyB}
            />
          )}

          {data.map((d, idx) => {
            const pa = ptsA[idx];
            const pb = ptsB[idx];
            const active = hoverIdx === idx;
            return (
              <g key={`${d.time}-${idx}`}>
                {active && (
                  <line
                    x1={pa.x}
                    x2={pa.x}
                    y1={padT - 4}
                    y2={h - padB}
                    stroke="#94A3B8"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={pa.x}
                  cy={pa.y}
                  r={active ? 5 : 3.2}
                  fill={colorA}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <circle
                  cx={pb.x}
                  cy={pb.y}
                  r={active ? 5 : 3.2}
                  fill={colorB}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <rect
                  x={pa.x - 22}
                  y={padT - 4}
                  width={44}
                  height={h - padT - padB + 4}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
                {(idx === 0 ||
                  idx === data.length - 1 ||
                  idx === Math.floor(data.length / 2)) && (
                  <text
                    x={pa.x}
                    y={h - 6}
                    textAnchor="middle"
                    className="fill-slate-400 font-mono text-[10px]"
                  >
                    {d.time}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && data[hoverIdx] && (
          <div className="mt-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-slate-500">{data[hoverIdx].time}</span>
            <div className="flex items-center gap-4">
              <span style={{ color: colorA }} className="font-semibold">
                {labelA}: {data[hoverIdx].a}
                {unit}
              </span>
              <span style={{ color: colorB }} className="font-semibold">
                {labelB}: {data[hoverIdx].b}
                {unit}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export interface AntennaStat {
  antenna: AntennaId;
  accepted: number;
  rejected: number;
}

export const AntennaDistributionChart: React.FC<{ data: AntennaStat[] }> = ({
  data,
}) => {
  const maxTotal = Math.max(
    6,
    ...data.map((d) => d.accepted + d.rejected)
  );

  return (
    <div className="flex flex-col gap-3">
      {data.map((item) => {
        const total = item.accepted + item.rejected;
        const accPct = (item.accepted / maxTotal) * 100;
        const rejPct = (item.rejected / maxTotal) * 100;
        return (
          <div key={item.antenna} className="flex items-center gap-3 text-xs">
            <span className="w-8 font-mono font-semibold text-slate-700">
              {item.antenna}
            </span>
            <div className="flex-1 h-5 bg-slate-100 rounded-md overflow-hidden flex">
              <div
                style={{ width: `${accPct}%` }}
                className="h-full bg-blue-600 transition-all duration-300"
                title={`Accepted: ${item.accepted}`}
              />
              <div
                style={{ width: `${rejPct}%` }}
                className="h-full bg-red-400 transition-all duration-300"
                title={`Rejected: ${item.rejected}`}
              />
            </div>
            <span className="w-16 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
              {total} reads
            </span>
          </div>
        );
      })}
      <div className="flex items-center justify-end gap-4 pt-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
          Accepted
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-red-400 inline-block" />
          Rejected
        </span>
      </div>
    </div>
  );
};
