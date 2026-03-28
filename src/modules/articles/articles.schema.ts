import { z } from 'zod';

export const articleResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  sourceName: z.string(),
  articleUrl: z.string().url(),
  publishedAt: z.string().datetime(),
  imageUrl: z.string().url().nullable()
});

export type ArticleResponse = z.infer<typeof articleResponseSchema>;
