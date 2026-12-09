import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Info,
  Target,
} from 'lucide-react';
import {
  HISTORICAL_SESSIONS,
  useTelemetry,
} from '../engine/telemetryStore';
import {
  AntennaDistributionChart,
  DualLineChart,
  type AntennaStat,
} from './Charts';
import type { AntennaId } from '../types/telemetry';

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const AnalyticsView: React.FC = () => {
  const { liveSessionMetrics, events, totes, controls } = useTelemetry();
  const [selectedSessionId, setSelectedSessionId] = useState<string>('live');
  const [exportedLabel, setExportedLabel] = useState<string | null>(null);

  const session =
    selectedSessionId === 'live'
      ? liveSessionMetrics
      : HISTORICAL_SESSIONS[selectedSessionId] ?? liveSessionMetrics;

  const antennaStats = useMemo<AntennaStat[]>(() => {
    const base: Record<AntennaId, { accepted: number; rejected: number }> = {
      P1: { accepted: 0, rejected: 0 },
      P2: { accepted: 0, rejected: 0 },
      P3: { accepted: 0, rejected: 0 },
      P4: { accepted: 0, rejected: 0 },
    };
    if (selectedSessionId === 'live') {
      events.forEach((e) => {
        if (e.decision === 'Accepted') base[e.antenna].accepted += 1;
        else base[e.antenna].rejected += 1;
      });
    } else if (selectedSessionId === 'dec-8-2026') {
      base.P1 = { accepted: 34, rejected: 2 };
      base.P2 = { accepted: 31, rejected: 9 };
      base.P3 = { accepted: 28, rejected: 1 };
      base.P4 = { accepted: 25, rejected: 11 };
    } else {
      base.P1 = { accepted: 26, rejected: 4 };
      base.P2 = { accepted: 24, rejected: 11 };
      base.P3 = { accepted: 22, rejected: 3 };
      base.P4 = { accepted: 20, rejected: 14 };
    }
    return (['P1', 'P2', 'P3', 'P4'] as AntennaId[]).map((ant) => ({
      antenna: ant,
      accepted: base[ant].accepted,
      rejected: base[ant].rejected,
    }));
  }, [events, selectedSessionId]);

  const truePositives = Math.max(
    0,
    session.modelAcceptedEvents - session.falsePositivesCount
  );
  const rejectedStrayCount =
    selectedSessionId === 'live'
      ? events.filter(
          (e) => e.decision === 'Rejected' && !e.isGroundTruthCrossing
        ).length
      : Math.max(18, Math.round(session.irConfirmedPassages * 0.24));

  const maxLatScale = 160;
  const pctPos = (ms: number) =>
    `${Math.min(100, Math.max(4, (ms / maxLatScale) * 100))}%`;

  const handleExportCsv = () => {
    const header = [
      'Timestamp',
      'ToteID',
      'EPC',
      'BLE_ID',
      'Antenna',
      'RSSI_dBm',
      'ReadCount',
      'BLE_Motion',
      'IR_State',
      'IR_Direction',
      'Decision',
      'Confidence',
      'Latency_ms',
      'DropoutActive',
      'GroundTruthCrossing',
    ].join(',');
    const rows = events.map((e) =>
      [
        e.timestamp,
        e.toteId,
        e.epc,
        e.bleId,
        e.antenna,
        e.rssiDbm,
        e.readCount,
        e.bleMotion,
        e.irState,
        e.irDirection,
        e.decision,
        e.confidence,
        e.latencyMs,
        e.dropoutActive,
        e.isGroundTruthCrossing,
      ].join(',')
    );
    triggerDownload(
      `gao-fusion-${session.sessionId}-events.csv`,
      [header, ...rows].join('\n'),
      'text/csv;charset=utf-8;'
    );
    setExportedLabel('CSV Exported');
    window.setTimeout(() => setExportedLabel(null), 3000);
  };

  const handleExportJson = () => {
    const payload = {
      pipeline: 'Gao Hybrid BLE and UHF RFID Fusion Pipeline',
      exportedAt: new Date().toISOString(),
      session: session.label,
      phaseDopplerEnabled: controls.phaseDopplerEnabled,
      metrics: {
        precision: session.precision,
        recall: session.recall,
        falsePositivesRate: session.falsePositivesRate,
        latencyMs: {
          p50: session.p50LatencyMs,
          p95: session.p95LatencyMs,
          p99: session.p99LatencyMs,
        },
        irConfirmedPassages: session.irConfirmedPassages,
        modelAcceptedEvents: session.modelAcceptedEvents,
        falsePositivesCount: session.falsePositivesCount,
        missedCrossings: session.missedCrossings,
      },
      registeredTotes: totes.length,
      events,
    };
    triggerDownload(
      `gao-fusion-${session.sessionId}-report.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    setExportedLabel('JSON Exported');
    window.setTimeout(() => setExportedLabel(null), 3000);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Toolbar: Session Selector + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="session-select"
            className="text-xs font-semibold text-slate-600 whitespace-nowrap"
          >
            Session
          </label>
          <select
            id="session-select"
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
          >
            <option value="live">{liveSessionMetrics.label}</option>
            <option value="dec-8-2026">
              {HISTORICAL_SESSIONS['dec-8-2026'].label}
            </option>
            <option value="dec-7-2026">
              {HISTORICAL_SESSIONS['dec-7-2026'].label}
            </option>
          </select>
          {exportedLabel && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
              <Check className="w-3.5 h-3.5" />
              {exportedLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* 4 Evaluation KPI Cards with Progress Visuals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Crossing Precision
            </span>
            <Target className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {session.precision}%
            </span>
            <span
              className={`text-xs font-mono font-semibold tabular-nums ${
                session.precisionDelta >= 0
                  ? 'text-emerald-600'
                  : 'text-amber-600'
              }`}
            >
              {session.precisionDelta >= 0 ? '+' : ''}
              {session.precisionDelta}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              style={{ width: `${Math.min(100, session.precision)}%` }}
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Crossing Recall
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {session.recall}%
            </span>
            <span
              className={`text-xs font-mono font-semibold tabular-nums ${
                session.recallDelta >= 0 ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {session.recallDelta >= 0 ? '+' : ''}
              {session.recallDelta}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              style={{ width: `${Math.min(100, session.recall)}%` }}
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              False Positives / hr
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {session.falsePositivesRate}
            </span>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {session.falsePositivesCount} total
            </span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              style={{
                width: `${Math.min(100, session.falsePositivesRate * 22)}%`,
              }}
              className="h-full bg-amber-500 rounded-full transition-all duration-300"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              P50 / P95 / P99 Latency
            </span>
            <Clock className="w-4 h-4 text-slate-600" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 tabular-nums whitespace-nowrap">
            {session.p50LatencyMs} / {session.p95LatencyMs} /{' '}
            {session.p99LatencyMs} ms
          </div>
          <div className="relative h-1.5 w-full bg-slate-100 rounded-full">
            <div
              style={{
                left: pctPos(session.p50LatencyMs),
                width: `calc(${pctPos(session.p99LatencyMs)} - ${pctPos(session.p50LatencyMs)})`,
              }}
              className="absolute top-0 h-full bg-slate-700 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Primary Time-Series Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Events Over Time
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {session.modelAcceptedEvents} accepted
            </span>
          </div>
          <DualLineChart
            data={session.timeSeries.map((pt) => ({
              time: pt.time,
              a: pt.accepted,
              b: pt.rejected,
            }))}
            labelA="Accepted"
            labelB="Rejected"
            colorA="#16A34A"
            colorB="#DC2626"
            maxY={Math.max(
              15,
              ...session.timeSeries.map(
                (p) => Math.max(p.accepted, p.rejected) + 2
              )
            )}
            yTicks={[0, 5, 10, 15]}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Sensor Dropout Impact
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Normal vs BLE Dropout
            </span>
          </div>
          <DualLineChart
            data={session.dropoutSeries.map((pt) => ({
              time: pt.time,
              a: pt.normal,
              b: pt.withDropout,
            }))}
            labelA="Normal"
            labelB="With Dropout"
            colorA="#2563EB"
            colorB="#D97706"
            maxY={100}
            yTicks={[0, 50, 100]}
            unit="%"
          />
        </div>
      </div>

      {/* Secondary Engineering Visuals: Confusion Breakdown + Antenna Read Balance + Latency Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 2x2 Classification Breakdown */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Classification Matrix
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              IR Ground Truth
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-emerald-50/75 border border-emerald-200/80 p-3">
              <div className="text-[11px] font-semibold text-emerald-800">
                True Crossings
              </div>
              <div className="text-xl font-bold font-mono text-emerald-900 tabular-nums mt-1">
                {truePositives}
              </div>
            </div>
            <div className="rounded-lg bg-blue-50/75 border border-blue-200/80 p-3">
              <div className="text-[11px] font-semibold text-blue-800">
                Rejected Stray
              </div>
              <div className="text-xl font-bold font-mono text-blue-900 tabular-nums mt-1">
                {rejectedStrayCount}
              </div>
            </div>
            <div className="rounded-lg bg-amber-50/75 border border-amber-200/80 p-3">
              <div className="text-[11px] font-semibold text-amber-800">
                False Positives
              </div>
              <div className="text-xl font-bold font-mono text-amber-900 tabular-nums mt-1">
                {session.falsePositivesCount}
              </div>
            </div>
            <div className="rounded-lg bg-red-50/75 border border-red-200/80 p-3">
              <div className="text-[11px] font-semibold text-red-800">
                Missed Crossings
              </div>
              <div className="text-xl font-bold font-mono text-red-900 tabular-nums mt-1">
                {session.missedCrossings}
              </div>
            </div>
          </div>
        </div>

        {/* Per-Antenna Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Antenna Read Balance
            </h2>
            <span className="text-xs font-mono text-slate-500">P1 – P4</span>
          </div>
          <AntennaDistributionChart data={antennaStats} />
        </div>

        {/* Latency Distribution Profile */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Inference Latency Profile
            </h2>
            <span className="text-xs font-mono text-slate-500">0–160 ms</span>
          </div>

          <div className="flex flex-col gap-3.5">
            {[
              { label: 'P50 Median', value: session.p50LatencyMs, color: 'bg-blue-600' },
              { label: 'P95 Tail', value: session.p95LatencyMs, color: 'bg-indigo-500' },
              { label: 'P99 Peak', value: session.p99LatencyMs, color: 'bg-slate-700' },
            ].map((row) => (
              <div key={row.label} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600">{row.label}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {row.value} ms
                  </span>
                </div>
                <div className="relative h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    style={{ width: pctPos(row.value) }}
                    className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                  />
                  {/* 100ms Reference Tick */}
                  <div
                    style={{ left: pctPos(100) }}
                    className="absolute top-0 bottom-0 w-px bg-amber-500"
                    title="100 ms reference"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>0 ms</span>
            <span className="text-amber-600">100 ms ref</span>
            <span>160 ms</span>
          </div>
        </div>
      </div>

      {/* Compact Demo Notice */}
      <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50/75 border border-amber-200/80 rounded-xl px-4 py-2.5">
        <Info className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          Simulated demo telemetry — replace with measured hardware logs before citing precision or latency targets.
        </span>
      </div>
    </div>
  );
};
