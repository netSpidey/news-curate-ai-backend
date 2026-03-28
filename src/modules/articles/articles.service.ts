import { ObjectId } from 'mongodb';

import { mongo } from '../../db/mongo';
import { hashValue } from '../../utils/hash';
import { ArticleResponse } from './articles.schema';

export interface NormalizedArticleInput {
  title: string;
  description: string | null;
  sourceName: string;
  articleUrl: string;
  publishedAt: string;
  imageUrl: string | null;
}

export class ArticlesService {
  async upsertMany(topic: string, articles: NormalizedArticleInput[]): Promise<ArticleResponse[]> {
    const savedArticles: ArticleResponse[] = [];

    for (const article of articles) {
      const now = new Date();
      const result = await mongo.articles.findOneAndUpdate(
        { urlHash: hashValue(article.articleUrl) },
        {
          $set: {
            title: article.title,
            description: article.description,
            sourceName: article.sourceName,
            articleUrl: article.articleUrl,
            publishedAt: new Date(article.publishedAt),
            imageUrl: article.imageUrl,
            lastSearchTopic: topic,
            updatedAt: now
          },
          $setOnInsert: {
            createdAt: now
          }
        },
        {
          upsert: true,
          returnDocument: 'after'
        }
      );

      if (!result) {
        continue;
      }

      savedArticles.push({
        id: result._id!.toHexString(),
        title: result.title,
        description: result.description,
        sourceName: result.sourceName,
        articleUrl: result.articleUrl,
        publishedAt: result.publishedAt.toISOString(),
        imageUrl: result.imageUrl
      });
    }

    return savedArticles;
  }

  async findById(articleId: string) {
    return mongo.articles.findOne({ _id: new ObjectId(articleId) });
  }
}

export const articlesService = new ArticlesService();
