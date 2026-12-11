import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent?: 'emerald' | 'blue' | 'amber' | 'violet' | 'rose';
  hint?: string;
  progress?: number;
}

const ACCENT_MAP: Record<NonNullable<StatCardProps['accent']>, { bg: string; text: string; bar: string }> = {
  emerald: { bg: 'bg-emerald-50 text-emerald-700', text: 'text-emerald-700', bar: 'bg-emerald-500' },
  blue: { bg: 'bg-blue-50 text-blue-700', text: 'text-blue-700', bar: 'bg-blue-500' },
  amber: { bg: 'bg-amber-50 text-amber-700', text: 'text-amber-700', bar: 'bg-amber-500' },
  violet: { bg: 'bg-violet-50 text-violet-700', text: 'text-violet-700', bar: 'bg-violet-600' },
  rose: { bg: 'bg-rose-50 text-rose-700', text: 'text-rose-700', bar: 'bg-rose-500' },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  accent = 'emerald',
  hint,
  progress,
}) => {
  const palette = ACCENT_MAP[accent];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className={`mt-2 text-3xl font-extrabold tracking-tight ${palette.text}`}>{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${palette.bg}`}>
          {icon}
        </div>
      </div>
      {typeof progress === 'number' && (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${palette.bar}`}
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
};
