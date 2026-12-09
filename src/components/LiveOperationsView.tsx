import React from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  HeartPulse,
  Play,
  Radio,
  RefreshCw,
  RotateCw,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { useTelemetry } from '../engine/telemetryStore';
import { Portal3DViewport } from './Portal3DViewport';
import type { CameraPreset, CartSpeedMode } from '../types/telemetry';

export const LiveOperationsView: React.FC = () => {
  const {
    totes,
    events,
    controls,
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

  const acceptedCount = events.filter((e) => e.decision === 'Accepted').length;
  const rejectedCount = events.filter((e) => e.decision === 'Rejected').length;
  const activeTotesCount = totes.filter((t) => t.status === 'Online').length;
  const sensorHealth = controls.bleDropout ? 'Degraded' : 'Healthy';
  const sensorDetail = controls.bleDropout
    ? 'BLE Gateway #1 Offline'
    : 'All Sensors Online';

  const recentEvents = events.slice(0, 8);
  const selectedTote = controls.selectedToteId
    ? totes.find((t) => t.toteId === controls.selectedToteId) ?? null
    : null;

  return (
    <div className="flex flex-col gap-5 h-full">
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

      {/* Main Split: Unobstructed 3D Portal + External Control Bar | Recent Events */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 flex-1 min-h-[500px]">
        {/* Left Column: Clean 3D Image + External Simulation Toolbar (7 cols) */}
        <div className="xl:col-span-7 flex flex-col gap-3 min-h-[480px]">
          <div className="flex-1 min-h-[420px]">
            <Portal3DViewport />
          </div>

          {/* External Simulation Control Bar (Outside 3D Image) */}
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
                    controls.direction === 'inbound' ? 'outbound' : 'inbound'
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
                {controls.direction === 'inbound' ? 'Inbound' : 'Outbound'}
              </button>

              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg">
                {(['slow', 'normal', 'fast'] as CartSpeedMode[]).map((spd) => (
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
                ))}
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

            {/* Camera View Selector */}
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

          {/* Inline 3D Selection Readout (Outside 3D Image, only when a tote/antenna is clicked) */}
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
                <span className="text-slate-700">{selectedTote.location}</span>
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
                  Antenna {controls.selectedAntennaId}
                </span>
                <span className="text-slate-600">Circular · 8.5 dBiC</span>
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

        {/* Live Recent Events Panel (5 cols) */}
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

                {recentEvents.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-xs text-slate-400"
                    >
                      No events recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
