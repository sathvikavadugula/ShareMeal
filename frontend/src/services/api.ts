import type {
  ActivityItem,
  AuthUser,
  CreateDonationPayload,
  Donation,
  FeedbackItem,
  FullUser,
  NotificationItem,
  PlatformStats,
  RegisterPayload,
  VerificationStatus,
} from '../types';

const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem('sm_token');
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem('sm_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setStoredAuth(token: string, user: AuthUser): void {
  localStorage.setItem('sm_token', token);
  localStorage.setItem('sm_user', JSON.stringify(user));
}

export function setStoredUser(user: AuthUser): void {
  localStorage.setItem('sm_user', JSON.stringify(user));
}

export function clearStoredAuth(): void {
  localStorage.removeItem('sm_token');
  localStorage.removeItem('sm_user');
}

async function request<T>(
  method: string,
  endpoint: string,
  body?: unknown,
  requireAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (requireAuth) {
    const token = getStoredToken();
    if (!token) {
      throw new ApiError('Please login first', 401);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response fallback
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ message: string; token: string; user: AuthUser }>('POST', '/auth/login', {
      email,
      password,
    }),

  register: (payload: RegisterPayload) =>
    request<{ message: string }>('POST', '/auth/register', payload),

  resetPassword: (email: string, new_password: string) =>
    request<{ message: string }>('POST', '/auth/reset-password', {
      email,
      new_password,
    }),

  getProfile: () => request<FullUser>('GET', '/auth/profile', undefined, true),

  updateLocation: (city: string) =>
    request<{ message: string; user: AuthUser }>(
      'POST',
      '/auth/update-location',
      { city },
      true
    ),

  // Donations
  getDonations: (filters?: Record<string, string>) => {
    const qs = filters ? new URLSearchParams(filters).toString() : '';
    return request<Donation[]>('GET', qs ? `/donations?${qs}` : '/donations');
  },

  getDonationHistory: () =>
    request<Donation[]>('GET', '/donations/history', undefined, true),

  createDonation: (payload: CreateDonationPayload) =>
    request<{ message: string; donation: Donation }>('POST', '/donations', payload, true),

  updateDonation: (id: number, updates: Partial<CreateDonationPayload>) =>
    request<{ message: string; donation: Donation }>(
      'PUT',
      `/donations/${id}`,
      updates,
      true
    ),

  deleteDonation: (id: number) =>
    request<{ message: string }>('DELETE', `/donations/${id}`, undefined, true),

  approveDonation: (id: number) =>
    request<{ message: string }>('PUT', `/donations/${id}/approve`, {}, true),

  reserveDonation: (id: number) =>
    request<{ message: string }>('PUT', `/donations/${id}/reserve`, {}, true),

  collectDonation: (id: number) =>
    request<{ message: string }>('PUT', `/donations/${id}/collect`, {}, true),

  submitFeedback: (id: number, rating: number, comment: string) =>
    request<{ message: string; feedback: FeedbackItem }>(
      'POST',
      `/donations/${id}/feedback`,
      { rating, comment },
      true
    ),

  getFeedback: (id: number) =>
    request<FeedbackItem[]>('GET', `/donations/${id}/feedback`),

  // Users (Admin)
  getUsers: () => request<FullUser[]>('GET', '/users', undefined, true),

  getPendingNGOs: () =>
    request<FullUser[]>('GET', '/users/pending-ngos', undefined, true),

  verifyNGO: (id: number, status: Exclude<VerificationStatus, 'pending'>) =>
    request<{ message: string }>('PUT', `/users/${id}/verify`, { status }, true),

  deleteUser: (id: number) =>
    request<{ message: string }>('DELETE', `/users/${id}`, undefined, true),

  // Notifications
  getNotifications: (limit = 30) =>
    request<{ notifications: NotificationItem[]; unread: number }>(
      'GET',
      `/notifications?limit=${limit}`,
      undefined,
      true
    ),

  markNotificationRead: (id: number) =>
    request<{ message: string }>('PUT', `/notifications/${id}/read`, undefined, true),

  markAllNotificationsRead: () =>
    request<{ message: string }>('PUT', '/notifications/read-all', undefined, true),

  // Stats & Activity
  getStats: () => request<PlatformStats>('GET', '/stats'),

  getActivity: (limit = 10) =>
    request<ActivityItem[]>('GET', `/activity?limit=${limit}`),
};
