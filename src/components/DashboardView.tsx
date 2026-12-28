import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Box,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  Download,
  HeartPulse,
  LayoutDashboard,
  Play,
  Radio,
  RefreshCw,
  RotateCw,
  Search,
  Target,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { ANTENNA_LABELS, useTelemetry } from '../engine/telemetryStore';
import { Portal3DViewport } from './Portal3DViewport';
import { AntennaDistributionChart, DualLineChart } from './Charts';
import type {
  AntennaId,
  CameraPreset,
  CartSpeedMode,
  DashboardTab,
  DecisionType,
} from '../types/telemetry';

const DASHBOARD_TABS: Array<{
  id: DashboardTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'data', label: 'Data', icon: Database },
  { id: 'results', label: 'Results', icon: ClipboardCheck },
];

export const DashboardView: React.FC = () => {
  const {
    totes,
    events,
    controls,
    dashboardTab,
    setDashboardTab,
    liveSessionMetrics,
    dbHealth,
    setActiveView,
    overrideEventDecision,
    jumpToToteEvents,
    triggerCrossing,
    setDirection,
    setSpeedMode,
    toggleAutoLoop,
    toggleBleDropout,
    toggleTagRotated,
    setCameraPreset,
    selectTote,
    selectAntenna,
  } = useTelemetry();

  const [dataSearch, setDataSearch] = useState('');
  const [dataDecisionFilter, setDataDecisionFilter] = useState<
    'All' | DecisionType
  >('All');

  const acceptedCount = events.filter((e) => e.decision === 'Accepted').length;
  const rejectedCount = events.filter((e) => e.decision === 'Rejected').length;
  const activeTotesCount = totes.filter((t) => t.status === 'Online').length;
  const sensorHealth = controls.bleDropout ? 'Degraded' : 'Healthy';
  const sensorDetail = controls.bleDropout
    ? 'BLE Gateway #1 Offline'
    : '2 AO Allocators + BLE Online';

  const recentEvents = events.slice(0, 8);
  const selectedTote = controls.selectedToteId
    ? totes.find((t) => t.toteId === controls.selectedToteId) ?? null
    : null;

  const antennaStats = useMemo(() => {
    const counts: Record<AntennaId, { accepted: number; rejected: number }> = {
      P1: { accepted: 0, rejected: 0 },
      P2: { accepted: 0, rejected: 0 },
    };
    events.forEach((e) => {
      if (e.decision === 'Accepted') counts[e.antenna].accepted += 1;
      else counts[e.antenna].rejected += 1;
    });
    return (['P1', 'P2'] as AntennaId[]).map((ant) => ({
      antenna: ant,
      accepted: counts[ant].accepted,
      rejected: counts[ant].rejected,
    }));
  }, [events]);

  const filteredDataEvents = useMemo(() => {
    const q = dataSearch.trim().toLowerCase();
    return events.filter((e) => {
      if (dataDecisionFilter !== 'All' && e.decision !== dataDecisionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        e.toteId.toLowerCase().includes(q) ||
        e.epc.toLowerCase().includes(q) ||
        e.bleId.toLowerCase().includes(q) ||
        e.antenna.toLowerCase().includes(q) ||
        e.reason.toLowerCase().includes(q)
      );
    });
  }, [events, dataSearch, dataDecisionFilter]);

  const truePositives = Math.max(
    0,
    liveSessionMetrics.modelAcceptedEvents -
      liveSessionMetrics.falsePositivesCount
  );
  const rejectedStrayCount = events.filter(
    (e) => e.decision === 'Rejected' && !e.isGroundTruthCrossing
  ).length;
  const maxLatScale = 160;
  const pctPos = (ms: number) =>
    `${Math.min(100, Math.max(4, (ms / maxLatScale) * 100))}%`;

  const exportDashboardCsv = () => {
    const header = [
      'Timestamp',
      'ToteID',
      'EPC',
      'BLE_ID',
      'Antenna',
      'AOA_Angle_Deg',
      'RSSI_dBm',
      'IMU_Accel_G',
      'IR_State',
      'Latency_ms',
      'Confidence',
      'Decision',
    ].join(',');
    const rows = filteredDataEvents.map((e) =>
      [
        e.timestamp,
        e.toteId,
        e.epc,
        e.bleId,
        e.antenna,
        e.aoaAngleDeg,
        e.rssiDbm,
        e.imuAccelG,
        e.irState,
        e.latencyMs,
        e.confidence,
        e.decision,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wms-dashboard-telemetry.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Dashboard Section Tabs: Overview | Analytics | Data | Results */}
      <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {DASHBOARD_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = dashboardTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDashboardTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-blue-600" />
            2 AO Allocators (P1, P2)
          </span>
          <span className="text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            {dbHealth?.ok ? 'SQLite Connected' : 'Local Buffer'}
          </span>
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {dashboardTab === 'overview' && (
        <>
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums leading-tight">
                  {acceptedCount}
                </div>
                <div className="text-xs font-medium text-slate-500 truncate">
                  Accepted Crossings
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <XCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums leading-tight">
                  {rejectedCount}
                </div>
                <div className="text-xs font-medium text-slate-500 truncate">
                  Rejected Reads
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Box className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums leading-tight">
                  {activeTotesCount}
                </div>
                <div className="text-xs font-medium text-slate-500 truncate">
                  Active Totes
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  controls.bleDropout
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <HeartPulse className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div
                  className={`text-lg font-bold leading-tight ${
                    controls.bleDropout ? 'text-amber-700' : 'text-slate-900'
                  }`}
                >
                  {sensorHealth}
                </div>
                <div className="text-xs font-medium text-slate-500 truncate">
                  {sensorDetail}
                </div>
              </div>
            </div>
          </div>

          {/* Main Split: 3D Portal + Control Bar | Recent Events */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 flex-1 min-h-[500px]">
            <div className="xl:col-span-7 flex flex-col gap-3 min-h-[480px]">
              <div className="flex-1 min-h-[420px]">
                <Portal3DViewport />
              </div>

              <div className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => triggerCrossing()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Run Pass
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDirection(
                        controls.direction === 'inbound'
                          ? 'outbound'
                          : 'inbound'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
                    {controls.direction === 'inbound' ? 'Inbound' : 'Outbound'}
                  </button>

                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg">
                    {(['slow', 'normal', 'fast'] as CartSpeedMode[]).map(
                      (spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setSpeedMode(spd)}
                          className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                            controls.speedMode === spd
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {spd}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={toggleAutoLoop}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      controls.autoLoop
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3" />
                    Auto
                  </button>

                  <button
                    type="button"
                    onClick={toggleBleDropout}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      controls.bleDropout
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <WifiOff className="w-3 h-3" />
                    BLE Dropout
                  </button>

                  <button
                    type="button"
                    onClick={toggleTagRotated}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      controls.tagRotated
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <RotateCw className="w-3 h-3" />
                    Rotate Tag
                  </button>
                </div>

                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg">
                  {(
                    [
                      ['isometric', 'Iso'],
                      ['portal', 'Portal'],
                      ['rack', 'Rack'],
                      ['top', 'Top'],
                    ] as Array<[CameraPreset, string]>
                  ).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCameraPreset(preset)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        controls.cameraPreset === preset
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {selectedTote && (
                <div className="bg-white border border-blue-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-slate-900">
                      {selectedTote.toteId}
                    </span>
                    <span className="font-mono text-slate-600">
                      {selectedTote.epc}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-600">
                      {selectedTote.bleId}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-700">
                      {selectedTote.location}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {selectedTote.lastRssiDbm} dBm
                    </span>
                    <span
                      className={`font-semibold ${
                        selectedTote.lastDecision === 'Accepted'
                          ? 'text-emerald-700'
                          : selectedTote.lastDecision === 'Rejected'
                            ? 'text-red-600'
                            : 'text-slate-500'
                      }`}
                    >
                      {selectedTote.lastDecision}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => jumpToToteEvents(selectedTote.toteId)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
                    >
                      Events →
                    </button>
                    <button
                      type="button"
                      onClick={() => selectTote(null)}
                      className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
                      aria-label="Clear selection"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {controls.selectedAntennaId && !selectedTote && (
                <div className="bg-white border border-blue-200 rounded-xl px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900">
                      <Radio className="w-3.5 h-3.5 text-blue-600" />
                      {ANTENNA_LABELS[controls.selectedAntennaId]}
                    </span>
                    <span className="text-slate-600">
                      AO Allocator · 8.5 dBiC
                    </span>
                    <span className="font-mono text-slate-600">
                      RF Port {controls.selectedAntennaId.slice(1)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectAntenna(null)}
                    className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
                    aria-label="Clear antenna selection"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Events
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveView('events')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
                >
                  View All
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-3">Time</th>
                      <th className="py-2.5 px-2.5">EPC</th>
                      <th className="py-2.5 px-2.5">Motion</th>
                      <th className="py-2.5 px-2 text-center">IR</th>
                      <th className="py-2.5 px-3 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {recentEvents.map((evt) => (
                      <tr
                        key={evt.id}
                        onClick={() => jumpToToteEvents(evt.toteId)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                          {evt.timestamp}
                        </td>
                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          <div className="font-mono font-medium text-slate-900">
                            {evt.epc}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {evt.bleId}
                          </div>
                        </td>
                        <td className="py-2.5 px-2.5 text-slate-700 whitespace-nowrap">
                          {evt.bleMotion}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          {evt.irState === 'Triggered' ? (
                            <Check
                              className="w-3.5 h-3.5 text-emerald-600 mx-auto"
                              aria-label="IR Triggered"
                            />
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td
                          className="py-2.5 px-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-2">
                            <span
                              className={`font-semibold ${
                                evt.decision === 'Accepted'
                                  ? 'text-emerald-700'
                                  : 'text-red-600'
                              }`}
                            >
                              {evt.decision}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                overrideEventDecision(
                                  evt.id,
                                  evt.decision === 'Accepted'
                                    ? 'Rejected'
                                    : 'Accepted'
                                )
                              }
                              className="text-[11px] text-slate-400 hover:text-slate-700 underline decoration-slate-300 underline-offset-2"
                              title="Operator manual override"
                            >
                              Flip
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: ANALYTICS */}
      {dashboardTab === 'analytics' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Crossing Precision
                </span>
                <Target className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {liveSessionMetrics.precision}%
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${liveSessionMetrics.precision}%` }}
                  className="h-full bg-blue-600 rounded-full"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Crossing Recall
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {liveSessionMetrics.recall}%
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${liveSessionMetrics.recall}%` }}
                  className="h-full bg-emerald-600 rounded-full"
                />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  False Positives / hr
                </span>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {liveSessionMetrics.falsePositivesRate}
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                {liveSessionMetrics.falsePositivesCount} false positives
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Median / P99 Latency
                </span>
                <Clock className="w-4 h-4 text-slate-600" />
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {liveSessionMetrics.p50LatencyMs} /{' '}
                {liveSessionMetrics.p99LatencyMs} ms
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                Target SLA &lt; 100 ms
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-sm font-semibold text-slate-900">
                  Live Crossing Throughput
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  Accepted vs Rejected
                </span>
              </div>
              <DualLineChart
                data={liveSessionMetrics.timeSeries.map((pt) => ({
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
                  ...liveSessionMetrics.timeSeries.map(
                    (p) => Math.max(p.accepted, p.rejected) + 2
                  )
                )}
                yTicks={[0, 5, 10, 15]}
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-sm font-semibold text-slate-900">
                  BLE Dropout Resilience
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  Normal vs Dropout
                </span>
              </div>
              <DualLineChart
                data={liveSessionMetrics.dropoutSeries.map((pt) => ({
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

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                2-Antenna AO Allocator Read Balance
              </h2>
              <span className="text-xs font-mono text-slate-500">
                P1 (AOA-1) &amp; P2 (AOA-2)
              </span>
            </div>
            <AntennaDistributionChart data={antennaStats} />
          </div>
        </div>
      )}

      {/* TAB 3: DATA */}
      {dashboardTab === 'data' && (
        <div className="flex flex-col gap-4">
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dataSearch}
                  onChange={(e) => setDataSearch(e.target.value)}
                  placeholder="Filter Tote, EPC, BLE, Antenna..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <select
                value={dataDecisionFilter}
                onChange={(e) =>
                  setDataDecisionFilter(e.target.value as 'All' | DecisionType)
                }
                className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"
              >
                <option value="All">All Decisions</option>
                <option value="Accepted">Accepted</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-500">
                {filteredDataEvents.length} live packets ·{' '}
                {dbHealth?.counts.telemetryLogs ?? 0} logged in SQLite
              </span>
              <button
                type="button"
                onClick={exportDashboardCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                Export Data CSV
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto max-h-[540px]">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Tote / EPC</th>
                    <th className="py-2.5 px-3">AO Allocator</th>
                    <th className="py-2.5 px-3 text-right">AOA Angle</th>
                    <th className="py-2.5 px-3 text-right">RSSI</th>
                    <th className="py-2.5 px-3 text-right">IMU Accel</th>
                    <th className="py-2.5 px-3">IR Gate</th>
                    <th className="py-2.5 px-3 text-right">Latency</th>
                    <th className="py-2.5 px-3 text-right">Confidence</th>
                    <th className="py-2.5 px-3 text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredDataEvents.map((evt) => (
                    <tr key={evt.id} className="hover:bg-slate-50/80">
                      <td className="py-2 px-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {evt.timestamp}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="font-mono font-semibold text-slate-900">
                          {evt.toteId}
                        </span>{' '}
                        <span className="font-mono text-[11px] text-slate-400">
                          {evt.epc}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {ANTENNA_LABELS[evt.antenna]}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                        {evt.aoaAngleDeg > 0 ? '+' : ''}
                        {evt.aoaAngleDeg.toFixed(1)}°
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-800 text-right tabular-nums whitespace-nowrap">
                        {evt.rssiDbm} dBm
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                        {evt.imuAccelG.toFixed(2)} g
                      </td>
                      <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                        {evt.irState}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                        {evt.latencyMs} ms
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-900 text-right tabular-nums whitespace-nowrap">
                        {Math.round(evt.confidence * 100)}%
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            evt.decision === 'Accepted'
                              ? 'text-emerald-700'
                              : 'text-red-600'
                          }`}
                        >
                          {evt.decision}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RESULTS */}
      {dashboardTab === 'results' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Classification Matrix */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Classification Results
                </h2>
                <span className="text-xs font-mono text-slate-500">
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
                    {liveSessionMetrics.falsePositivesCount}
                  </div>
                </div>
                <div className="rounded-lg bg-red-50/75 border border-red-200/80 p-3">
                  <div className="text-[11px] font-semibold text-red-800">
                    Missed Crossings
                  </div>
                  <div className="text-xl font-bold font-mono text-red-900 tabular-nums mt-1">
                    {liveSessionMetrics.missedCrossings}
                  </div>
                </div>
              </div>
            </div>

            {/* Latency SLA Results */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Fusion Latency Results
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  0–160 ms
                </span>
              </div>
              <div className="flex flex-col gap-3.5">
                {[
                  {
                    label: 'P50 Median',
                    value: liveSessionMetrics.p50LatencyMs,
                    color: 'bg-blue-600',
                  },
                  {
                    label: 'P95 Tail',
                    value: liveSessionMetrics.p95LatencyMs,
                    color: 'bg-indigo-500',
                  },
                  {
                    label: 'P99 Peak',
                    value: liveSessionMetrics.p99LatencyMs,
                    color: 'bg-slate-700',
                  },
                ].map((row) => (
                  <div key={row.label} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        {row.label}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {row.value} ms
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: pctPos(row.value) }}
                        className={`h-full rounded-full ${row.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2 AO Allocator Array Summary */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  2-AO-Allocator Summary
                </h2>
                <Activity className="w-4 h-4 text-blue-600" />
              </div>
              <div className="grid grid-cols-2 gap-y-2.5 text-xs">
                <span className="text-slate-500">IR Passages</span>
                <span className="font-mono font-semibold text-slate-900 text-right">
                  {liveSessionMetrics.irConfirmedPassages}
                </span>
                <span className="text-slate-500">Model Accepted</span>
                <span className="font-mono font-semibold text-emerald-700 text-right">
                  {liveSessionMetrics.modelAcceptedEvents}
                </span>
                <span className="text-slate-500">Active Antennas</span>
                <span className="font-mono font-semibold text-slate-900 text-right">
                  2 (P1, P2)
                </span>
                <span className="text-slate-500">Precision</span>
                <span className="font-mono font-semibold text-blue-700 text-right">
                  {liveSessionMetrics.precision}%
                </span>
                <span className="text-slate-500">Recall</span>
                <span className="font-mono font-semibold text-emerald-700 text-right">
                  {liveSessionMetrics.recall}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
