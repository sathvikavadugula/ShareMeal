export type UserRole = 'donor' | 'ngo' | 'admin';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export type DonationStatus = 'pending' | 'available' | 'reserved' | 'collected';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  verified?: VerificationStatus;
  org_name?: string;
  phone?: string;
}

export interface FullUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserRole;
  org_name: string;
  city: string;
  verified: VerificationStatus;
  created_at: string;
}

export interface Donation {
  id: number;
  donor_id: number;
  food_name: string;
  food_type: string;
  quantity: number;
  expiry_datetime: string;
  location: string;
  notes: string;
  status: DonationStatus;
  reserved_by: number | null;
  reserved_at: string | null;
  collected_at: string | null;
  created_at: string;
  donor_name?: string;
  donor_phone?: string;
  reserved_by_name?: string | null;
}

export interface FeedbackItem {
  id: number;
  donation_id: number;
  user_id: number;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name: string;
  reviewer_role: UserRole;
}

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: NotificationType;
  is_read: number;
  created_at: string;
}

export interface ActivityItem {
  id: number;
  action: string;
  description: string;
  user_id: number | null;
  created_at: string;
}

export interface PlatformStats {
  total_donations: number;
  available: number;
  reserved: number;
  collected: number;
  pending: number;
  total_users: number;
  total_donors: number;
  total_ngos: number;
  pending_ngos: number;
  total_meals: number;
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  role: 'donor' | 'ngo';
  org_name: string;
  city: string;
}

export interface CreateDonationPayload {
  food_name: string;
  food_type: string;
  quantity: number;
  expiry_datetime: string;
  location: string;
  notes: string;
}
