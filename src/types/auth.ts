// Authentication and User Management Types

export interface User {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  role: UserRole;
  is_active: boolean;
  daily_question_limit: number;
  questions_used_today: number;
  last_query_date?: string;
  created_at: string;
  updated_at: string;
}

export type UserRole = 'user' | 'admin' | 'moderator';

export interface UserSession {
  user: User;
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  full_name?: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  session?: UserSession;
  error?: string;
}

export interface RateLimitInfo {
  daily_limit: number;
  used_today: number;
  remaining: number;
  reset_time: string;
  is_exceeded: boolean;
}

// Admin Management Types
export interface AdminUserUpdate {
  user_id: string;
  daily_question_limit?: number;
  is_active?: boolean;
  role?: UserRole;
}

export interface UserManagementFilters {
  role?: UserRole;
  is_active?: boolean;
  search_email?: string;
  date_range?: {
    start: string;
    end: string;
  };
}

export interface BulkUserAction {
  user_ids: string[];
  action: 'activate' | 'deactivate' | 'update_limit' | 'delete';
  parameters?: Record<string, any>;
}
