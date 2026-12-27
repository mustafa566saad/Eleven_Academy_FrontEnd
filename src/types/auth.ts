/**
 * Matches Eleven.Application.Identity.DTOs.UserDto
 */
export interface UserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  preferredLanguage: string | null;
  timeZone: string | null;
  roles: string[];
  permissions: string[];
}

/**
 * Browser session response. The server keeps the refresh token.
 */
export interface AuthResponseDto {
  accessToken: string;
  expiresAt: string;
  user: UserDto;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  address: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResendConfirmationRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
  confirmPassword: string;
}
