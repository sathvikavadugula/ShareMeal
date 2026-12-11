import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Package,
  Pin,
  RefreshCw,
  Search,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { DonationStatusBadge } from '../components/ui/Badges';
import { StatCard } from '../components/ui/StatCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { Donation } from '../types';
import {
  FOOD_CATEGORIES,
  formatDate,
  formatExpiryDisplay,
} from '../utils/formatters';

export const HistoryPage: React.FC = () => {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [records, setRecords] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = token ? await api.getDonationHistory() : await api.getDonations();
      setRecords(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to load history';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, token]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter(
      (d) =>
        (!q || d.food_name.toLowerCase().includes(q) || d.location.toLowerCase().includes(q)) &&
        (!statusFilter || d.status === statusFilter) &&
        (!typeFilter || d.food_type === typeFilter)
    );
  }, [records, search, statusFilter, typeFilter]);

  const stats = useMemo(
    () => ({
      total: records.length,
      collected: records.filter((d) => d.status === 'collected').length,
      reserved: records.filter((d) => d.status === 'reserved').length,
      available: records.filter((d) => d.status === 'available').length,
    }),
    [records]
  );

  const pageHeading =
    user?.role === 'ngo'
      ? 'My Pickups & Collection History'
      : user?.role === 'admin'
        ? 'All Platform Donations'
        : 'My Donation History';

  return (
    <AppLayout>
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <ClipboardList className="h-3.5 w-3.5" />
                Records &amp; Audit Trail
              </span>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                {pageHeading}
              </h1>
              <p className="mt-1 text-sm text-emerald-50/90">
                Inspect past and active food donation transactions and delivery outcomes.
              </p>
            </div>
            <button
              type="button"
              onClick={loadHistory}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/25 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Records"
            value={stats.total}
            icon={<ClipboardList className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Completed"
            value={stats.collected}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="violet"
          />
          <StatCard
            label="Reserved"
            value={stats.reserved}
            icon={<Pin className="h-5 w-5" />}
            accent="blue"
          />
          <StatCard
            label="Available"
            value={stats.available}
            icon={<Package className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search food name or location..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-3 pl-9 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
          >
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="collected">Collected</option>
            <option value="pending">Pending</option>
          </select>

          <div className="flex gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
            >
              <option value="">All Types</option>
              {FOOD_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setTypeFilter('');
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">#</th>
                  <th className="px-4 py-3.5">Food Item</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Quantity</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Expiry</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                      Loading donation records...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                      No donation records found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d, idx) => (
                    <tr key={d.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{d.food_name}</div>
                        <div className="text-xs text-slate-500">{d.donor_name || ''}</div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{d.food_type}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">
                        {d.quantity} servings
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 max-w-xs truncate">
                        {d.location}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatExpiryDisplay(d.expiry_datetime)}
                      </td>
                      <td className="px-4 py-3.5">
                        <DonationStatusBadge status={d.status} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">{formatDate(d.created_at)}</td>
                      <td className="px-4 py-3.5 text-slate-500 max-w-xs truncate">
                        {d.notes || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};
