import { mongo } from '../../db/mongo';

const DEFAULT_ARTICLE_READ_LIMIT = 3;

export class SummarySettingsService {
  async getSettings(): Promise<{ articleReadLimit: number }> {
    const now = new Date();
    const result = await mongo.summarySettings.findOneAndUpdate(
      { key: 'default' },
      {
        $setOnInsert: {
          key: 'default',
          articleReadLimit: DEFAULT_ARTICLE_READ_LIMIT,
          createdAt: now,
          updatedAt: now
        }
      },
      {
        upsert: true,
        returnDocument: 'after'
      }
    );

    return {
      articleReadLimit: result?.articleReadLimit ?? DEFAULT_ARTICLE_READ_LIMIT
    };
  }
}

export const summarySettingsService = new SummarySettingsService();
