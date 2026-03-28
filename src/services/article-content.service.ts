import axios from 'axios';
import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

import { ArticleResponse } from '../modules/articles/articles.schema';

export interface ExtractedArticleContent {
  article: ArticleResponse;
  extractedText: string;
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function trimArticleText(value: string, maxLength = 3500): string {
  return value.slice(0, maxLength);
}

export class ArticleContentService {
  async extractReadableContent(article: ArticleResponse): Promise<ExtractedArticleContent | null> {
    try {
      const response = await axios.get<string>(article.articleUrl, {
        timeout: 15000,
        responseType: 'text',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml'
        }
      });

      const dom = new JSDOM(response.data, {
        url: article.articleUrl
      });
      const reader = new Readability(dom.window.document);
      const parsed = reader.parse();
      const readableText = normalizeWhitespace(parsed?.textContent ?? '');

      if (readableText.length < 250) {
        const fallbackText = normalizeWhitespace(
          `${article.title}. ${article.description ?? ''}`
        );

        if (fallbackText.length < 60) {
          return null;
        }

        return {
          article,
          extractedText: trimArticleText(fallbackText)
        };
      }

      return {
        article,
        extractedText: trimArticleText(readableText)
      };
    } catch {
      const fallbackText = normalizeWhitespace(`${article.title}. ${article.description ?? ''}`);

      if (fallbackText.length < 60) {
        return null;
      }

      return {
        article,
        extractedText: trimArticleText(fallbackText)
      };
    }
  }

  async extractMany(articles: ArticleResponse[], limit: number): Promise<{
    extractedArticles: ExtractedArticleContent[];
    inaccessibleCount: number;
  }> {
    const selectedArticles = articles.slice(0, limit);
    const extractedArticles: ExtractedArticleContent[] = [];

    for (const article of selectedArticles) {
      const extracted = await this.extractReadableContent(article);
      if (extracted) {
        extractedArticles.push(extracted);
      }
    }

    return {
      extractedArticles,
      inaccessibleCount: selectedArticles.length - extractedArticles.length
    };
  }
}

export const articleContentService = new ArticleContentService();
