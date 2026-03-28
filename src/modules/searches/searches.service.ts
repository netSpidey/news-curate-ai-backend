import { ObjectId } from 'mongodb';

import { DateRangeValue } from '../../db/documents';
import { mongo } from '../../db/mongo';
import { SearchHistoryItem } from './searches.schema';

export class SearchesService {
  async createSearch(input: {
    topic: string;
    dateRange: DateRangeValue;
    page: number;
    pageSize: number;
    resultCount: number;
    articleIds: string[];
  }): Promise<string> {
    const now = new Date();
    const result = await mongo.searches.insertOne({
      topic: input.topic,
      dateRange: input.dateRange,
      page: input.page,
      pageSize: input.pageSize,
      resultCount: input.resultCount,
      articleIds: input.articleIds.map((id) => new ObjectId(id)),
      createdAt: now,
      updatedAt: now
    });

    return result.insertedId.toHexString();
  }

  async listRecent(limit = 10): Promise<SearchHistoryItem[]> {
    const searches = await mongo.searches
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();

    return searches.map((search) => ({
      id: search._id!.toHexString(),
      topic: search.topic,
      dateRange: search.dateRange,
      page: search.page,
      pageSize: search.pageSize,
      resultCount: search.resultCount,
      createdAt: search.createdAt.toISOString()
    }));
  }
}

export const searchesService = new SearchesService();
