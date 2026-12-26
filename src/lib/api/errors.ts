import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ProblemDetails, ValidationProblemDetails } from "@/types/api";
import { cooldownExpiry, retryExpiration, type AuthPolicy } from "@/lib/auth/rate-limit";

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly problem: ValidationProblemDetails;
  public readonly errors: Record<string, string[]>;
  public readonly retryAt?: number;
  public readonly policy?: AuthPolicy;

  constructor(status: number, problem: ValidationProblemDetails, retryAt?: number, policy?: AuthPolicy) {
    const message =
      problem.detail ||
      problem.title ||
      `Request failed with status ${status}`;
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.problem = problem;
    this.errors = problem.errors ?? {};
    this.retryAt = retryAt;
    this.policy = policy;
  }

  get isValidationError(): boolean {
    return this.status === 400 && Object.keys(this.errors).length > 0;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }
}

export function isApiRequestError(error: unknown): error is ApiRequestError {
  return error instanceof ApiRequestError;
}

export function isRateLimited(error: unknown): error is ApiRequestError & { status: 429 } {
  return isApiRequestError(error) && error.status === 429;
}

export async function parseProblemDetails(
  response: Response,
  policy?: AuthPolicy,
): Promise<ApiRequestError> {
  let retryAt: number | undefined;
  if (response.status === 429) {
    retryAt = retryExpiration(response.headers.get("Retry-After"));
    if (policy) cooldownExpiry(policy, retryAt);
  }
  const contentType = response.headers.get("content-type") ?? "";
  let problem: ValidationProblemDetails = {
    status: response.status,
    title: response.statusText || "Request Error",
  };

  if (
    contentType.includes("application/problem+json") ||
    contentType.includes("application/json")
  ) {
    try {
      const parsed = (await response.json()) as ProblemDetails & {
        errors?: Record<string, string[]>;
      };
      problem = {
        ...problem,
        ...parsed,
        status: parsed.status ?? response.status,
      };
    } catch {
      // fallback to status text
    }
  } else if (response.status < 500) {
    try {
      const text = await response.text();
      if (text) problem.detail = text.slice(0, 300);
    } catch {
      // ignore
    }
  } else {
    problem.detail = "A server error occurred. Please try again shortly.";
  }

  return new ApiRequestError(response.status, problem, retryAt, policy);
}

/**
 * Extracts a user-facing error message from an ApiRequestError, flattening
 * ASP.NET Core ValidationProblemDetails.errors when present.
 */
export function formatApiError(
  error: unknown,
  fallback = "An unexpected error occurred"
): string {
  // SessionNotice owns this warning, even when several mutations fail together.
  if (isRateLimited(error) && error.policy === "refresh") return "";
  if (!isApiRequestError(error)) {
    return error instanceof Error ? error.message : fallback;
  }
  if (error.isValidationError) {
    const messages = Object.values(error.errors)
      .flat()
      .filter((m): m is string => Boolean(m && m.trim()));
    if (messages.length > 0) {
      return messages.join(" • ");
    }
  }
  return error.message || fallback;
}

/**
 * Maps ASP.NET Core ValidationProblemDetails.errors keys (PascalCase or camelCase)
 * onto React Hook Form fields cleanly, returning any unrendered/model-level errors
 * for display in a top-level alert banner.
 */
export function applyValidationErrorsToForm<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  hiddenFields: string[] = []
): string | null {
  if (isRateLimited(error) && error.policy) return null;
  if (!isApiRequestError(error)) {
    return error instanceof Error ? error.message : "An unexpected error occurred";
  }

  if (error.isValidationError) {
    const hiddenSet = new Set(hiddenFields.map((f) => f.toLowerCase()));
    const unmappedMessages: string[] = [];
    let mappedAny = false;

    for (const [rawKey, messages] of Object.entries(error.errors)) {
      if (!messages?.length) continue;
      if (!rawKey.trim()) {
        unmappedMessages.push(...messages);
        continue;
      }
      // Convert ASP.NET PascalCase keys (e.g. "FirstName") to camelCase ("firstName")
      const normalizedKey =
        rawKey.charAt(0).toLowerCase() + rawKey.slice(1);
      if (hiddenSet.has(normalizedKey.toLowerCase())) {
        unmappedMessages.push(...messages);
        continue;
      }
      setError(normalizedKey as Path<TFieldValues>, {
        type: "server",
        message: messages[0],
      });
      mappedAny = true;
    }

    if (unmappedMessages.length > 0) {
      return unmappedMessages.join(" • ");
    }
    if (mappedAny) return error.problem.detail ?? null;
  }

  return error.message;
}
