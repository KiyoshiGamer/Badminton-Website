export interface UserProfile {
  id: string;
  email: string;
  name: string;
  tier: string;
  matchesPlayed: number;
  winRate: string;
  ladderRank: number | null;
}

export interface AuthSession {
  id: string;
  userId: string;
  expiresAt: string;
  user: UserProfile;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  authenticated: boolean;
  user?: UserProfile;
  redirectUrl?: string;
}

export interface CourtBookingItem {
  id: string;
  court: string;
  date: string;
  time: string;
  status: string;
}

export interface DashboardSummary {
  user: UserProfile;
  stats: {
    matchesPlayed: number;
    winRate: string;
    ladderRank: string;
    upcomingCount: number;
  };
  bookings: CourtBookingItem[];
}

export interface ApiErrorResponse {
  error: string;
  code: string;
}
