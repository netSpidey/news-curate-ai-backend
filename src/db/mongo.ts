import { MongoClient } from 'mongodb';

import { env } from '../config/env';
import {
  ArticleDocument,
  GeneratedImageDocument,
  SearchDocument,
  SummarySettingsDocument,
  SummaryDocument
} from './documents';

const mongoClient = new MongoClient(env.MONGODB_URI);
const databaseName = new URL(env.MONGODB_URI).pathname.replace('/', '') || 'news-topic-visualizer';

export const mongo = {
  client: mongoClient,
  db: mongoClient.db(databaseName),
  searches: mongoClient.db(databaseName).collection<SearchDocument>('searches'),
  articles: mongoClient.db(databaseName).collection<ArticleDocument>('articles'),
  generatedImages: mongoClient.db(databaseName).collection<GeneratedImageDocument>('generated_images'),
  summaries: mongoClient.db(databaseName).collection<SummaryDocument>('summaries'),
  summarySettings: mongoClient.db(databaseName).collection<SummarySettingsDocument>('summary_settings')
};

export async function connectToMongo(): Promise<void> {
  await mongo.client.connect();

  await Promise.all([
    mongo.searches.createIndex({ createdAt: -1 }),
    mongo.articles.createIndex({ urlHash: 1 }, { unique: true }),
    mongo.articles.createIndex({ publishedAt: -1 }),
    mongo.generatedImages.createIndex({ articleId: 1, createdAt: -1 }),
    mongo.generatedImages.createIndex({ searchId: 1, createdAt: -1 }),
    mongo.summaries.createIndex({ searchId: 1 }, { unique: true }),
    mongo.summaries.createIndex({ createdAt: -1 }),
    mongo.summarySettings.createIndex({ key: 1 }, { unique: true })
  ]);
}

export async function disconnectMongo(): Promise<void> {
  await mongo.client.close();
}
