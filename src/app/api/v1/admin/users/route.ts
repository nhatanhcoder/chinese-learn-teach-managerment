/**
 * GET /api/v1/admin/users
 *
 * Task S1-10 — List all users with filters and pagination.
 * Role: Admin only
 */

import { NextRequest } from 'next/server';
import { apiSuccess, apiError } from '@/lib/api-response';
import { adminUsersQuerySchema } from '@/lib/validations/user.schema';
import { AdminService } from '@/services/admin.service';
import { extractBearerToken, verifyAccessToken } from '@/lib/auth';
import { ForbiddenError, UnauthorizedError } from '@/lib/errors';

export async function GET(req: NextRequest) {
  try {
    // 1. Authenticate
    const token = extractBearerToken(req.headers.get('authorization'));
    if (!token) throw new UnauthorizedError('Access token required');

    const payload = await verifyAccessToken(token);

    // 2. Authorize — Admin only
    if (payload.role !== 'admin') throw new ForbiddenError();
    if (payload.status !== 'active') throw new ForbiddenError('Tài khoản không hoạt động');

    // 3. Parse & validate query params
    const searchParams = Object.fromEntries(req.nextUrl.searchParams);
    const query = adminUsersQuerySchema.parse(searchParams);

    // 4. Business logic
    const result = await AdminService.listUsers(query);

    // 5. Response
    return apiSuccess(result.users, 200, undefined, result.pagination);
  } catch (error) {
    return apiError(error);
  }
}
