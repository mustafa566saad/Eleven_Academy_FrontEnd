import { apiClient } from "@/lib/api/client";
import type {
  ForgotPasswordRequest,
  ResendConfirmationRequest,
  ResetPasswordRequest,
} from "@/types/auth";

export function confirmEmail(userId: string, token: string): Promise<string> {
  return apiClient.get<string>("/Auth/confirm-email", {
    params: { userId, token },
    skipAuth: true,
    responseType: "text",
  });
}

export function resendConfirmation(
  payload: ResendConfirmationRequest
): Promise<string> {
  return apiClient.post<string>("/Auth/resend-confirmation", payload, {
    skipAuth: true,
    responseType: "text",
  });
}

export function forgotPassword(
  payload: ForgotPasswordRequest
): Promise<string> {
  return apiClient.post<string>("/Auth/forgot-password", payload, {
    skipAuth: true,
    responseType: "text",
  });
}

export function resetPassword(payload: ResetPasswordRequest): Promise<string> {
  return apiClient.post<string>("/Auth/reset-password", payload, {
    skipAuth: true,
    responseType: "text",
  });
}
