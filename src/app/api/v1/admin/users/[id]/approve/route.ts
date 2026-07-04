/**
 * PATCH /api/v1/admin/users/[id]/approve
 *
 * Task S1-11 — Approve a pending user account (status: pending → active).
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
    const result = await AdminService.approveUser(params.id);

    // 4. Response
    return apiSuccess(result, 200, 'Tài khoản đã được duyệt');
  } catch (error) {
    return apiError(error);
  }
}
