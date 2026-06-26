export interface AuthTokens {
  accessToken: string;
  refresh_token: string;
}

export interface ProfileResponse {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  role?: { name: string } | null;
}

export interface UpdateProfilePayload {
  name?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
