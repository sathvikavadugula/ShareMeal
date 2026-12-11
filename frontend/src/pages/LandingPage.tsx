import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  UserPlus,
  UtensilsCrossed,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { ActivityItem, PlatformStats } from '../types';
import { timeAgo } from '../utils/formatters';

export const LandingPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  useEffect(() => {
    let mounted = true;
    const loadPublicData = async () => {
      try {
        const [s, a] = await Promise.all([api.getStats(), api.getActivity(6)]);
        if (mounted) {
          setStats(s);
          setActivities(a);
        }
      } catch {
        // Keep graceful defaults if server is starting
      }
    };
    loadPublicData();
    return () => {
      mounted = false;
    };
  }, []);

  const dashboardPath =
    user?.role === 'ngo' ? '/ngo' : user?.role === 'admin' ? '/admin' : '/donor';

  const workflowSteps = [
    {
      num: '01',
      title: 'Donor Registers',
      desc: 'Restaurants, caterers, and individuals create a verified donor profile.',
      icon: <UserPlus className="h-5 w-5" />,
    },
    {
      num: '02',
      title: 'Upload Surplus',
      desc: 'Submit food category, portion count, expiry timestamp, and pickup address.',
      icon: <ClipboardList className="h-5 w-5" />,
    },
    {
      num: '03',
      title: 'Admin Validation',
      desc: 'Platform moderators review expiry safety and approve listings.',
      icon: <CheckCircle2 className="h-5 w-5" />,
    },
    {
      num: '04',
      title: 'NGO Discovers Food',
      desc: 'Verified NGOs filter by category, city, and 40–60 km proximity radar.',
      icon: <Search className="h-5 w-5" />,
    },
    {
      num: '05',
      title: 'Instant Reservation',
      desc: 'NGOs lock in a batch in real time, preventing duplicate pickups.',
      icon: <Clock className="h-5 w-5" />,
    },
    {
      num: '06',
      title: 'Collect & Rate',
      desc: 'Meals are collected, donors are notified, and quality feedback is recorded.',
      icon: <Truck className="h-5 w-5" />,
    },
  ];

  const features = [
    {
      icon: <MapPin className="h-6 w-6 text-emerald-600" />,
      title: 'Proximity Radar',
      desc: 'Smart 40–60 km distance estimation helps NGOs prioritize nearby food for rapid pickup.',
    },
    {
      icon: <Clock className="h-6 w-6 text-blue-600" />,
      title: 'Real-Time Expiry Alerts',
      desc: 'Color-coded countdown badges highlight urgent meals expiring within hours.',
    },
    {
      icon: <Bell className="h-6 w-6 text-amber-600" />,
      title: 'Instant Notifications',
      desc: 'Automated status alerts at approval, reservation, collection, and review stages.',
    },
    {
      icon: <ShieldCheck className="h-6 w-6 text-violet-600" />,
      title: 'Verified Governance',
      desc: 'Admin approval for NGOs and food listings ensures safety, trust, and accountability.',
    },
    {
      icon: <LayoutDashboard className="h-6 w-6 text-teal-600" />,
      title: 'Live Analytics Dashboard',
      desc: 'Auto-refreshing charts and breakdowns monitor meal distribution impact in real time.',
    },
    {
      icon: <UtensilsCrossed className="h-6 w-6 text-rose-600" />,
      title: 'Quality Feedback Loop',
      desc: 'Post-collection 5-star ratings and remarks strengthen trust between donors and NGOs.',
    },
  ];

  return (
    <AppLayout>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-slate-50 pt-12 pb-20 lg:pt-20 lg:pb-24">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-blue-200/25 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Zero-Waste Community Food Rescue Platform
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Share Surplus Food.{' '}
                <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  Nourish Communities.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
                ShareMeal bridges hotels, event caterers, and households with verified NGOs to
                rescue wholesome surplus meals before they go to waste.
              </p>

              {/* Logged-in quick banner OR 3 Role Cards */}
              {user ? (
                <div className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 shadow-md">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Signed in as {user.role}
                      </span>
                      <h2 className="mt-1 text-xl font-bold text-slate-900">
                        Welcome back, {user.name}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        to={dashboardPath}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
                      >
                        Open {user.role.toUpperCase()} Portal
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        to={user.role === 'admin' ? '/dashboard' : '/history'}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        {user.role === 'admin' ? 'Live Dashboard' : 'My History'}
                      </Link>
                      <button
                        type="button"
                        onClick={logout}
                        className="rounded-xl border border-rose-200 px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {/* Donor Card */}
                  <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
                    <div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <HeartHandshake className="h-5 w-5" />
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900">Food Donors</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Share surplus cooked meals &amp; groceries with local shelters.
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Link
                        to="/login"
                        className="flex-1 rounded-lg bg-emerald-600 py-2 text-center text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                      >
                        Login
                      </Link>
                      <Link
                        to="/register?role=donor"
                        className="flex-1 rounded-lg border border-emerald-200 py-2 text-center text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
                      >
                        Register
                      </Link>
                    </div>
                  </div>

                  {/* NGO Card */}
                  <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
                    <div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900">NGO Partners</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Discover nearby donations, reserve batches &amp; coordinate pickups.
                      </p>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Link
                        to="/login"
                        className="flex-1 rounded-lg bg-blue-600 py-2 text-center text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                      >
                        Login
                      </Link>
                      <Link
                        to="/register?role=ngo"
                        className="flex-1 rounded-lg border border-blue-200 py-2 text-center text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
                      >
                        Register
                      </Link>
                    </div>
                  </div>

                  {/* Admin Card */}
                  <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md">
                    <div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900">Administrator</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Moderate listings, verify NGO credentials &amp; monitor analytics.
                      </p>
                    </div>
                    <div className="mt-4">
                      <Link
                        to="/login?role=admin"
                        className="block w-full rounded-lg bg-violet-700 py-2 text-center text-xs font-semibold text-white hover:bg-violet-800 transition-colors"
                      >
                        Admin Console
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* Hero Live KPIs */}
              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-6">
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {stats?.total_donations ?? 0}
                  </div>
                  <div className="text-xs font-medium text-slate-500">Donations Listed</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-emerald-600 sm:text-3xl">
                    {stats?.total_meals ?? 0}
                  </div>
                  <div className="text-xs font-medium text-slate-500">Meals Served</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-blue-600 sm:text-3xl">
                    {stats?.total_ngos ?? 0}
                  </div>
                  <div className="text-xs font-medium text-slate-500">Registered NGOs</div>
                </div>
              </div>
            </div>

            {/* Right Visual Showcase */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border border-slate-200/80 bg-white/80 p-6 shadow-xl backdrop-blur-sm">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Live Rescue Snapshot
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Real-Time Sync
                  </span>
                </div>

                <div className="space-y-3.5">
                  <div className="animate-float-slow flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl shadow-2xs">
                        🍛
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Vegetable Biryani &bull; 50 servings
                        </p>
                        <p className="text-xs text-slate-500">Banjara Hills, Hyderabad</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      Available
                    </span>
                  </div>

                  <div className="animate-float-delay-1 flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl shadow-2xs">
                        🥗
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Fresh Salad Bowls &bull; 30 servings
                        </p>
                        <p className="text-xs text-slate-500">Reserved by Hope NGO</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800">
                      Reserved
                    </span>
                  </div>

                  <div className="animate-float-delay-2 flex items-center justify-between rounded-2xl border border-violet-100 bg-violet-50/40 p-4">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl shadow-2xs">
                        🍞
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Artisan Bread Loaves &bull; 100 pcs
                        </p>
                        <p className="text-xs text-slate-500">Collected &amp; Distributed</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800">
                      Collected
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-t border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
              End-to-End Workflow
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
              How ShareMeal Works
            </h2>
            <p className="mt-3 text-base text-slate-500">
              A transparent 6-step coordination pipeline from surplus kitchen to community table.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {workflowSteps.map((step) => (
              <div
                key={step.num}
                className="relative rounded-2xl border border-slate-200/90 bg-slate-50/50 p-6 transition-all hover:border-emerald-200 hover:bg-white hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                    {step.icon}
                  </div>
                  <span className="font-display text-2xl font-extrabold text-slate-200">
                    {step.num}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* KEY FEATURES */}
      <section className="border-t border-slate-200/80 bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Platform Capabilities
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
              Built for Speed, Safety &amp; Scale
            </h2>
            <p className="mt-3 text-base text-slate-500">
              Purpose-built tools for donors, field NGOs, and platform administrators.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs transition-all hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 border border-slate-100">
                  {f.icon}
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE COMMUNITY ACTIVITY FEED */}
      <section className="border-t border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Live Community Activity
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Real-time events recorded across the ShareMeal network
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Feed
            </span>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs divide-y divide-slate-100">
            {activities.length > 0 ? (
              activities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        a.action === 'collect'
                          ? 'bg-amber-500'
                          : a.action === 'reserve'
                            ? 'bg-blue-500'
                            : 'bg-emerald-500'
                      }`}
                    />
                    <p className="truncate text-sm font-medium text-slate-800">{a.description}</p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-slate-400">
                    {timeAgo(a.created_at)}
                  </span>
                </div>
              ))
            ) : (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                Activity logs will appear here as donors and NGOs interact with the platform.
              </div>
            )}
          </div>
        </div>
      </section>
    </AppLayout>
  );
};
