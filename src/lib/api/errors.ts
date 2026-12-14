import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ProblemDetails, ValidationProblemDetails } from "@/types/api";

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly problem: ValidationProblemDetails;
  public readonly errors: Record<string, string[]>;

  constructor(status: number, problem: ValidationProblemDetails) {
    const message =
      problem.detail ||
      problem.title ||
      `Request failed with status ${status}`;
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.problem = problem;
    this.errors = problem.errors ?? {};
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

export async function parseProblemDetails(
  response: Response
): Promise<ApiRequestError> {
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

  return new ApiRequestError(response.status, problem);
}

/**
 * Maps ASP.NET Core ValidationProblemDetails.errors keys (PascalCase or camelCase)
 * onto React Hook Form fields cleanly.
 */
export function applyValidationErrorsToForm<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>
): string | null {
  if (!isApiRequestError(error)) {
    return error instanceof Error ? error.message : "An unexpected error occurred";
  }

  if (error.isValidationError) {
    let mappedAny = false;
    for (const [rawKey, messages] of Object.entries(error.errors)) {
      if (!messages?.length) continue;
      // Convert ASP.NET PascalCase keys (e.g. "FirstName") to camelCase ("firstName")
      const normalizedKey =
        rawKey.charAt(0).toLowerCase() + rawKey.slice(1);
      setError(normalizedKey as Path<TFieldValues>, {
        type: "server",
        message: messages[0],
      });
      mappedAny = true;
    }
    if (mappedAny) return error.problem.detail ?? null;
  }

  return error.message;
}
