import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { articlesService } from '../articles/articles.service';
import { searchNewsBodySchema, searchNewsResponseSchema } from './news.schema';
import { newsProviderService } from '../../services/news-provider.service';
import { resolveDateRange } from '../../utils/date-range';
import { searchesService } from '../searches/searches.service';
import { articleContentService } from '../../services/article-content.service';
import { openAiSummaryService } from '../../services/openai-summary.service';
import { summariesService } from '../summaries/summaries.service';
import { summarySettingsService } from '../summaries/summary-settings.service';

export async function newsRoutes(app: FastifyInstance): Promise<void> {
  app.withTypeProvider<ZodTypeProvider>().route({
    method: 'POST',
    url: '/api/news/search',
    schema: {
      tags: ['news'],
      body: searchNewsBodySchema,
      response: {
        200: searchNewsResponseSchema
      }
    },
    handler: async (request) => {
      const body = request.body as z.infer<typeof searchNewsBodySchema>;
      const dateRange = resolveDateRange(body.dateRange);
      const providerResult = await newsProviderService.searchTopic({
        topic: body.topic,
        from: dateRange.from,
        to: dateRange.to,
        page: body.page,
        pageSize: body.pageSize
      });

      const articles = await articlesService.upsertMany(body.topic, providerResult.articles);
      const searchId = await searchesService.createSearch({
        topic: body.topic,
        dateRange,
        page: body.page,
        pageSize: body.pageSize,
        resultCount: articles.length,
        articleIds: articles.map((article) => article.id)
      });
      const summarySettings = await summarySettingsService.getSettings();
      const extracted = await articleContentService.extractMany(
        articles,
        summarySettings.articleReadLimit
      );
      const fallbackSummary = summariesService.generateSummary({
        topic: body.topic,
        articles,
        dateRange,
        requestedArticleLimit: summarySettings.articleReadLimit,
        analyzedArticleCount: extracted.extractedArticles.length,
        inaccessibleArticleCount: extracted.inaccessibleCount,
        summaryMode: 'fallback',
        analyzedArticles: extracted.extractedArticles.map((item) => ({
          articleId: item.article.id,
          title: item.article.title,
          articleUrl: item.article.articleUrl,
          sourceName: item.article.sourceName
        }))
      });
      const summary =
        extracted.extractedArticles.length > 0
          ? await openAiSummaryService
              .generateTopicSummary({
                topic: body.topic,
                extractedArticles: extracted.extractedArticles,
                fallbackSummary
              })
              .then((aiSummary) =>
                summariesService.generateSummary({
                  topic: body.topic,
                  articles,
                  dateRange,
                  requestedArticleLimit: summarySettings.articleReadLimit,
                  analyzedArticleCount: extracted.extractedArticles.length,
                  inaccessibleArticleCount: extracted.inaccessibleCount,
                  summaryMode: 'ai',
                  analyzedArticles: extracted.extractedArticles.map((item) => ({
                    articleId: item.article.id,
                    title: item.article.title,
                    articleUrl: item.article.articleUrl,
                    sourceName: item.article.sourceName
                  })),
                  aiContent: aiSummary
                })
              )
              .catch(() => fallbackSummary)
          : fallbackSummary;
      await summariesService.saveSummary(searchId, summary);

      return {
        searchId,
        articles,
        summary,
        pagination: {
          page: body.page,
          pageSize: body.pageSize,
          totalResults: providerResult.totalResults,
          hasMore: body.page * body.pageSize < providerResult.totalResults
        },
        appliedDateRange: dateRange
      };
    }
  });
}
