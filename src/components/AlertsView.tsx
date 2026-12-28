import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Info,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useTelemetry } from '../engine/telemetryStore';
import type { AlertSeverity } from '../types/telemetry';

export const AlertsView: React.FC = () => {
  const {
    alerts,
    unreadAlertsCount,
    acknowledgeAlert,
    acknowledgeAllAlerts,
    dismissAlert,
    createAlert,
  } = useTelemetry();

  const [severityFilter, setSeverityFilter] = useState<'all' | AlertSeverity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'ack'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<AlertSeverity>('warning');
  const [category, setCategory] = useState('RFID');
  const [source, setSource] = useState('AOA-1 (P1)');

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (statusFilter === 'unread' && a.acknowledged) return false;
      if (statusFilter === 'ack' && !a.acknowledged) return false;
      return true;
    });
  }, [alerts, severityFilter, statusFilter]);

  const criticalCount = alerts.filter((a) => a.severity === 'critical' && !a.acknowledged).length;
  const warningCount = alerts.filter((a) => a.severity === 'warning' && !a.acknowledged).length;
  const ackCount = alerts.filter((a) => a.acknowledged).length;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    await createAlert({ title, message, severity, category, source });
    setTitle('');
    setMessage('');
    setModalOpen(false);
  };

  const severityStyles = (sev: AlertSeverity) => {
    switch (sev) {
      case 'critical':
        return {
          badge: 'bg-red-50 text-red-700 border-red-200',
          icon: <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />,
        };
      case 'warning':
        return {
          badge: 'bg-amber-50 text-amber-800 border-amber-200',
          icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
        };
      default:
        return {
          badge: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: <Info className="w-4 h-4 text-blue-600 shrink-0" />,
        };
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {unreadAlertsCount}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Unread Alerts
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {criticalCount}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Active Critical
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {warningCount}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Active Warnings
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {ackCount}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Acknowledged
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={severityFilter}
            onChange={(e) =>
              setSeverityFilter(e.target.value as 'all' | AlertSeverity)
            }
            className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'unread' | 'ack')
            }
            className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Status</option>
            <option value="unread">Unread Only</option>
            <option value="ack">Acknowledged</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {unreadAlertsCount > 0 && (
            <button
              type="button"
              onClick={() => acknowledgeAllAlerts()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Acknowledge All
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Alert
          </button>
        </div>
      </div>

      {/* Alert List */}
      <div className="flex flex-col gap-3">
        {filteredAlerts.map((alert) => {
          const st = severityStyles(alert.severity);
          return (
            <div
              key={alert.id}
              className={`bg-white border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-opacity ${
                alert.acknowledged
                  ? 'border-slate-200 opacity-75'
                  : 'border-slate-300 shadow-2xs'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5">{st.icon}</div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900">
                      {alert.title}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase ${st.badge}`}
                    >
                      {alert.severity}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-mono text-slate-600">
                      {alert.category} · {alert.source}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{alert.message}</p>
                  <div className="text-[11px] font-mono text-slate-400 mt-1.5">
                    {new Date(alert.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!alert.acknowledged ? (
                  <button
                    type="button"
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Acknowledge
                  </button>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400 px-2">
                    Acknowledged
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => dismissAlert(alert.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete alert"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {filteredAlerts.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl py-12 text-center text-xs text-slate-400">
            No alerts match the selected filters.
          </div>
        )}
      </div>

      {/* Create Manual Alert Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Create System Alert
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., AOA-2 Signal Attenuation"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Severity
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="critical">Critical</option>
                    <option value="warning">Warning</option>
                    <option value="info">Info</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="RFID">RFID</option>
                    <option value="BLE">BLE</option>
                    <option value="Inventory">Inventory</option>
                    <option value="System">System</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Source
                  </label>
                  <input
                    type="text"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Message
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe the alert details..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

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
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Create Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
