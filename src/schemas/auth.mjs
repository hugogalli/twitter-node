// src/schemas/auth.mjs
import { z } from 'zod';

export const RegisterBody = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1)
});

export const UserPublic = z.object({
  id: z.number().int(),
  email: z.string().email(),
  name: z.string(),
  createdAt: z.string() // ISO string
});

export const LoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const TokensResponse = z.object({
  accessToken: z.string(),
  refreshToken: z.string()
});
