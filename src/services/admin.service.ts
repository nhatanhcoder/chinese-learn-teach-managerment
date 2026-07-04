/**
 * Admin Service — Business logic for admin operations.
 * src/services/admin.service.ts
 *
 * Covers:
 *  - S1-10: GET /api/v1/admin/users   → listUsers()
 *  - S1-11: PATCH .../approve         → approveUser()
 *  - S1-12: PATCH .../suspend         → suspendUser()
 *  - S4-04: GET /api/v1/admin/api-quota → getApiQuota()
 */

import { Prisma, UserRole, UserStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { NotFoundError, BadRequestError } from '@/lib/errors';
import type { AdminUsersQuery, ApiQuotaQuery } from '@/lib/validations/user.schema';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UserListItem {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  hsk_level: number | null;
  created_at: Date;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface UserListResult {
  users: UserListItem[];
  pagination: PaginationMeta;
}

export interface ApproveOrSuspendResult {
  id: string;
  email: string;
  status: UserStatus;
}

export interface DailyQuota {
  log_date: string;   // YYYY-MM-DD
  total_calls: number;
  cache_hits: number;
  cache_misses: number;
  cache_hit_ratio: number;
}

export interface ApiQuotaResult {
  summary: {
    total_calls: number;
    total_cache_hits: number;
    total_cache_misses: number;
    cache_hit_ratio: number;
  };
  daily: DailyQuota[];
}

// ─── Service ─────────────────────────────────────────────────────────────────

export class AdminService {
  /**
   * S1-10 — List all users with optional filters and pagination.
   */
  static async listUsers(query: AdminUsersQuery): Promise<UserListResult> {
    const { status, role, search, page, limit } = query;

    // Build Prisma where clause
    const where: Prisma.UserWhereInput = {};

    if (status) where.status = status as UserStatus;
    if (role) where.role = role as UserRole;

    if (search) {
      const term = search.trim();
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { fullName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          hskLevel: true,
          createdAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        full_name: u.fullName,
        role: u.role,
        status: u.status,
        hsk_level: u.hskLevel,
        created_at: u.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * S1-11 — Approve a pending user account (pending → active).
   */
  static async approveUser(id: string): Promise<ApproveOrSuspendResult> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, status: true },
    });

    if (!user) {
      throw new NotFoundError('Người dùng không tồn tại', 'USER_NOT_FOUND');
    }

    if (user.status === 'active') {
      throw new BadRequestError('Tài khoản đã ở trạng thái active', 'ALREADY_ACTIVE');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { status: 'active' },
      select: { id: true, email: true, status: true },
    });

    return {
      id: updated.id,
      email: updated.email,
      status: updated.status,
    };
  }

  /**
   * S1-12 — Suspend a user account.
   */
  static async suspendUser(id: string): Promise<ApproveOrSuspendResult> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, status: true },
    });

    if (!user) {
      throw new NotFoundError('Người dùng không tồn tại', 'USER_NOT_FOUND');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { status: 'suspended' },
      select: { id: true, email: true, status: true },
    });

    return {
      id: updated.id,
      email: updated.email,
      status: updated.status,
    };
  }

  /**
   * S4-04 — Get API quota usage logs aggregated by day range.
   * Default: last 30 days.
   */
  static async getApiQuota(query: ApiQuotaQuery): Promise<ApiQuotaResult> {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const fromDate = query.from ? new Date(`${query.from}T00:00:00Z`) : thirtyDaysAgo;
    const toDate = query.to ? new Date(`${query.to}T23:59:59Z`) : today;

    const logs = await prisma.apiQuotaLog.findMany({
      where: {
        logDate: {
          gte: fromDate,
          lte: toDate,
        },
      },
      orderBy: { logDate: 'asc' },
    });

    // Aggregate totals
    const totalCalls = logs.reduce((sum, l) => sum + l.totalCalls, 0);
    const totalHits = logs.reduce((sum, l) => sum + l.cacheHits, 0);
    const totalMisses = logs.reduce((sum, l) => sum + l.cacheMisses, 0);

    const daily: DailyQuota[] = logs.map((l) => ({
      log_date: l.logDate.toISOString().slice(0, 10),
      total_calls: l.totalCalls,
      cache_hits: l.cacheHits,
      cache_misses: l.cacheMisses,
      cache_hit_ratio: l.totalCalls > 0 ? l.cacheHits / l.totalCalls : 0,
    }));

    return {
      summary: {
        total_calls: totalCalls,
        total_cache_hits: totalHits,
        total_cache_misses: totalMisses,
        cache_hit_ratio: totalCalls > 0 ? totalHits / totalCalls : 0,
      },
      daily,
    };
  }
}
