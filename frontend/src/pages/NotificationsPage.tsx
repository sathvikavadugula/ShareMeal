import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import type { NotificationItem, NotificationType } from '../types';
import { timeAgo } from '../utils/formatters';

export const NotificationsPage: React.FC = () => {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getNotifications(30);
      setNotifications(data.notifications);
      setUnread(data.unread);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to load notifications';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (n: NotificationItem) => {
    if (n.is_read) return;
    try {
      await api.markNotificationRead(n.id);
      await loadNotifications();
    } catch {
      // Ignore silent failure
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      showToast('All notifications marked as read', 'success');
      await loadNotifications();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to mark all as read';
      showToast(msg, 'error');
    }
  };

  const iconForType = (type: NotificationType) => {
    if (type === 'success') return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
    if (type === 'warning') return <AlertTriangle className="h-5 w-5 text-amber-600" />;
    if (type === 'error') return <XCircle className="h-5 w-5 text-rose-600" />;
    return <Info className="h-5 w-5 text-blue-600" />;
  };

  const borderForType = (type: NotificationType) => {
    if (type === 'success') return 'border-l-emerald-500';
    if (type === 'warning') return 'border-l-amber-500';
    if (type === 'error') return 'border-l-rose-500';
    return 'border-l-blue-500';
  };

  return (
    <AppLayout>
      <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <Bell className="h-3.5 w-3.5" />
                Activity Alerts
              </span>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
                Notifications
              </h1>
              <p className="mt-1 text-sm text-orange-50/90">
                Stay updated with approvals, NGO reservations, pickups, and ratings.
              </p>
            </div>
            <button
              type="button"
              onClick={loadNotifications}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/25 transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Your Notifications
            </h2>
            {unread > 0 && (
              <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-xs font-bold text-white">
                {unread} unread
              </span>
            )}
          </div>

          {notifications.length > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <CheckCheck className="h-4 w-4 text-emerald-600" />
              Mark All Read
            </button>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Bell className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-semibold text-slate-700">No notifications yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Start donating or reserving food to receive real-time alerts.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleMarkRead(n)}
                className={`flex items-start gap-4 rounded-2xl border border-slate-200 border-l-4 p-5 shadow-2xs transition-all cursor-pointer ${borderForType(
                  n.type
                )} ${n.is_read ? 'bg-white' : 'bg-emerald-50/40 hover:bg-emerald-50/60'}`}
              >
                <div className="mt-0.5 shrink-0">{iconForType(n.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                    <span className="shrink-0 text-xs text-slate-400">
                      {timeAgo(n.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                </div>
                {!n.is_read && (
                  <span
                    className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500"
                    title="Unread"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};
