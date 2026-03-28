import { z } from 'zod';

export const summaryChartPointSchema = z.object({
  label: z.string(),
  value: z.number().int().nonnegative()
});

export const summaryTimelinePointSchema = z.object({
  date: z.string(),
  count: z.number().int().nonnegative()
});

export const topicSummarySchema = z.object({
  topic: z.string(),
  articleCount: z.number().int().nonnegative(),
  requestedArticleLimit: z.number().int().positive(),
  analyzedArticleCount: z.number().int().nonnegative(),
  inaccessibleArticleCount: z.number().int().nonnegative(),
  overview: z.string(),
  storySummary: z.string(),
  keyTakeaways: z.array(z.string()),
  topThemes: z.array(z.string()),
  sourceDistribution: z.array(summaryChartPointSchema),
  keywordFrequency: z.array(summaryChartPointSchema),
  articlesByDay: z.array(summaryTimelinePointSchema),
  summaryMode: z.enum(['ai', 'fallback']),
  sourceHighlights: z.array(z.string()),
  risksToWatch: z.array(z.string()),
  analyzedArticles: z.array(
    z.object({
      articleId: z.string(),
      title: z.string(),
      articleUrl: z.string().url(),
      sourceName: z.string()
    })
  )
});

export type TopicSummary = z.infer<typeof topicSummarySchema>;
