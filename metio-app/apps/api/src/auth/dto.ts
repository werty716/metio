import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Некорректный email')
  .max(320, 'Email слишком длинный');

const password = z
  .string()
  .min(8, 'Пароль должен быть не короче 8 символов')
  .max(128, 'Пароль слишком длинный');

const displayName = z
  .string()
  .trim()
  .min(1, 'Укажите имя')
  .max(80, 'Имя слишком длинное');

const token = z.string().min(10, 'Некорректный токен').max(200);

export const registerSchema = z.object({
  email,
  password,
  displayName,
  turnstileToken: z.string().optional(),
});

export const verifyEmailSchema = z.object({ token });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Введите пароль').max(128),
});

export const forgotPasswordSchema = z.object({
  email,
  turnstileToken: z.string().optional(),
});

export const resetPasswordSchema = z.object({ token, password });

export const updateProfileSchema = z
  .object({
    displayName: displayName.optional(),
    avatarColor: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Цвет должен быть в формате #RRGGBB')
      .optional(),
  })
  .refine((value) => value.displayName !== undefined || value.avatarColor !== undefined, {
    message: 'Нет полей для обновления',
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
