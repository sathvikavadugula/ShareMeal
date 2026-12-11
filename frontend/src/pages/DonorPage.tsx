import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  HeartHandshake,
  MapPin,
  Package,
  PlusCircle,
  RefreshCw,
  Star,
  Trash2,
  Utensils,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { DonationStatusBadge, ExpiryBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { Donation, FeedbackItem } from '../types';
import {
  FOOD_CATEGORIES,
  formatExpiryDisplay,
  getMinLocalDatetime,
  timeAgo,
} from '../utils/formatters';

export const DonorPage: React.FC = () => {
  const { showToast } = useToast();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Create form state
  const [foodName, setFoodName] = useState('');
  const [foodType, setFoodType] = useState<string>(FOOD_CATEGORIES[0]);
  const [quantity, setQuantity] = useState('');
  const [expiry, setExpiry] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit modal state
  const [editing, setEditing] = useState<Donation | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<string>(FOOD_CATEGORIES[0]);
  const [editQty, setEditQty] = useState('');
  const [editExpiry, setEditExpiry] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirm modal
  const [deleting, setDeleting] = useState<Donation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Feedback modal
  const [feedbackTarget, setFeedbackTarget] = useState<Donation | null>(null);
  const [feedbackItems, setFeedbackItems] = useState<FeedbackItem[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);

  const loadDonations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getDonationHistory();
      setDonations(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to load donations';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  const kpis = useMemo(() => {
    const total = donations.length;
    const servings = donations.reduce((sum, d) => sum + (Number(d.quantity) || 0), 0);
    const collected = donations.filter((d) => d.status === 'collected').length;
    const active = donations.filter((d) =>
      ['pending', 'available', 'reserved'].includes(d.status)
    ).length;
    return { total, servings, collected, active };
  }, [donations]);

  const filteredDonations = useMemo(() => {
    if (statusFilter === 'all') return donations;
    return donations.filter((d) => d.status === statusFilter);
  }, [donations, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const expiryDate = new Date(expiry);
    if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
      showToast('Food expiry date & time must be in the future', 'error');
      return;
    }
    const qtyNum = parseInt(quantity, 10);
    if (Number.isNaN(qtyNum) || qtyNum < 1) {
      showToast('Quantity must be at least 1 serving', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createDonation({
        food_name: foodName.trim(),
        food_type: foodType,
        quantity: qtyNum,
        expiry_datetime: expiry,
        location: location.trim(),
        notes: notes.trim(),
      });
      showToast(res.message || 'Donation submitted!', 'success');
      setFoodName('');
      setFoodType(FOOD_CATEGORIES[0]);
      setQuantity('');
      setExpiry('');
      setLocation('');
      setNotes('');
      await loadDonations();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to submit donation';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (d: Donation) => {
    setEditing(d);
    setEditName(d.food_name);
    setEditType(d.food_type);
    setEditQty(String(d.quantity));
    setEditExpiry(d.expiry_datetime);
    setEditLocation(d.location);
    setEditNotes(d.notes || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const qtyNum = parseInt(editQty, 10);
    if (Number.isNaN(qtyNum) || qtyNum < 1) {
      showToast('Quantity must be at least 1', 'error');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await api.updateDonation(editing.id, {
        food_name: editName.trim(),
        food_type: editType,
        quantity: qtyNum,
        expiry_datetime: editExpiry,
        location: editLocation.trim(),
        notes: editNotes.trim(),
      });
      showToast(res.message || 'Donation updated', 'success');
      setEditing(null);
      await loadDonations();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update donation';
      showToast(msg, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const res = await api.deleteDonation(deleting.id);
      showToast(res.message || 'Donation removed', 'success');
      setDeleting(null);
      await loadDonations();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to delete donation';
      showToast(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const openFeedback = async (d: Donation) => {
    setFeedbackTarget(d);
    setLoadingFeedback(true);
    try {
      const items = await api.getFeedback(d.id);
      setFeedbackItems(items);
    } catch {
      setFeedbackItems([]);
    } finally {
      setLoadingFeedback(false);
    }
  };

  const statusHelperText = (d: Donation): string => {
    if (d.status === 'pending') return 'Awaiting admin review before listing.';
    if (d.status === 'available') return 'Visible to verified NGOs for reservation.';
    if (d.status === 'reserved') return `Reserved by ${d.reserved_by_name || 'an NGO'}.`;
    if (d.status === 'collected') return `Collected by ${d.reserved_by_name || 'an NGO'}.`;
    return '';
  };

  return (
    <AppLayout>
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <HeartHandshake className="h-3.5 w-3.5" />
                Donor Portal
              </span>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                Donor Dashboard
              </h1>
              <p className="mt-1 text-sm text-emerald-50/90">
                Upload surplus food, monitor verification status, and track NGO pickups.
              </p>
            </div>
            <button
              type="button"
              onClick={loadDonations}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/25 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Listings
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Donations"
            value={kpis.total}
            icon={<Package className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Total Servings"
            value={kpis.servings}
            icon={<Utensils className="h-5 w-5" />}
            accent="blue"
          />
          <StatCard
            label="Collected by NGOs"
            value={kpis.collected}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="violet"
          />
          <StatCard
            label="Active / Pending"
            value={kpis.active}
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Upload Form */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <PlusCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Upload Surplus Food</h2>
                  <p className="text-xs text-slate-500">All listings are reviewed by Admin first</p>
                </div>
              </div>

              <form onSubmit={handleCreate} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Food Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="e.g. Vegetable Biryani, Bread Loaves"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Food Category *
                    </label>
                    <select
                      value={foodType}
                      onChange={(e) => setFoodType(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                    >
                      {FOOD_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Quantity (Servings) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="e.g. 50"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Consume Before (Expiry Date &amp; Time) *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    min={getMinLocalDatetime()}
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Pickup Address &amp; Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Hotel Green Park, Banjara Hills, Hyderabad"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Special Instructions / Allergen Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Freshly prepared 2 hours ago. Kept refrigerated. Vegetarian."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                  />
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Donation'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFoodName('');
                      setQuantity('');
                      setExpiry('');
                      setLocation('');
                      setNotes('');
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Listings */}
          <div className="lg:col-span-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center mb-4">
              <h2 className="font-display text-xl font-bold text-slate-900">
                My Active Listings
              </h2>
              <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
                {(['all', 'pending', 'available', 'reserved', 'collected'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading your donations...
              </div>
            ) : filteredDonations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Package className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-base font-semibold text-slate-700">
                  {donations.length === 0
                    ? "You haven't uploaded any food donations yet"
                    : 'No donations match this filter'}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {donations.length === 0
                    ? 'Fill out the form on the left to submit your first surplus meal batch.'
                    : 'Try switching status tabs above.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredDonations.map((d) => {
                  const canEdit = !['reserved', 'collected'].includes(d.status);
                  const canDelete = d.status !== 'reserved';
                  return (
                    <div
                      key={d.id}
                      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:shadow-md"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">{d.food_name}</h3>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                              {d.food_type}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-emerald-700">
                            {d.quantity} servings
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <DonationStatusBadge status={d.status} />
                          {d.status !== 'collected' && (
                            <ExpiryBadge expiryDatetime={d.expiry_datetime} hideIfExpired />
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3.5 text-sm text-slate-600 sm:grid-cols-2">
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                          <span>{d.location}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Clock className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                          <span>Expires: {formatExpiryDisplay(d.expiry_datetime)}</span>
                        </div>
                      </div>

                      {d.notes && (
                        <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs italic text-slate-600">
                          {d.notes}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                        <span className="text-xs font-medium text-slate-500">
                          {statusHelperText(d)}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => openEdit(d)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={!canDelete}
                            onClick={() => setDeleting(d)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                          {d.status === 'collected' && (
                            <button
                              type="button"
                              onClick={() => openFeedback(d)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                            >
                              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                              View Rating
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit Donation"
        subtitle={editing ? `Update details for ${editing.food_name}` : undefined}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Food Item Name *
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Category *
              </label>
              <select
                value={editType}
                onChange={(e) => setEditType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Quantity *
              </label>
              <input
                type="number"
                min={1}
                required
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Expiry Date &amp; Time *
            </label>
            <input
              type="datetime-local"
              required
              value={editExpiry}
              onChange={(e) => setEditExpiry(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Pickup Address *
            </label>
            <input
              type="text"
              required
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Notes
            </label>
            <textarea
              rows={2}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete Donation"
        subtitle="This action cannot be undone."
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to remove{' '}
          <strong className="text-slate-900">{deleting?.food_name}</strong>?
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setDeleting(null)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            {isDeleting ? 'Deleting...' : 'Delete Donation'}
          </button>
        </div>
      </Modal>

      {/* Feedback Modal */}
      <Modal
        open={!!feedbackTarget}
        onClose={() => setFeedbackTarget(null)}
        title="Rating & Feedback"
        subtitle={
          feedbackTarget ? `Reviews received for ${feedbackTarget.food_name}` : undefined
        }
      >
        {loadingFeedback ? (
          <p className="py-6 text-center text-sm text-slate-500">Loading reviews...</p>
        ) : feedbackItems.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No ratings or reviews received yet for this donation.
          </p>
        ) : (
          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {feedbackItems.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < r.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 text-xs font-bold text-slate-700">
                      ({r.rating}/5)
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{timeAgo(r.created_at)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  &ldquo;{r.comment || 'No comment provided.'}&rdquo;
                </p>
                <p className="mt-1.5 text-xs font-medium text-blue-700">
                  Reviewed by: {r.reviewer_name} ({r.reviewer_role.toUpperCase()})
                </p>
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => setFeedbackTarget(null)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </Modal>
    </AppLayout>
  );
};
