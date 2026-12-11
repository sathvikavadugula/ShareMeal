import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  Bell,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  History,
  ShieldCheck,
  Building2,
  HeartHandshake,
  Activity,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';

export const Navbar: React.FC = () => {
  const { user, token, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    let mounted = true;
    const fetchUnread = async () => {
      try {
        const res = await api.getNotifications(10);
        if (mounted) setUnreadCount(res.unread);
      } catch {
        // Ignore silent badge refresh errors
      }
    };
    fetchUnread();
    const timer = window.setInterval(fetchUnread, 15000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [token]);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    showToast('Logged out successfully', 'info');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-700 font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const roleBadge = user
    ? user.role === 'admin'
      ? { label: 'Admin', classes: 'bg-violet-50 text-violet-700 border-violet-200' }
      : user.role === 'ngo'
        ? { label: 'NGO Partner', classes: 'bg-blue-50 text-blue-700 border-blue-200' }
        : { label: 'Donor', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    : null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-900 hover:opacity-90 transition-opacity"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-sm">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              Share<span className="text-emerald-600">Meal</span>
            </span>
            <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Food Rescue Network
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>

          {!user && (
            <>
              <a
                href="/#how-it-works"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                  setTimeout(() => {
                    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
                  }, 50);
                }}
                className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                How It Works
              </a>
            </>
          )}

          {user?.role === 'donor' && (
            <>
              <NavLink to="/donor" className={navLinkClass}>
                <HeartHandshake className="h-4 w-4" />
                Donor Portal
              </NavLink>
              <NavLink to="/history" className={navLinkClass}>
                <History className="h-4 w-4" />
                My History
              </NavLink>
              <NavLink to="/notifications" className={navLinkClass}>
                <Bell className="h-4 w-4" />
                Notifications
                {unreadCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            </>
          )}

          {user?.role === 'ngo' && (
            <>
              <NavLink to="/ngo" className={navLinkClass}>
                <Building2 className="h-4 w-4" />
                NGO Portal
              </NavLink>
              <NavLink to="/history" className={navLinkClass}>
                <History className="h-4 w-4" />
                My Pickups
              </NavLink>
              <NavLink to="/notifications" className={navLinkClass}>
                <Bell className="h-4 w-4" />
                Notifications
                {unreadCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" />
                Admin Panel
              </NavLink>
              <NavLink to="/dashboard" className={navLinkClass}>
                <Activity className="h-4 w-4" />
                Live Dashboard
              </NavLink>
              <NavLink to="/history" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                All Donations
              </NavLink>
            </>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-3 pr-2 max-w-[240px]">
                <span className="truncate text-sm font-semibold text-slate-800">{user.name}</span>
                {roleBadge && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${roleBadge.classes}`}
                  >
                    {roleBadge.label}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile/Tablet Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile/Tablet Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <NavLink
            to="/"
            end
            className={navLinkClass}
            onClick={() => setMobileOpen(false)}
          >
            Home
          </NavLink>
          {user?.role === 'donor' && (
            <>
              <NavLink to="/donor" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Donor Portal
              </NavLink>
              <NavLink to="/history" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                My History
              </NavLink>
              <NavLink
                to="/notifications"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
              </NavLink>
            </>
          )}
          {user?.role === 'ngo' && (
            <>
              <NavLink to="/ngo" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                NGO Portal
              </NavLink>
              <NavLink to="/history" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                My Pickups
              </NavLink>
              <NavLink
                to="/notifications"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
              </NavLink>
            </>
          )}
          {user?.role === 'admin' && (
            <>
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Admin Panel
              </NavLink>
              <NavLink
                to="/dashboard"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Live Dashboard
              </NavLink>
              <NavLink to="/history" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                All Donations
              </NavLink>
            </>
          )}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <>
                <div className="px-2 py-1 text-xs font-semibold text-slate-500">
                  Signed in as {user.name} ({user.role.toUpperCase()})
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
