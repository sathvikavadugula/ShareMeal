import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Package,
  Phone,
  Pin,
  Radar,
  RefreshCw,
  Search,
  Star,
  User,
  Utensils,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { DonationStatusBadge, ExpiryBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { Donation } from '../types';
import {
  FOOD_CATEGORIES,
  formatExpiryDisplay,
  isDonationExpired,
} from '../utils/formatters';
import { getDonationDistanceKm, SUGGESTED_CITIES } from '../utils/geo';

type ProximityMode = 'recommended' | 'nearest' | 'all';

export const NgoPage: React.FC = () => {
  const { user, refreshProfile, updateCityLocally } = useAuth();
  const { showToast } = useToast();

  const [allDonations, setAllDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [proximity, setProximity] = useState<ProximityMode>('recommended');
  const [expandedMapIds, setExpandedMapIds] = useState<Record<number, boolean>>({});

  // Location modal
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locationInput, setLocationInput] = useState('');
  const [savingLocation, setSavingLocation] = useState(false);

  // Action confirmation modals
  const [reserveTarget, setReserveTarget] = useState<Donation | null>(null);
  const [reserving, setReserving] = useState(false);
  const [collectTarget, setCollectTarget] = useState<Donation | null>(null);
  const [collecting, setCollecting] = useState(false);

  // Rating modal
  const [ratingTarget, setRatingTarget] = useState<Donation | null>(null);
  const [starRating, setStarRating] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      await refreshProfile();
      const data = await api.getDonations();
      setAllDonations(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to load NGO dashboard';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [refreshProfile, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isVerified = user?.verified !== 'pending' && user?.verified !== 'rejected';
  const ngoCity = user?.city || '';

  const availableDonations = useMemo(
    () => allDonations.filter((d) => d.status === 'available'),
    [allDonations]
  );

  const myReservations = useMemo(
    () => allDonations.filter((d) => d.status === 'reserved' && d.reserved_by === user?.id),
    [allDonations, user?.id]
  );

  const myCompleted = useMemo(
    () => allDonations.filter((d) => d.status === 'collected' && d.reserved_by === user?.id),
    [allDonations, user?.id]
  );

  const stats = useMemo(() => {
    const mealsServed = myCompleted.reduce((s, d) => s + (Number(d.quantity) || 0), 0);
    const distinctCities = new Set(
      allDonations.map((d) => (d.location || '').split(',').pop()?.trim()).filter(Boolean)
    );
    return {
      available: availableDonations.length,
      myReserved: myReservations.length,
      mealsServed,
      activeLocations: distinctCities.size || 1,
    };
  }, [allDonations, availableDonations.length, myCompleted, myReservations.length]);

  const filteredAvailable = useMemo(() => {
    const q = search.trim().toLowerCase();
    const c = cityFilter.trim().toLowerCase();

    const list = availableDonations
      .filter((d) => {
        const matchSearch =
          !q ||
          d.food_name.toLowerCase().includes(q) ||
          (d.notes || '').toLowerCase().includes(q);
        const matchType = !typeFilter || d.food_type === typeFilter;
        const matchCity = !c || (d.location || '').toLowerCase().includes(c);
        return matchSearch && matchType && matchCity;
      })
      .map((d) => ({
        donation: d,
        distanceKm: getDonationDistanceKm(d.location, ngoCity),
      }));

    if (proximity === 'recommended') {
      list.sort((a, b) => {
        const distA = a.distanceKm ?? 99999;
        const distB = b.distanceKm ?? 99999;
        const aNear = distA <= 60;
        const bNear = distB <= 60;
        if (aNear && !bNear) return -1;
        if (!aNear && bNear) return 1;
        return distA - distB;
      });
    } else if (proximity === 'nearest') {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));
    }

    return list;
  }, [availableDonations, cityFilter, ngoCity, proximity, search, typeFilter]);

  const toggleMap = (id: number) => {
    setExpandedMapIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openLocationModal = () => {
    setLocationInput(ngoCity);
    setLocationModalOpen(true);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = locationInput.trim();
    if (!cleaned) {
      showToast('Please enter your city or operating area', 'error');
      return;
    }
    setSavingLocation(true);
    try {
      const res = await api.updateLocation(cleaned);
      updateCityLocally(res.user.city);
      setLocationModalOpen(false);
      showToast(`Operating location updated to ${res.user.city}`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update location';
      showToast(msg, 'error');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleReserve = async () => {
    if (!reserveTarget) return;
    setReserving(true);
    try {
      const res = await api.reserveDonation(reserveTarget.id);
      showToast(res.message || 'Food reserved successfully!', 'success');
      setReserveTarget(null);
      await loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to reserve donation';
      showToast(msg, 'error');
    } finally {
      setReserving(false);
    }
  };

  const handleCollect = async () => {
    if (!collectTarget) return;
    const target = collectTarget;
    setCollecting(true);
    try {
      const res = await api.collectDonation(target.id);
      showToast(res.message || 'Marked as collected!', 'success');
      setCollectTarget(null);
      await loadData();
      // Prompt for donor rating & review
      setRatingTarget(target);
      setStarRating(5);
      setRatingComment('');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to mark as collected';
      showToast(msg, 'error');
    } finally {
      setCollecting(false);
    }
  };

  const openRatingModal = (d: Donation) => {
    setRatingTarget(d);
    setStarRating(5);
    setRatingComment('');
  };

  const handleRatingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTarget) return;
    setSubmittingRating(true);
    try {
      await api.submitFeedback(ratingTarget.id, starRating, ratingComment.trim());
      showToast('Thank you for your review and feedback!', 'success');
      setRatingTarget(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to submit rating';
      showToast(msg, 'error');
    } finally {
      setSubmittingRating(false);
    }
  };

  return (
    <AppLayout>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <Building2 className="h-3.5 w-3.5" />
                NGO Relief Portal
              </span>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                NGO Food Relief Dashboard
              </h1>
              <p className="mt-1 text-sm text-blue-50/90">
                Discover nearby surplus food, reserve batches, and manage pickup logistics.
              </p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/25 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Feed
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Location Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Radar className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Your NGO Operating Base
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold text-slate-900">
                  {ngoCity || 'Not Set (Configure location)'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  40&ndash;60 km Radar Active
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Available surplus donations within 40&ndash;60 km are prioritized for rapid pickup.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openLocationModal}
            className="inline-flex items-center gap-2 self-start sm:self-center rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <MapPin className="h-4 w-4" />
            Change Location
          </button>
        </div>

        {/* Verification Warning Banner */}
        {!isVerified && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            <div className="text-sm">
              <strong className="font-bold">
                {user?.verified === 'rejected'
                  ? 'Account Verification Rejected: '
                  : 'Account Verification Pending: '}
              </strong>
              {user?.verified === 'rejected'
                ? 'Your NGO account was not verified. Please contact the Administrator for assistance.'
                : 'Your NGO registration is currently under Admin review. You can browse listings now; reservation capabilities activate once verified.'}
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Available Donations"
            value={stats.available}
            icon={<Package className="h-5 w-5" />}
            accent="blue"
          />
          <StatCard
            label="My Active Pickups"
            value={stats.myReserved}
            icon={<Pin className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            label="Meals Distributed"
            value={stats.mealsServed}
            icon={<Utensils className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Active Locations"
            value={stats.activeLocations}
            icon={<MapPin className="h-5 w-5" />}
            accent="violet"
          />
        </div>

        {/* My Active Pickups */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">
              My Active Pickups
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {myReservations.length} reserved batch(es)
            </span>
          </div>

          {myReservations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              You have no pending pickups right now. Browse available food below and reserve a batch.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {myReservations.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-blue-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{d.food_name}</h3>
                        <p className="text-xs font-medium text-slate-500">
                          {d.food_type} &bull;{' '}
                          <strong className="text-blue-700">{d.quantity} servings</strong>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <DonationStatusBadge status={d.status} />
                        <ExpiryBadge expiryDatetime={d.expiry_datetime} hideIfExpired />
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-sm text-slate-600">
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
                        <div className="flex-1">
                          <span>{d.location}</span>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              d.location
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                          >
                            Maps <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                        <span>Expires: {formatExpiryDisplay(d.expiry_datetime)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 shrink-0 text-slate-400" />
                        <span>Donor: {d.donor_name || 'Anonymous'}</span>
                      </div>
                      {d.donor_phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                          <a
                            href={`tel:${d.donor_phone}`}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            {d.donor_phone}
                          </a>
                        </div>
                      )}
                      {d.notes && (
                        <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs italic text-slate-600">
                          {d.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setCollectTarget(d)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Food Collected
                    </button>
                    <button
                      type="button"
                      onClick={() => openRatingModal(d)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      Rate &amp; Review Donor
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Browse Available Food */}
        <section>
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Browse Available Surplus Food
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Showing {filteredAvailable.length} listing(s)
            </span>
          </div>

          {/* Filter Bar */}
          <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search food name or notes..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:bg-white"
              >
                <option value="">All Categories</option>
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <input
                type="text"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                placeholder="Filter by city..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={proximity}
                onChange={(e) => setProximity(e.target.value as ProximityMode)}
                className="w-full rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-sm font-semibold text-emerald-800 outline-none focus:border-emerald-500"
              >
                <option value="recommended">Recommended (&le; 60 km)</option>
                <option value="nearest">Sort by Closest Distance</option>
                <option value="all">All Distances</option>
              </select>
            </div>

            <div className="lg:col-span-1">
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('');
                  setCityFilter('');
                  setProximity('recommended');
                }}
                className="w-full rounded-xl border border-slate-200 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading available donations...
            </div>
          ) : filteredAvailable.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Package className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base font-semibold text-slate-700">
                No matching food donations found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your filters or adjusting your operating city.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredAvailable.map(({ donation: d, distanceKm }) => {
                const expired = isDonationExpired(d.expiry_datetime);
                const isNearby = distanceKm !== null && distanceKm <= 60;
                const distLabel =
                  distanceKm !== null
                    ? distanceKm < 1
                      ? '< 1 km (Local)'
                      : `~${distanceKm} km`
                    : null;
                const mapExpanded = !!expandedMapIds[d.id];

                return (
                  <div
                    key={d.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all hover:shadow-md ${
                      isNearby
                        ? 'border-emerald-300 ring-1 ring-emerald-500/20'
                        : 'border-slate-200/90'
                    } ${expired ? 'opacity-70' : ''}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-slate-900">{d.food_name}</h3>
                          <p className="text-xs font-medium text-slate-500">
                            {d.food_type} &bull;{' '}
                            <strong className="text-emerald-700">{d.quantity} servings</strong>
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          {expired ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                              Expired
                            </span>
                          ) : (
                            <DonationStatusBadge status={d.status} />
                          )}
                          {distLabel && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                isNearby
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-slate-200 bg-slate-50 text-slate-600'
                              }`}
                            >
                              {isNearby ? `Recommended (${distLabel})` : `${distLabel} away`}
                            </span>
                          )}
                          {!expired && <ExpiryBadge expiryDatetime={d.expiry_datetime} hideIfExpired />}
                        </div>
                      </div>

                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-sm text-slate-600">
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
                          <span>
                            {d.location}{' '}
                            {distLabel && (
                              <span className="font-semibold text-emerald-700">({distLabel})</span>
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                          <span className={expired ? 'font-semibold text-rose-600' : ''}>
                            Expires: {formatExpiryDisplay(d.expiry_datetime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 shrink-0 text-slate-400" />
                          <span>Donor: {d.donor_name || 'Community Donor'}</span>
                        </div>
                        {d.notes && (
                          <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs italic text-slate-600">
                            {d.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={expired || !isVerified}
                          onClick={() => setReserveTarget(d)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                        >
                          <Pin className="h-3.5 w-3.5" />
                          {expired
                            ? 'Expired'
                            : !isVerified
                              ? 'Verification Required'
                              : 'Reserve Food'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMap(d.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Map
                        </button>
                      </div>

                      {mapExpanded && (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
                          <p className="font-bold text-emerald-900">Pickup Location</p>
                          <p className="mt-1 text-emerald-800">
                            {d.location} {distLabel ? `(Distance: ${distLabel})` : ''}
                          </p>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              d.location
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                          >
                            Open in Google Maps
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Location Modal */}
      <Modal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        title="Set NGO Operating Base"
        subtitle="ShareMeal prioritizes surplus food within 40–60 km of your hub."
      >
        <form onSubmit={handleSaveLocation} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              City / Hub Name
            </label>
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="e.g. Hyderabad, Mahabubnagar, Jadcherla"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Select Hub
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUGGESTED_CITIES.slice(0, 10).map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setLocationInput(city)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    locationInput.toLowerCase() === city.toLowerCase()
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setLocationModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingLocation}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {savingLocation ? 'Saving...' : 'Save Location'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reserve Confirmation Modal */}
      <Modal
        open={!!reserveTarget}
        onClose={() => setReserveTarget(null)}
        title="Confirm Reservation"
        subtitle="Lock this food batch for your NGO pickup team."
      >
        <div className="space-y-2 text-sm text-slate-600">
          <p>
            Reserve <strong className="text-slate-900">{reserveTarget?.food_name}</strong> (
            {reserveTarget?.quantity} servings)?
          </p>
          <p className="text-xs text-slate-500">Pickup: {reserveTarget?.location}</p>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setReserveTarget(null)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={reserving}
            onClick={handleReserve}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            {reserving ? 'Reserving...' : 'Confirm Reserve'}
          </button>
        </div>
      </Modal>

      {/* Collect Confirmation Modal */}
      <Modal
        open={!!collectTarget}
        onClose={() => setCollectTarget(null)}
        title="Confirm Food Collection"
        subtitle="Mark this reservation as picked up and distributed."
      >
        <p className="text-sm text-slate-600">
          Confirm that your team has collected{' '}
          <strong className="text-slate-900">{collectTarget?.food_name}</strong> from the donor?
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setCollectTarget(null)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={collecting}
            onClick={handleCollect}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
          >
            {collecting ? 'Confirming...' : 'Confirm Collected'}
          </button>
        </div>
      </Modal>

      {/* Rating & Review Modal */}
      <Modal
        open={!!ratingTarget}
        onClose={() => setRatingTarget(null)}
        title="Rate Food & Donor"
        subtitle={
          ratingTarget
            ? `Review for ${ratingTarget.food_name} to build community trust.`
            : undefined
        }
      >
        <form onSubmit={handleRatingSubmit} className="space-y-4">
          <div className="flex flex-col items-center py-2">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setStarRating(num)}
                  className="p-1 transition-transform hover:scale-110 cursor-pointer"
                  aria-label={`Rate ${num} stars`}
                >
                  <Star
                    className={`h-8 w-8 ${
                      num <= starRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="mt-1.5 text-xs font-medium text-slate-500">
              Selected rating: {starRating} / 5
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Feedback / Remarks
            </label>
            <textarea
              rows={3}
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Food quality, packing, donor cooperation..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setRatingTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Skip
            </button>
            <button
              type="submit"
              disabled={submittingRating}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60 cursor-pointer"
            >
              {submittingRating ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
};
