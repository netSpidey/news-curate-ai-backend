import { ObjectId } from 'mongodb';

export type DateRangePreset = 'last_10_days' | 'last_30_days' | 'custom';

export interface DateRangeValue {
  preset: DateRangePreset;
  from: string;
  to: string;
}

export interface SearchDocument {
  _id?: ObjectId;
  topic: string;
  dateRange: DateRangeValue;
  page: number;
  pageSize: number;
  resultCount: number;
  articleIds: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ArticleDocument {
  _id?: ObjectId;
  urlHash: string;
  title: string;
  description: string | null;
  sourceName: string;
  articleUrl: string;
  publishedAt: Date;
  imageUrl: string | null;
  lastSearchTopic: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GeneratedImageDocument {
  _id?: ObjectId;
  articleId: ObjectId;
  searchId?: ObjectId;
  headline: string;
  prompt: string;
  provider: 'openai' | 'local-fallback';
  imageUrl?: string;
  localPath?: string;
  status: 'completed' | 'failed' | 'fallback';
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChartPointDocument {
  label: string;
  value: number;
}

export interface TimeSeriesPointDocument {
  date: string;
  count: number;
}

export interface SummaryDocument {
  _id?: ObjectId;
  searchId: ObjectId;
  topic: string;
  articleCount: number;
  requestedArticleLimit: number;
  analyzedArticleCount: number;
  inaccessibleArticleCount: number;
  overview: string;
  storySummary: string;
  keyTakeaways: string[];
  topThemes: string[];
  sourceDistribution: ChartPointDocument[];
  keywordFrequency: ChartPointDocument[];
  articlesByDay: TimeSeriesPointDocument[];
  summaryMode: 'ai' | 'fallback';
  sourceHighlights: string[];
  risksToWatch: string[];
  analyzedArticles: {
    articleId: ObjectId;
    title: string;
    articleUrl: string;
    sourceName: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

export interface SummarySettingsDocument {
  _id?: ObjectId;
  key: 'default';
  articleReadLimit: number;
  updatedAt: Date;
  createdAt: Date;
}
