import { z } from 'zod';

export const searchHistoryItemSchema = z.object({
  id: z.string(),
  topic: z.string(),
  dateRange: z.object({
    preset: z.enum(['last_10_days', 'last_30_days', 'custom']),
    from: z.string().datetime(),
    to: z.string().datetime()
  }),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  resultCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime()
});

export const searchHistoryResponseSchema = z.object({
  searches: z.array(searchHistoryItemSchema)
});

export type SearchHistoryItem = z.infer<typeof searchHistoryItemSchema>;
