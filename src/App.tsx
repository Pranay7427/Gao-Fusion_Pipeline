import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Box,
  Clock,
  Database,
  ListFilter,
  Menu,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import { TelemetryProvider, useTelemetry } from './engine/telemetryStore';
import { LiveOperationsView } from './components/LiveOperationsView';
import { RfidEventsView } from './components/RfidEventsView';
import { DeviceRegistryView } from './components/DeviceRegistryView';
import { AnalyticsView } from './components/AnalyticsView';
import type { NavView } from './types/telemetry';

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'live', label: 'Live Operations', icon: Activity },
  { id: 'events', label: 'RFID Events', icon: ListFilter },
  { id: 'registry', label: 'Device Registry', icon: Database },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'configuration', label: 'Configuration', icon: Settings },
];

const VIEW_TITLES: Record<NavView, string> = {
  live: 'Live Operations — Dock Door 01',
  events: 'RFID Event Monitor',
  registry: 'Device Registry & Setup',
  analytics: 'Analytics & Evaluation',
  configuration: 'System Configuration',
};

const DashboardShell: React.FC = () => {
  const { activeView, setActiveView, clockText, controls, resetDemo } =
    useTelemetry();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleSelectNav = (id: NavView) => {
    setActiveView(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-slate-900">
      {/* Persistent Left Sidebar (Desktop) */}
      <aside className="hidden md:flex md:w-[256px] shrink-0 bg-white border-r border-slate-200 flex-col justify-between">
        <div>
          {/* Clean Brand Header */}
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Box className="w-4 h-4" />
            </div>
            <span className="text-[12.5px] font-bold leading-snug tracking-tight text-slate-900">
              Gao Hybrid BLE and UHF RFID Fusion Pipeline
            </span>
          </div>

          <nav className="p-3 flex flex-col gap-1" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clean Static Status Footer (No pulsating dots) */}
        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs">
          <span
            className={`font-semibold ${
              controls.bleDropout ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {controls.bleDropout ? 'BLE Degraded' : 'System Online'}
          </span>
          <span className="font-mono text-[11px] text-slate-400">Door 01</span>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-68 bg-white h-full flex flex-col justify-between z-10 shadow-xl">
            <div>
              <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <Box className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold leading-snug tracking-tight text-slate-900">
                    Gao Hybrid BLE and UHF RFID Fusion Pipeline
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1 text-slate-500"
                  aria-label="Close navigation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="p-3 flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold ${
                        active
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Single-Row Top Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold text-slate-900 truncate">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {clockText}
            </span>
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          {activeView === 'live' && <LiveOperationsView />}
          {activeView === 'events' && <RfidEventsView />}
          {activeView === 'registry' && (
            <DeviceRegistryView initialTab="totes" />
          )}
          {activeView === 'configuration' && (
            <DeviceRegistryView initialTab="config" />
          )}
          {activeView === 'analytics' && <AnalyticsView />}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <TelemetryProvider>
      <DashboardShell />
    </TelemetryProvider>
  );
}
