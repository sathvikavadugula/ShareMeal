import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, UtensilsCrossed, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import { Modal } from '../components/ui/Modal';

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isAdmin = searchParams.get('role') === 'admin';
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetPwd, setResetPwd] = useState('');
  const [resetting, setResetting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      showToast('Please enter your email and password', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      if (user.role === 'donor') navigate('/donor');
      else if (user.role === 'ngo') navigate('/ngo');
      else navigate('/admin');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to login';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openForgot = () => {
    setResetEmail(email.trim());
    setResetPwd('');
    setForgotOpen(true);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetPwd.length < 6) {
      showToast('Password must be at least 6 characters long', 'error');
      return;
    }
    setResetting(true);
    try {
      const res = await api.resetPassword(resetEmail.trim(), resetPwd);
      showToast(res.message || 'Password reset successfully!', 'success');
      setForgotOpen(false);
      setEmail(resetEmail.trim());
      setPassword(resetPwd);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to reset password';
      showToast(msg, 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-50 via-emerald-50/40 to-slate-100 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div
          className={`rounded-3xl border bg-white p-8 shadow-xl ${
            isAdmin ? 'border-t-4 border-slate-200 border-t-violet-700' : 'border-slate-200/90'
          }`}
        >
          {/* Logo */}
          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm ${
                isAdmin
                  ? 'bg-gradient-to-br from-violet-700 to-purple-700'
                  : 'bg-gradient-to-br from-emerald-600 to-teal-600'
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="h-6 w-6" />
              ) : (
                <UtensilsCrossed className="h-6 w-6" />
              )}
            </div>
            <span className="mt-3 font-display text-xl font-extrabold text-slate-900">
              ShareMeal
            </span>
          </div>

          {/* Switcher */}
          {!isAdmin && (
            <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <div className="rounded-lg bg-white py-2 text-center text-sm font-semibold text-slate-900 shadow-2xs">
                Login
              </div>
              <Link
                to="/register"
                className="rounded-lg py-2 text-center text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Register
              </Link>
            </div>
          )}

          {isAdmin && (
            <div className="mt-4 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold tracking-wide text-violet-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                ADMINISTRATOR ACCESS
              </span>
            </div>
          )}

          <div className="mt-6 text-center">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              {isAdmin ? 'Administrator Login' : 'Welcome Back'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? 'Enter administrative credentials to access platform controls'
                : 'Sign in to manage donations and food distribution'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <button
                  type="button"
                  onClick={openForgot}
                  className={`text-xs font-semibold hover:underline cursor-pointer ${
                    isAdmin ? 'text-violet-700' : 'text-emerald-700'
                  }`}
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-11 pl-10 text-sm text-slate-900 outline-none transition-all focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full rounded-xl py-3 text-sm font-semibold text-white shadow-sm transition-all cursor-pointer disabled:opacity-60 ${
                isAdmin
                  ? 'bg-violet-700 hover:bg-violet-800'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {submitting ? 'Signing in...' : isAdmin ? 'Sign In as Admin' : 'Sign In'}
            </button>
          </form>

          {isAdmin ? (
            <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
              <p>Restricted Access &bull; Authorized Personnel Only</p>
              <Link
                to="/login"
                className="mt-2 inline-block font-semibold text-violet-700 hover:underline"
              >
                &larr; Switch to Donor / NGO Login
              </Link>
            </div>
          ) : (
            <div className="mt-6 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
                Register here
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Reset Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        subtitle="Enter your registered email address and choose a new password."
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Registered Email
            </label>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="your-email@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              New Password (min 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={resetPwd}
              onChange={(e) => setResetPwd(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-3 focus:ring-emerald-500/15"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resetting}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {resetting ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
