import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  ShoppingCart,
  UserCheck,
  User as UserIcon,
} from 'lucide-react';
import { useTelemetry } from '../engine/telemetryStore';

export const LoginView: React.FC = () => {
  const { login } = useTelemetry();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await login(username, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? 'Invalid credentials.');
    }
  };

  const quickFill = (role: 'admin' | 'operator') => {
    setError(null);
    if (role === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else {
      setUsername('operator');
      setPassword('operator123');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Brand Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              WMS
            </h1>
            <p className="text-xs text-slate-500">
              Warehouse Management &amp; RFID/BLE Fusion System
            </p>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Sign in to continue
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a role profile or enter your SQLite-backed credentials.
            </p>
          </div>

          {/* Role Quick-Select Cards */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => quickFill('admin')}
              className={`text-left p-3 rounded-xl border transition-all ${
                username.toLowerCase() === 'admin'
                  ? 'border-blue-500 bg-blue-50/60 ring-1 ring-blue-500/30'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                Admin
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                Full access to all sections &amp; SQLite DB
              </p>
              <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                admin / admin123
              </div>
            </button>

            <button
              type="button"
              onClick={() => quickFill('operator')}
              className={`text-left p-3 rounded-xl border transition-all ${
                username.toLowerCase() === 'operator'
                  ? 'border-blue-500 bg-blue-50/60 ring-1 ring-blue-500/30'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Operator
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                Dashboard, Events &amp; Device Registry only
              </p>
              <div className="mt-1.5 font-mono text-[10px] text-slate-400">
                operator / operator123
              </div>
            </button>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Username
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or operator"
                  className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:bg-white"
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-9 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:bg-white"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 w-full py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
