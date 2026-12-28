import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  Check,
  Clock,
  Database,
  Info,
  ListFilter,
  LogOut,
  Menu,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  UserCheck,
  X,
} from 'lucide-react';
import {
  canAccessView,
  TelemetryProvider,
  useTelemetry,
} from './engine/telemetryStore';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { RfidEventsView } from './components/RfidEventsView';
import { InventoryView } from './components/InventoryView';
import { DeviceRegistryView } from './components/DeviceRegistryView';
import { AnalyticsView } from './components/AnalyticsView';
import { AlertsView } from './components/AlertsView';
import type { AlertSeverity, NavView } from './types/telemetry';

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: Activity },
  { id: 'events', label: 'Events', icon: ListFilter },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'registry', label: 'Device Registry', icon: Database },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const VIEW_TITLES: Record<NavView, string> = {
  dashboard: 'Dashboard — Dock Door 01',
  events: 'Events Monitor',
  inventory: 'Inventory Management (SQLite)',
  registry: 'Device Registry & Setup',
  analytics: 'Analytics & Evaluation',
  alerts: 'Alerts & Notifications',
  settings: 'Settings',
};

const DashboardShell: React.FC = () => {
  const {
    user,
    logout,
    activeView,
    setActiveView,
    clockText,
    controls,
    alerts,
    unreadAlertsCount,
    acknowledgeAlert,
    resetDemo,
  } = useTelemetry();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    if (bellOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [bellOpen]);

  if (!user) {
    return <LoginView />;
  }

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    canAccessView(user.role, item.id)
  );
  const effectiveView: NavView = canAccessView(user.role, activeView)
    ? activeView
    : 'dashboard';

  const handleSelectNav = (id: NavView) => {
    setActiveView(id);
    setMobileNavOpen(false);
  };

  const severityIcon = (sev: AlertSeverity) => {
    if (sev === 'critical') {
      return <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />;
    }
    if (sev === 'warning') {
      return <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />;
    }
    return <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />;
  };

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-slate-900">
      {/* Persistent Left Sidebar (Desktop) */}
      <aside className="hidden md:flex md:w-[248px] shrink-0 bg-white border-r border-slate-200 flex-col justify-between">
        <div>
          {/* Clean Brand Header: WMS + Cart Icon */}
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-bold leading-none tracking-tight text-slate-900 block">
                WMS
              </span>
              <span className="text-[10px] font-medium text-slate-400 block mt-0.5">
                Dock Door 01 · 2 AOA
              </span>
            </div>
          </div>

          <nav className="p-3 flex flex-col gap-1" aria-label="Primary">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = effectiveView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.id === 'alerts' && unreadAlertsCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full bg-red-100 text-red-700">
                      {unreadAlertsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Role & System Status Footer */}
        <div className="border-t border-slate-200 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {user.role === 'admin' ? (
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              ) : (
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {user.displayName}
                </div>
                <div className="text-[10px] uppercase tracking-wider font-mono text-slate-400">
                  {user.role}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="px-4 py-3 flex items-center justify-between text-xs">
            <span
              className={`font-semibold ${
                controls.bleDropout ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {controls.bleDropout ? 'BLE Degraded' : 'System Online'}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Door 01
            </span>
          </div>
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
                    <ShoppingCart className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-bold leading-snug tracking-tight text-slate-900">
                    WMS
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
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = effectiveView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold ${
                        active
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.id === 'alerts' && unreadAlertsCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full bg-red-100 text-red-700">
                          {unreadAlertsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="p-4 border-t border-slate-200 flex items-center justify-between">
              <div className="text-xs">
                <div className="font-semibold text-slate-900">
                  {user.displayName}
                </div>
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  {user.role}
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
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
              {VIEW_TITLES[effectiveView]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap mr-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {clockText}
            </span>

            {/* Alert Bell beside Reset Demo */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                className="relative inline-flex items-center justify-center w-8 h-8 text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors"
                aria-label="Alerts"
                title="Alerts"
              >
                <Bell className="w-4 h-4" />
                {unreadAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-mono font-bold flex items-center justify-center leading-none">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      Alerts ({unreadAlertsCount} unread)
                    </span>
                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setBellOpen(false);
                          setActiveView('alerts');
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Open Alerts Page →
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {alerts.slice(0, 5).map((alert) => (
                      <div
                        key={alert.id}
                        className={`px-3.5 py-2.5 flex items-start justify-between gap-2 ${
                          alert.acknowledged ? 'opacity-65' : 'bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <div className="mt-0.5">
                            {severityIcon(alert.severity)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {alert.title}
                            </div>
                            <div className="text-[11px] text-slate-500 line-clamp-2">
                              {alert.message}
                            </div>
                          </div>
                        </div>
                        {!alert.acknowledged && (
                          <button
                            type="button"
                            onClick={() => acknowledgeAlert(alert.id)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded shrink-0"
                            title="Acknowledge"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    {alerts.length === 0 && (
                      <div className="py-6 text-center text-xs text-slate-400">
                        No alerts recorded.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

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
          {effectiveView === 'dashboard' && <DashboardView />}
          {effectiveView === 'events' && <RfidEventsView />}
          {effectiveView === 'inventory' && <InventoryView />}
          {effectiveView === 'registry' && (
            <DeviceRegistryView initialTab="totes" />
          )}
          {effectiveView === 'analytics' && <AnalyticsView />}
          {effectiveView === 'alerts' && <AlertsView />}
          {effectiveView === 'settings' && (
            <DeviceRegistryView initialTab="config" />
          )}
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
