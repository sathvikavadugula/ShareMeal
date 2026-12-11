import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { DonationStatusBadge, VerificationBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { Donation, FullUser, PlatformStats } from '../types';
import {
  formatDate,
  formatExpiryDisplay,
  isDonationExpired,
} from '../utils/formatters';

type AdminTab = 'donations' | 'ngo-verify' | 'users';

export const AdminPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>('donations');

  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [pendingNgos, setPendingNgos] = useState<FullUser[]>([]);
  const [users, setUsers] = useState<FullUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [donationSearch, setDonationSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Confirmations
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    tone: 'danger' | 'success';
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [processingAction, setProcessingAction] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, d, p, u] = await Promise.all([
        api.getStats(),
        api.getDonations(),
        api.getPendingNGOs(),
        api.getUsers(),
      ]);
      setStats(s);
      setDonations(d);
      setPendingNgos(p);
      setUsers(u);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load admin data';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const allNgos = useMemo(() => users.filter((u) => u.role === 'ngo'), [users]);

  const filteredDonations = useMemo(() => {
    const q = donationSearch.trim().toLowerCase();
    if (!q) return donations;
    return donations.filter(
      (d) =>
        d.food_name.toLowerCase().includes(q) ||
        (d.donor_name || '').toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q)
    );
  }, [donationSearch, donations]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        `${u.first_name} ${u.last_name}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.org_name || '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [userSearch, users]);

  const handleApproveDonation = async (id: number) => {
    try {
      const res = await api.approveDonation(id);
      showToast(res.message || 'Donation approved!', 'success');
      await loadAll();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to approve donation';
      showToast(msg, 'error');
    }
  };

  const requestDeleteDonation = (d: Donation) => {
    setConfirmAction({
      title: 'Remove Donation Listing',
      message: `Are you sure you want to delete "${d.food_name}"?`,
      confirmLabel: 'Remove Listing',
      tone: 'danger',
      onConfirm: async () => {
        const res = await api.deleteDonation(d.id);
        showToast(res.message || 'Donation removed', 'success');
        await loadAll();
      },
    });
  };

  const requestVerifyNGO = (ngo: FullUser, status: 'approved' | 'rejected') => {
    setConfirmAction({
      title: status === 'approved' ? 'Approve NGO Account' : 'Reject NGO Account',
      message: `Set verification status for "${ngo.org_name || `${ngo.first_name} ${ngo.last_name}`}" to ${status}?`,
      confirmLabel: status === 'approved' ? 'Approve NGO' : 'Reject NGO',
      tone: status === 'approved' ? 'success' : 'danger',
      onConfirm: async () => {
        const res = await api.verifyNGO(ngo.id, status);
        showToast(res.message || 'Verification updated', 'success');
        await loadAll();
      },
    });
  };

  const requestDeleteUser = (u: FullUser) => {
    setConfirmAction({
      title: 'Delete User Account',
      message: `Delete user "${u.first_name} ${u.last_name}" (${u.email})?`,
      confirmLabel: 'Delete User',
      tone: 'danger',
      onConfirm: async () => {
        const res = await api.deleteUser(u.id);
        showToast(res.message || 'User removed', 'success');
        await loadAll();
      },
    });
  };

  const runConfirmed = async () => {
    if (!confirmAction) return;
    setProcessingAction(true);
    try {
      await confirmAction.onConfirm();
      setConfirmAction(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Action failed';
      showToast(msg, 'error');
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <AppLayout>
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-800 via-purple-700 to-indigo-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                Administrator Control Center
              </span>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                Platform Governance
              </h1>
              <p className="mt-1 text-sm text-purple-100/90">
                Moderate food donations, verify NGO organizations, and manage user accounts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-violet-900 shadow-xs hover:bg-purple-50 transition-colors"
              >
                <Activity className="h-4 w-4" />
                Live Analytics
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/25 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Users"
            value={stats?.total_users ?? 0}
            icon={<Users className="h-5 w-5" />}
            accent="violet"
          />
          <StatCard
            label="Total Donations"
            value={stats?.total_donations ?? 0}
            icon={<Package className="h-5 w-5" />}
            accent="blue"
          />
          <StatCard
            label="Pending Donations"
            value={stats?.pending ?? 0}
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="NGOs to Verify"
            value={stats?.pending_ngos ?? 0}
            icon={<Building2 className="h-5 w-5" />}
            accent="rose"
          />
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('donations')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'donations'
                  ? 'bg-violet-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="h-4 w-4" />
              Donations Moderation
              {(stats?.pending ?? 0) > 0 && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-slate-900">
                  {stats?.pending}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ngo-verify')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'ngo-verify'
                  ? 'bg-violet-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-4 w-4" />
              NGO Verification
              {pendingNgos.length > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {pendingNgos.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-violet-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4" />
              User Directory
            </button>
          </div>
        </div>

        {/* TAB 1: DONATIONS MODERATION */}
        {activeTab === 'donations' && (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Food Donations Moderation
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={donationSearch}
                  onChange={(e) => setDonationSearch(e.target.value)}
                  placeholder="Search item, donor, or city..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5">#</th>
                      <th className="px-4 py-3.5">Food Item</th>
                      <th className="px-4 py-3.5">Donor</th>
                      <th className="px-4 py-3.5">Qty</th>
                      <th className="px-4 py-3.5">Location</th>
                      <th className="px-4 py-3.5">Expiry</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Created</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDonations.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                          No donations found.
                        </td>
                      </tr>
                    ) : (
                      filteredDonations.map((d, idx) => {
                        const expired = isDonationExpired(d.expiry_datetime);
                        return (
                          <tr
                            key={d.id}
                            className={`hover:bg-slate-50/80 ${
                              expired && d.status !== 'collected' ? 'bg-rose-50/30' : ''
                            }`}
                          >
                            <td className="px-4 py-3.5 text-slate-400 font-medium">{idx + 1}</td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-slate-900">{d.food_name}</div>
                              <div className="text-xs text-slate-500">{d.food_type}</div>
                            </td>
                            <td className="px-4 py-3.5 text-slate-700">
                              {d.donor_name || `Donor #${d.donor_id}`}
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-slate-700">
                              {d.quantity} servings
                            </td>
                            <td className="px-4 py-3.5 text-slate-600 max-w-xs truncate">
                              {d.location}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={
                                  expired ? 'font-semibold text-rose-600' : 'text-slate-600'
                                }
                              >
                                {formatExpiryDisplay(d.expiry_datetime)}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col items-start gap-1">
                                <DonationStatusBadge status={d.status} />
                                {expired && d.status !== 'collected' && (
                                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                    Expired
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-slate-500">
                              {formatDate(d.created_at)}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                {d.status === 'pending' && !expired && (
                                  <button
                                    type="button"
                                    onClick={() => handleApproveDonation(d.id)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => requestDeleteDonation(d)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: NGO VERIFICATION */}
        {activeTab === 'ngo-verify' && (
          <div className="space-y-8">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                NGO Accounts Awaiting Verification
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Verify genuine NGO organizations to grant food reservation permissions.
              </p>

              {pendingNgos.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center text-emerald-800">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                  <p className="mt-2 font-semibold">
                    No NGO accounts are pending verification right now.
                  </p>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {pendingNgos.map((n) => (
                    <div
                      key={n.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              {n.org_name || `${n.first_name} ${n.last_name}`}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {n.first_name} {n.last_name} &bull; {n.city || 'No city'}
                            </p>
                          </div>
                          <VerificationBadge status="pending" />
                        </div>
                        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-sm text-slate-600">
                          <p>
                            <strong className="text-slate-700">Email:</strong> {n.email}
                          </p>
                          <p>
                            <strong className="text-slate-700">Phone:</strong> {n.phone || 'N/A'}
                          </p>
                          <p>
                            <strong className="text-slate-700">City:</strong> {n.city || 'N/A'}
                          </p>
                          <p>
                            <strong className="text-slate-700">Registered:</strong>{' '}
                            {formatDate(n.created_at)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() => requestVerifyNGO(n, 'approved')}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => requestVerifyNGO(n, 'rejected')}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                All Registered NGOs
              </h2>
              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3.5">#</th>
                        <th className="px-4 py-3.5">Organization</th>
                        <th className="px-4 py-3.5">Contact</th>
                        <th className="px-4 py-3.5">Email</th>
                        <th className="px-4 py-3.5">Phone</th>
                        <th className="px-4 py-3.5">City</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allNgos.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                            No NGOs registered.
                          </td>
                        </tr>
                      ) : (
                        allNgos.map((n, idx) => (
                          <tr key={n.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3.5 text-slate-400">{idx + 1}</td>
                            <td className="px-4 py-3.5 font-semibold text-slate-900">
                              {n.org_name || '-'}
                            </td>
                            <td className="px-4 py-3.5 text-slate-700">
                              {n.first_name} {n.last_name}
                            </td>
                            <td className="px-4 py-3.5 text-slate-600">{n.email}</td>
                            <td className="px-4 py-3.5 text-slate-600">{n.phone || '-'}</td>
                            <td className="px-4 py-3.5 text-slate-600">{n.city || '-'}</td>
                            <td className="px-4 py-3.5">
                              <VerificationBadge status={n.verified || 'pending'} />
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex gap-2">
                                {n.verified !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => requestVerifyNGO(n, 'approved')}
                                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                )}
                                {n.verified !== 'rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => requestVerifyNGO(n, 'rejected')}
                                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: USER DIRECTORY */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Registered Platform Users
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, or role..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5">#</th>
                      <th className="px-4 py-3.5">Name</th>
                      <th className="px-4 py-3.5">Email</th>
                      <th className="px-4 py-3.5">Phone</th>
                      <th className="px-4 py-3.5">Role</th>
                      <th className="px-4 py-3.5">Organization</th>
                      <th className="px-4 py-3.5">City</th>
                      <th className="px-4 py-3.5">Joined</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u, idx) => (
                      <tr key={u.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3.5 text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-900">
                          {u.first_name} {u.last_name}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                        <td className="px-4 py-3.5 text-slate-600">{u.phone || '-'}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                              u.role === 'admin'
                                ? 'bg-violet-50 text-violet-700'
                                : u.role === 'ngo'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{u.org_name || '-'}</td>
                        <td className="px-4 py-3.5 text-slate-600">{u.city || '-'}</td>
                        <td className="px-4 py-3.5 text-slate-500">{formatDate(u.created_at)}</td>
                        <td className="px-4 py-3.5 text-right">
                          {u.role !== 'admin' ? (
                            <button
                              type="button"
                              onClick={() => requestDeleteUser(u)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          ) : (
                            <span className="text-xs italic text-slate-400">Protected</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Modal */}
      <Modal
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.title || 'Confirm'}
      >
        <p className="text-sm text-slate-600">{confirmAction?.message}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmAction(null)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={processingAction}
            onClick={runConfirmed}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer ${
              confirmAction?.tone === 'success'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {processingAction ? 'Processing...' : confirmAction?.confirmLabel}
          </button>
        </div>
      </Modal>
    </AppLayout>
  );
};
