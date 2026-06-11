'use client';

import { z } from 'zod';

const rootRelativeAssetPattern = /^\/[A-Za-z0-9/_\-.]+(?:\?[A-Za-z0-9=&_.-]+)?$/;

function isAllowedImageReference(value: string) {
  if (!value) return true;
  return z.string().url().safeParse(value).success || rootRelativeAssetPattern.test(value);
}

export const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự'),
});

export const registerSchema = z.object({
  fullName: z.string().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  email: z.string().email('Email không hợp lệ'),
  password: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .regex(/[A-Za-z]/, 'Cần ít nhất 1 chữ cái')
    .regex(/[0-9]/, 'Cần ít nhất 1 chữ số'),
});

export const courseSchema = z.object({
  title: z.string().min(2).max(160),
  slug: z.string().max(180).optional().or(z.literal('')),
  description: z.string().min(10, 'Mô tả tối thiểu 10 ký tự'),
  thumbnailUrl: z
    .string()
    .refine(isAllowedImageReference, 'Nhập URL đầy đủ hoặc đường dẫn bắt đầu bằng /')
    .optional(),
  price: z.coerce.number().min(0).optional(),
});

export const lessonSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().optional().or(z.literal('')),
  orderIndex: z.coerce.number().int().min(0).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CourseInput = z.infer<typeof courseSchema>;
export type LessonInput = z.infer<typeof lessonSchema>;
