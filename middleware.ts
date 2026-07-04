/**
 * Next.js Edge Middleware — JWT authentication guard for protected API routes.
 * middleware.ts
 *
 * Protects:
 *  - /api/v1/admin/* → Admin only
 *  - /api/v1/users/* → Authenticated users (any role)
 *
 * Individual routes still do their own role checks for fine-grained control.
 */

import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'please-set-jwt-secret-in-env-min-32-chars!!'
);

// Routes that don't require authentication
const PUBLIC_ROUTES = [
  '/api/v1/auth/register',
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public routes
  if (PUBLIC_ROUTES.some((r) => pathname.startsWith(r))) {
    return NextResponse.next();
  }

  // Only guard API routes under /api/v1/ (except public routes above)
  if (!pathname.startsWith('/api/v1/')) {
    return NextResponse.next();
  }

  // Verify Bearer token
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Access token required' } },
      { status: 401 }
    );
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);

    // Reject suspended / pending accounts at the middleware level
    if (payload.status === 'suspended') {
      return NextResponse.json(
        { success: false, error: { code: 'ACCOUNT_SUSPENDED', message: 'Tài khoản đã bị đình chỉ' } },
        { status: 403 }
      );
    }

    if (payload.status === 'pending') {
      return NextResponse.json(
        { success: false, error: { code: 'ACCOUNT_PENDING', message: 'Tài khoản đang chờ Admin duyệt' } },
        { status: 403 }
      );
    }

    // Admin-only routes
    if (pathname.startsWith('/api/v1/admin') && payload.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: { code: 'FORBIDDEN', message: 'Không có quyền truy cập' } },
        { status: 403 }
      );
    }

    // Forward request with user context in headers
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-user-id', payload.sub as string);
    requestHeaders.set('x-user-role', payload.role as string);
    requestHeaders.set('x-user-status', payload.status as string);

    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_TOKEN', message: 'Token không hợp lệ hoặc đã hết hạn' } },
      { status: 401 }
    );
  }
}

export const config = {
  matcher: ['/api/v1/:path*'],
};
