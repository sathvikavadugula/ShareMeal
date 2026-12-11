import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Package,
  Pin,
  RefreshCw,
  Server,
  Users,
  Utensils,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '../components/layout/AppLayout';
import { DonationStatusBadge } from '../components/ui/Badges';
import { StatCard } from '../components/ui/StatCard';
import { api } from '../services/api';
import type { ActivityItem, Donation, PlatformStats } from '../types';
import { timeAgo } from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [online, setOnline] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const loadDashboard = useCallback(async () => {
    try {
      const [s, a, d] = await Promise.all([
        api.getStats(),
        api.getActivity(8),
        api.getDonations(),
      ]);
      setStats(s);
      setActivities(a);
      setDonations(d);
      setOnline(true);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch {
      setOnline(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const timer = window.setInterval(loadDashboard, 5000);
    return () => window.clearInterval(timer);
  }, [loadDashboard]);

  const total = stats?.total_donations || 1;
  const pct = (v: number) => Math.round((v / total) * 100);

  const chartData = [
    { name: 'Available', count: stats?.available ?? 0, color: '#10b981' },
    { name: 'Reserved', count: stats?.reserved ?? 0, color: '#3b82f6' },
    { name: 'Collected', count: stats?.collected ?? 0, color: '#8b5cf6' },
    { name: 'Pending', count: stats?.pending ?? 0, color: '#f59e0b' },
  ];

  return (
    <AppLayout>
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                Live Telemetry &bull; Auto-refreshes every 5s
              </span>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                Real-Time System Dashboard
              </h1>
              <p className="mt-1 text-sm text-orange-50/90">
                Live operational metrics from the ShareMeal SQLite backend
                {lastUpdated ? ` • Last synced at ${lastUpdated}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/25 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Sync Now
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Top KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Available"
            value={stats?.available ?? 0}
            icon={<Package className="h-5 w-5" />}
            accent="emerald"
            progress={pct(stats?.available ?? 0)}
          />
          <StatCard
            label="Reserved"
            value={stats?.reserved ?? 0}
            icon={<Pin className="h-5 w-5" />}
            accent="blue"
            progress={pct(stats?.reserved ?? 0)}
          />
          <StatCard
            label="Collected"
            value={stats?.collected ?? 0}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="violet"
            progress={pct(stats?.collected ?? 0)}
          />
          <StatCard
            label="Pending Approval"
            value={stats?.pending ?? 0}
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
            progress={pct(stats?.pending ?? 0)}
          />
        </div>

        {/* Chart + Summary */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Donation Pipeline Distribution
                </h2>
                <p className="text-xs text-slate-500">Live breakdown across workflow stages</p>
              </div>
              <Activity className="h-5 w-5 text-slate-400" />
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Platform Summary</h2>
                <p className="text-xs text-slate-500">Aggregated accounts &amp; impact</p>
              </div>
              <Users className="h-5 w-5 text-slate-400" />
            </div>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="text-slate-600">Total Users</span>
                <strong className="text-slate-900">{stats?.total_users ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="text-slate-600">Registered Donors</span>
                <strong className="text-slate-900">{stats?.total_donors ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="text-slate-600">Registered NGOs</span>
                <strong className="text-slate-900">{stats?.total_ngos ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="text-slate-600">Total Donations</span>
                <strong className="text-slate-900">{stats?.total_donations ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5">
                <span className="flex items-center gap-2 font-medium text-emerald-800">
                  <Utensils className="h-4 w-4" />
                  Meals Distributed
                </span>
                <strong className="text-emerald-800">{stats?.total_meals ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="flex items-center gap-2 font-semibold text-slate-700">
                  <Server className="h-4 w-4 text-slate-400" />
                  API Status
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    online ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${online ? 'bg-emerald-500' : 'bg-rose-500'}`}
                  />
                  {online ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Feed & Recent Donations */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">Live Activity Feed</h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {activities.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No activity yet.</p>
              ) : (
                activities.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          a.action === 'collect'
                            ? 'bg-amber-500'
                            : a.action === 'reserve'
                              ? 'bg-blue-500'
                              : 'bg-emerald-500'
                        }`}
                      />
                      <span className="truncate text-sm text-slate-700">{a.description}</span>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">
                      {timeAgo(a.created_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
              Recent Donations
            </h2>
            <div className="space-y-3">
              {donations.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No donations yet.</p>
              ) : (
                donations.slice(0, 5).map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{d.food_name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {d.quantity} servings &bull; {d.location}
                      </p>
                    </div>
                    <DonationStatusBadge status={d.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
