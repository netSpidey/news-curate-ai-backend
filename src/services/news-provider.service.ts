import axios from 'axios';

import { env } from '../config/env';
import { isDateWithinRange } from '../utils/date-range';
import { NormalizedArticleInput } from '../modules/articles/articles.service';

interface NewsApiArticle {
  title: string;
  description?: string | null;
  url: string;
  urlToImage?: string | null;
  publishedAt: string;
  source?: {
    name?: string;
  };
}

interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsApiArticle[];
}

export class NewsProviderService {
  async searchTopic(input: {
    topic: string;
    from: string;
    to: string;
    page: number;
    pageSize: number;
  }): Promise<{ articles: NormalizedArticleInput[]; totalResults: number }> {
    const response = await axios.get<NewsApiResponse>(`${env.NEWS_API_BASE_URL}/everything`, {
      params: {
        q: input.topic,
        from: input.from,
        to: input.to,
        sortBy: 'publishedAt',
        language: 'en',
        page: input.page,
        pageSize: input.pageSize
      },
      headers: {
        'X-Api-Key': env.NEWS_API_KEY
      },
      timeout: 15000
    });

    const normalizedArticles = response.data.articles
      .map((article) => this.normalizeArticle(article))
      .filter((article): article is NormalizedArticleInput => Boolean(article))
      .filter((article) =>
        isDateWithinRange(article.publishedAt, {
          preset: 'custom',
          from: input.from,
          to: input.to
        })
      );

    return {
      articles: normalizedArticles,
      totalResults: response.data.totalResults
    };
  }

  private normalizeArticle(article: NewsApiArticle): NormalizedArticleInput | null {
    if (!article.title || !article.url || !article.publishedAt) {
      return null;
    }

    return {
      title: article.title,
      description: article.description ?? null,
      sourceName: article.source?.name?.trim() || 'Unknown source',
      articleUrl: article.url,
      publishedAt: new Date(article.publishedAt).toISOString(),
      imageUrl: article.urlToImage ?? null
    };
  }
}

export const newsProviderService = new NewsProviderService();
