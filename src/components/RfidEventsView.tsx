import React, { useMemo, useState } from 'react';
import { ArrowRight, Box, RotateCcw } from 'lucide-react';
import { useTelemetry } from '../engine/telemetryStore';
import { RssiTrendChart } from './Charts';
import type { AntennaId, DecisionType } from '../types/telemetry';

export const RfidEventsView: React.FC = () => {
  const {
    totes,
    events,
    eventFilterToteId,
    setEventFilterToteId,
    overrideEventDecision,
  } = useTelemetry();

  const [timeRange, setTimeRange] = useState<'all' | '5m' | '1h'>('1h');
  const [antennaFilter, setAntennaFilter] = useState<'All' | AntennaId>('All');
  const [decisionFilter, setDecisionFilter] = useState<'All' | DecisionType>('All');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    const now = Date.now();
    return events.filter((e) => {
      if (timeRange === '5m' && now - e.epochMs > 5 * 60 * 1000) return false;
      if (timeRange === '1h' && now - e.epochMs > 60 * 60 * 1000) return false;
      if (eventFilterToteId !== 'All' && e.toteId !== eventFilterToteId) {
        return false;
      }
      if (antennaFilter !== 'All' && e.antenna !== antennaFilter) return false;
      if (decisionFilter !== 'All' && e.decision !== decisionFilter) return false;
      return true;
    });
  }, [events, timeRange, eventFilterToteId, antennaFilter, decisionFilter]);

  const activeEvent =
    filteredEvents.find((e) => e.id === selectedEventId) ??
    filteredEvents[0] ??
    null;

  const resetFilters = () => {
    setTimeRange('1h');
    setEventFilterToteId('All');
    setAntennaFilter('All');
    setDecisionFilter('All');
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Compact Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="filter-time"
            className="text-xs font-medium text-slate-500 whitespace-nowrap"
          >
            Time
          </label>
          <select
            id="filter-time"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as 'all' | '5m' | '1h')}
            className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="5m">Last 5 Min</option>
            <option value="1h">Last 1 Hour</option>
            <option value="all">All Session</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="filter-tote"
            className="text-xs font-medium text-slate-500 whitespace-nowrap"
          >
            Tote ID
          </label>
          <select
            id="filter-tote"
            value={eventFilterToteId}
            onChange={(e) => setEventFilterToteId(e.target.value)}
            className="text-xs font-mono font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All</option>
            {totes.map((t) => (
              <option key={t.toteId} value={t.toteId}>
                {t.toteId} ({t.epc})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="filter-antenna"
            className="text-xs font-medium text-slate-500 whitespace-nowrap"
          >
            Antenna
          </label>
          <select
            id="filter-antenna"
            value={antennaFilter}
            onChange={(e) =>
              setAntennaFilter(e.target.value as 'All' | AntennaId)
            }
            className="text-xs font-mono font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All</option>
            <option value="P1">P1 (AOA-1)</option>
            <option value="P2">P2 (AOA-2)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="filter-decision"
            className="text-xs font-medium text-slate-500 whitespace-nowrap"
          >
            Decision
          </label>
          <select
            id="filter-decision"
            value={decisionFilter}
            onChange={(e) =>
              setDecisionFilter(e.target.value as 'All' | DecisionType)
            }
            className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>

      {/* Main Split: Event Table + Selected Tote Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 flex-1 min-h-0">
        {/* Dense Event Table (8 cols) */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="overflow-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <tr>
                  <th className="py-2.5 px-3.5">Timestamp</th>
                  <th className="py-2.5 px-3">EPC</th>
                  <th className="py-2.5 px-2.5">Ant</th>
                  <th className="py-2.5 px-2.5 text-right">RSSI</th>
                  <th className="py-2.5 px-2.5 text-right">Reads</th>
                  <th className="py-2.5 px-3">BLE Motion</th>
                  <th className="py-2.5 px-3">IR State</th>
                  <th className="py-2.5 px-3.5 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredEvents.map((evt) => {
                  const isSelected = activeEvent?.id === evt.id;
                  return (
                    <tr
                      key={evt.id}
                      onClick={() => setSelectedEventId(evt.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/75'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2.5 px-3.5 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {evt.timestamp}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                        {evt.epc}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono text-slate-700 whitespace-nowrap">
                        {evt.antenna}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono text-slate-800 text-right tabular-nums whitespace-nowrap">
                        {evt.rssiDbm} dBm
                      </td>
                      <td className="py-2.5 px-2.5 font-mono text-slate-700 text-right tabular-nums">
                        {evt.readCount}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {evt.bleMotion}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                        {evt.irState}
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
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
                  );
                })}

                {filteredEvents.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-xs text-slate-400"
                    >
                      No events match the active filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Tote Inspector (4 cols) */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Box className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Selected Tote
              </h2>
            </div>
            {activeEvent && (
              <span className="font-mono text-xs text-slate-500">
                {activeEvent.toteId}
              </span>
            )}
          </div>

          {activeEvent ? (
            <>
              <div className="grid grid-cols-2 gap-y-2 text-xs">
                <span className="text-slate-500">EPC</span>
                <span className="font-mono font-semibold text-slate-900 text-right">
                  {activeEvent.epc}
                </span>
                <span className="text-slate-500">BLE ID</span>
                <span className="font-mono font-semibold text-slate-900 text-right">
                  {activeEvent.bleId}
                </span>
                <span className="text-slate-500">AOA Angle</span>
                <span className="font-mono font-semibold text-slate-900 text-right tabular-nums">
                  {activeEvent.aoaAngleDeg > 0 ? '+' : ''}
                  {activeEvent.aoaAngleDeg.toFixed(1)}°
                </span>
                <span className="text-slate-500">Confidence</span>
                <span className="font-mono font-semibold text-slate-900 text-right tabular-nums">
                  {Math.round(activeEvent.confidence * 100)}%
                </span>
                <span className="text-slate-500">Latency</span>
                <span className="font-mono text-slate-700 text-right tabular-nums">
                  {activeEvent.latencyMs} ms
                </span>
                <span className="text-slate-500">IMU Accel</span>
                <span className="font-mono text-slate-700 text-right tabular-nums">
                  {activeEvent.imuAccelG.toFixed(2)} g
                </span>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-800 mb-2">
                  RSSI Trend
                </h3>
                <RssiTrendChart data={activeEvent.rssiTrend} />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold text-slate-800 mb-2.5">
                  Antenna Sequence
                </h3>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeEvent.antennaSequence.map((ant, idx) => (
                    <React.Fragment key={`${ant}-${idx}`}>
                      <span className="w-8 h-8 rounded-full border border-blue-200 bg-blue-50 text-blue-700 font-mono text-xs font-semibold flex items-center justify-center">
                        {ant}
                      </span>
                      {idx < activeEvent.antennaSequence.length - 1 && (
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 mt-auto flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 truncate">
                  {activeEvent.reason}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    overrideEventDecision(
                      activeEvent.id,
                      activeEvent.decision === 'Accepted'
                        ? 'Rejected'
                        : 'Accepted'
                    )
                  }
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Override
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400">
              Select an event row to inspect telemetry.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
