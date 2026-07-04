/**
 * Zod validation schemas for user-related operations.
 * src/lib/validations/user.schema.ts
 */

import { z } from 'zod';

// --- Admin: List Users Query ---

export const adminUsersQuerySchema = z.object({
  status: z.enum(['pending', 'active', 'suspended']).optional(),
  role: z.enum(['admin', 'teacher', 'student']).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;

// --- Admin: API Quota Query ---

export const apiQuotaQuerySchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .optional(),
});

export type ApiQuotaQuery = z.infer<typeof apiQuotaQuerySchema>;

// --- Profile Update ---

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(1).max(150).optional(),
  preferred_language: z.enum(['vi', 'en', 'zh']).optional(),
  hsk_level: z.number().int().min(1).max(9).optional(),
  avatar_url: z.string().url().max(500).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
