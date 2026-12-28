import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Network,
  Plus,
  Radio,
  RefreshCw,
  ScanLine,
  Search,
  Server,
  Wifi,
  X,
} from 'lucide-react';
import { useTelemetry } from '../engine/telemetryStore';
import type { ToteLocation } from '../types/telemetry';

interface DeviceRegistryViewProps {
  initialTab?: 'totes' | 'config';
}

export const DeviceRegistryView: React.FC<DeviceRegistryViewProps> = ({
  initialTab = 'totes',
}) => {
  const {
    user,
    totes,
    subsystems,
    controls,
    registerTote,
    toggleToteLocation,
    syncClocks,
    togglePhaseDoppler,
    lastClockSyncTime,
  } = useTelemetry();

  const [tab, setTab] = useState<'totes' | 'config'>(initialTab);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  // Register Tote Form State
  const [newToteId, setNewToteId] = useState('');
  const [newEpc, setNewEpc] = useState('');
  const [newBleId, setNewBleId] = useState('');
  const [newLocation, setNewLocation] = useState<ToteLocation>('Steel Rack');
  const [newHasTemp, setNewHasTemp] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    setTab(isAdmin ? initialTab : 'totes');
  }, [initialTab, isAdmin]);

  const filteredTotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return totes;
    return totes.filter(
      (t) =>
        t.toteId.toLowerCase().includes(q) ||
        t.epc.toLowerCase().includes(q) ||
        t.bleId.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q)
    );
  }, [totes, search]);

  const openRegisterModal = () => {
    const nextNum = String(totes.length + 1).padStart(3, '0');
    setNewToteId(`TOTE-${nextNum}`);
    setNewEpc(`EPC${8830 + totes.length}`);
    setNewBleId(`BLE${4110 + totes.length}`);
    setNewLocation('Steel Rack');
    setNewHasTemp(false);
    setFormError(null);
    setModalOpen(true);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = registerTote({
      toteId: newToteId,
      epc: newEpc,
      bleId: newBleId,
      location: newLocation,
      hasTempSensor: newHasTemp,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Registration failed.');
      return;
    }
    setModalOpen(false);
  };

  const subsystemIcon = (id: string) => {
    switch (id) {
      case 'uhf-reader':
        return <Server className="w-4 h-4 text-slate-600" />;
      case 'antennas':
        return <Radio className="w-4 h-4 text-slate-600" />;
      case 'ble-gateway':
        return <Wifi className="w-4 h-4 text-slate-600" />;
      case 'ir-gates':
        return <ScanLine className="w-4 h-4 text-slate-600" />;
      case 'edge-pc':
        return <Cpu className="w-4 h-4 text-slate-600" />;
      default:
        return <Network className="w-4 h-4 text-slate-600" />;
    }
  };

  const allOnline = subsystems.every((s) => s.status === 'Online');

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('totes')}
          className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
            tab === 'totes'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Tote Registry
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setTab('config')}
            className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              tab === 'config'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Settings
          </button>
        )}
      </div>

      {tab === 'totes' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 flex-1 min-h-0">
          {/* Tote Registry Table (8 cols) */}
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Tote ID, EPC, BLE ID..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="button"
                onClick={openRegisterModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Register Tote
              </button>
            </div>

            <div className="overflow-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Tote ID</th>
                    <th className="py-2.5 px-3">EPC</th>
                    <th className="py-2.5 px-3">BLE ID</th>
                    <th className="py-2.5 px-3 text-right">Battery</th>
                    <th className="py-2.5 px-3">Location</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredTotes.map((tote) => (
                    <tr
                      key={tote.toteId}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {tote.toteId}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {tote.epc}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {tote.bleId}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                        {tote.batteryPct}%
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleToteLocation(tote.toteId)}
                          className="text-xs font-medium text-slate-700 hover:text-blue-700 underline decoration-slate-300 underline-offset-2"
                          title="Click to switch cart / rack assignment"
                        >
                          {tote.location}
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <span className="font-semibold text-emerald-700">
                          {tote.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredTotes.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-xs text-slate-400"
                      >
                        No matching totes found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Quick Hardware Summary (4 cols) */}
          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Hardware Status
            </h2>
            <div className="divide-y divide-slate-100">
              {subsystems.map((sub) => (
                <div
                  key={sub.id}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {subsystemIcon(sub.id)}
                    <span className="text-xs font-medium text-slate-800 truncate">
                      {sub.name}
                    </span>
                  </div>
                  {sub.status === 'Online' ? (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 shrink-0"
                      aria-label="Online"
                    />
                  ) : (
                    <AlertTriangle
                      className="w-4 h-4 text-amber-600 shrink-0"
                      aria-label="Degraded"
                    />
                  )}
                </div>
              ))}
            </div>

            <div
              className={`mt-auto rounded-lg p-3.5 border flex items-center justify-between gap-3 ${
                allOnline
                  ? 'bg-emerald-50/70 border-emerald-200/80'
                  : 'bg-amber-50/70 border-amber-200/80'
              }`}
            >
              <div className="min-w-0">
                <div
                  className={`text-xs font-semibold ${
                    allOnline ? 'text-emerald-800' : 'text-amber-800'
                  }`}
                >
                  {allOnline ? 'Pairing Verified' : 'Gateway Degraded'}
                </div>
                <div className="text-[11px] font-mono text-slate-600 tabular-nums mt-0.5">
                  Sync {lastClockSyncTime}
                </div>
              </div>
              <button
                type="button"
                onClick={syncClocks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3 h-3" />
                Sync Clock
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* System Configuration Tab */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Hardware Subsystem Table (8 cols) */}
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Hardware Subsystems
              </h2>
              <button
                type="button"
                onClick={syncClocks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync Clocks
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Subsystem</th>
                    <th className="py-2.5 px-3">Address / Interface</th>
                    <th className="py-2.5 px-3 text-right">Clock Offset</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {subsystems.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {sub.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {sub.detail}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">
                        <div>{sub.ipAddress}</div>
                        <div className="text-[11px] font-sans text-slate-400">
                          {sub.portInfo}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                        ±{sub.clockOffsetMs.toFixed(1)} ms
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            sub.status === 'Online'
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Portal & RF Parameters (4 cols) */}
          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Portal Parameters
            </h2>
            <div className="grid grid-cols-2 gap-y-2.5 text-xs border-b border-slate-100 pb-4">
              <span className="text-slate-500">RF Antennas</span>
              <span className="font-mono text-slate-900 text-right">
                2 AO Allocators (P1–P2)
              </span>
              <span className="text-slate-500">Database</span>
              <span className="font-mono text-slate-900 text-right">
                SQLite (data/wms.db)
              </span>
              <span className="text-slate-500">Portal Arch</span>
              <span className="font-mono text-slate-900 text-right">
                2.0 m × 2.4 m
              </span>
              <span className="text-slate-500">Steel Rack Offset</span>
              <span className="font-mono text-slate-900 text-right">2.50 m</span>
              <span className="text-slate-500">RF Band</span>
              <span className="font-mono text-slate-900 text-right">
                902–928 MHz
              </span>
              <span className="text-slate-500">Transmit Power</span>
              <span className="font-mono text-slate-900 text-right">27 dBm</span>
              <span className="text-slate-500">Moving / Rack</span>
              <span className="font-mono text-slate-900 text-right tabular-nums">
                {totes.filter((t) => t.location === 'Moving Cart').length} /{' '}
                {totes.filter((t) => t.location === 'Steel Rack').length} Totes
              </span>
              <span className="text-slate-500">Last Sync</span>
              <span className="font-mono text-slate-900 text-right tabular-nums">
                {lastClockSyncTime}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Phase / Doppler Fields
                </div>
                <div className="text-[11px] text-slate-500">
                  Optional · Off until firmware verified
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={controls.phaseDopplerEnabled}
                onClick={togglePhaseDoppler}
                className={`w-10 h-5 rounded-full transition-colors p-0.5 shrink-0 ${
                  controls.phaseDopplerEnabled ? 'bg-blue-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                    controls.phaseDopplerEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register Tote Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Register Dual-Tagged Tote
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tote ID
                </label>
                <input
                  type="text"
                  value={newToteId}
                  onChange={(e) => setNewToteId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    UHF EPC
                  </label>
                  <input
                    type="text"
                    value={newEpc}
                    onChange={(e) => setNewEpc(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    BLE Beacon ID
                  </label>
                  <input
                    type="text"
                    value={newBleId}
                    onChange={(e) => setNewBleId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Initial Location
                </label>
                <select
                  value={newLocation}
                  onChange={(e) =>
                    setNewLocation(e.target.value as ToteLocation)
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Moving Cart">Moving Cart</option>
                  <option value="Steel Rack">Steel Rack</option>
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newHasTemp}
                  onChange={(e) => setNewHasTemp(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                Physical temperature sensor fitted
              </label>

              {formError && (
                <p className="text-xs text-red-600 font-medium">{formError}</p>
              )}

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  Save Pairing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
