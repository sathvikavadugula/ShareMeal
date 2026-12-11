import React from 'react';
import { Clock, CheckCircle2, Pin, PackageCheck, AlertTriangle } from 'lucide-react';
import type { DonationStatus, VerificationStatus } from '../../types';
import { getExpiryUrgency } from '../../utils/formatters';

export const DonationStatusBadge: React.FC<{ status: DonationStatus }> = ({ status }) => {
  const config: Record<
    DonationStatus,
    { label: string; classes: string; icon: React.ReactNode }
  > = {
    pending: {
      label: 'Pending Review',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Clock className="h-3.5 w-3.5" />,
    },
    available: {
      label: 'Available',
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
    reserved: {
      label: 'Reserved',
      classes: 'bg-blue-50 text-blue-800 border-blue-200',
      icon: <Pin className="h-3.5 w-3.5" />,
    },
    collected: {
      label: 'Collected',
      classes: 'bg-violet-50 text-violet-800 border-violet-200',
      icon: <PackageCheck className="h-3.5 w-3.5" />,
    },
  };

  const item = config[status] ?? {
    label: status,
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: null,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.classes}`}
    >
      {item.icon}
      {item.label}
    </span>
  );
};

export const VerificationBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  const config: Record<VerificationStatus, { label: string; classes: string }> = {
    approved: {
      label: 'Verified',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    pending: {
      label: 'Pending Review',
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    rejected: {
      label: 'Rejected',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  };
  const item = config[status] ?? config.pending;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.classes}`}
    >
      {item.label}
    </span>
  );
};

export const ExpiryBadge: React.FC<{
  expiryDatetime?: string | null;
  hideIfExpired?: boolean;
}> = ({ expiryDatetime, hideIfExpired = false }) => {
  const urgency = getExpiryUrgency(expiryDatetime);
  if (!urgency) return null;
  if (urgency.level === 'expired' && hideIfExpired) return null;

  const styles: Record<string, string> = {
    expired: 'bg-rose-50 text-rose-700 border-rose-200',
    urgent: 'bg-rose-50 text-rose-700 border-rose-300',
    soon: 'bg-orange-50 text-orange-700 border-orange-200',
    today: 'bg-amber-50 text-amber-800 border-amber-200',
    fresh: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[urgency.level]}`}
    >
      {urgency.level === 'urgent' || urgency.level === 'expired' ? (
        <AlertTriangle className="h-3.5 w-3.5" />
      ) : (
        <Clock className="h-3.5 w-3.5" />
      )}
      {urgency.label}
    </span>
  );
};
