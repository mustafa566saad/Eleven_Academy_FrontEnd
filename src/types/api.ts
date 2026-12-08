/**
 * Matches Eleven.Domain.Common.PagedResult<T> from OpenAPI v1
 */
export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/**
 * RFC 7807 ProblemDetails (Microsoft.AspNetCore.Mvc.ProblemDetails)
 */
export interface ProblemDetails {
  type?: string | null;
  title?: string | null;
  status?: number | null;
  detail?: string | null;
  instance?: string | null;
  [key: string]: unknown;
}

/**
 * RFC 7807 ValidationProblemDetails (400 with field errors dictionary)
 */
export interface ValidationProblemDetails extends ProblemDetails {
  errors?: Record<string, string[]> | null;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}
