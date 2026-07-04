/**
 * PATCH /api/v1/admin/users/[id]/suspend
 *
 * Task S1-12 — Suspend a user account.
 * Role: Admin only
 */

import { NextRequest } from 'next/server';
import { apiSuccess, apiError } from '@/lib/api-response';
import { AdminService } from '@/services/admin.service';
import { extractBearerToken, verifyAccessToken } from '@/lib/auth';
import { ForbiddenError, UnauthorizedError } from '@/lib/errors';

interface RouteParams {
  params: { id: string };
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    // 1. Authenticate
    const token = extractBearerToken(req.headers.get('authorization'));
    if (!token) throw new UnauthorizedError('Access token required');

    const payload = await verifyAccessToken(token);

    // 2. Authorize — Admin only
    if (payload.role !== 'admin') throw new ForbiddenError();
    if (payload.status !== 'active') throw new ForbiddenError('Tài khoản không hoạt động');

    // 3. Business logic
    const result = await AdminService.suspendUser(params.id);

    // 4. Response
    return apiSuccess(result, 200, 'Tài khoản đã bị đình chỉ');
  } catch (error) {
    return apiError(error);
  }
}
