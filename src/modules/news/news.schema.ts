import { z } from 'zod';

import { articleResponseSchema } from '../articles/articles.schema';
import { topicSummarySchema } from '../summaries/summaries.schema';
import { dateRangeInputSchema } from '../../utils/date-range';

export const searchNewsBodySchema = z.object({
  topic: z.string().trim().min(2),
  dateRange: dateRangeInputSchema,
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(20).default(10)
});

export const searchNewsResponseSchema = z.object({
  searchId: z.string(),
  articles: z.array(articleResponseSchema),
  summary: topicSummarySchema,
  pagination: z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    totalResults: z.number().int().nonnegative(),
    hasMore: z.boolean()
  }),
  appliedDateRange: z.object({
    preset: z.enum(['last_10_days', 'last_30_days', 'custom']),
    from: z.string().datetime(),
    to: z.string().datetime()
  })
});

export type SearchNewsBody = z.infer<typeof searchNewsBodySchema>;
