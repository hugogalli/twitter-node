// src/schemas/posts.mjs
import { z } from 'zod';

export const CreatePostBody = z.object({
  content: z.string().trim().min(1).max(280)
});

export const PostsListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});
