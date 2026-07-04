/**
 * Standardized API response helpers.
 * src/lib/api-response.ts
 */

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from './errors';

// --- Types ---

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  data: T;
  message?: string;
  pagination?: Pagination;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

// --- Helpers ---

/**
 * Returns a standardized JSON success response.
 */
export function apiSuccess<T>(
  data: T,
  status: number = 200,
  message?: string,
  pagination?: Pagination,
): NextResponse<ApiSuccessResponse<T>> {
  const body: ApiSuccessResponse<T> = { success: true, data };
  if (message) body.message = message;
  if (pagination) body.pagination = pagination;
  return NextResponse.json(body, { status });
}

/**
 * Returns a standardized JSON error response.
 * Handles AppError, ZodError, and generic Error.
 */
export function apiError(error: unknown): NextResponse<ApiErrorResponse> {
  // Known custom error
  if (error instanceof AppError) {
    return NextResponse.json(
      { success: false, error: { code: error.code, message: error.message } },
      { status: error.statusCode },
    );
  }

  // Zod validation error
  if (error instanceof ZodError) {
    const message = error.issues.map((e) => `${e.path.map(String).join('.')}: ${e.message}`).join('; ');
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message } },
      { status: 422 },
    );
  }

  // Generic / unexpected error
  console.error('[API Error]', error);
  return NextResponse.json(
    { success: false, error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' } },
    { status: 500 },
  );
}
